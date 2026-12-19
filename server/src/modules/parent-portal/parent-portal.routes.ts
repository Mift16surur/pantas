import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../../config/db';

const router = Router();

const PARENT_TOKEN_SECRET =
  process.env.PARENT_TOKEN_SECRET || 'pantas-parent-portal-token-secret-change-in-production';

const verifySchema = z.object({
  nik: z.string().min(8, 'NIK minimal 8 digit'),
  name: z.string().min(2, 'Nama siswa wajib diisi'),
  birthDate: z.string().min(1, 'Tanggal lahir wajib diisi'),
});

const parentTtdCheckinSchema = z.object({
  date: z.string().optional(),
  notes: z.string().optional().nullable(),
});

router.post('/verify', async (req: Request, res: Response) => {
  try {
    const parsed = verifySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0].message });
      return;
    }

    const { nik, name, birthDate } = parsed.data;
    const student = await prisma.student.findUnique({
      where: { nik: nik.trim() },
      include: { school: true },
    });

    if (!student) {
      res.status(404).json({ message: 'Data siswa tidak ditemukan. Periksa kembali NIK Anda.' });
      return;
    }

    const inputBirth = new Date(birthDate).toISOString().slice(0, 10);
    const dbBirth = student.birthDate.toISOString().slice(0, 10);

    const nameMatches = student.name.toLowerCase().includes(name.trim().toLowerCase());
    if (inputBirth !== dbBirth || !nameMatches) {
      res.status(401).json({
        message: 'Kombinasi NIK, Nama Siswa, dan Tanggal Lahir tidak cocok.',
      });
      return;
    }

    const token = jwt.sign(
      { studentId: student.id, nik: student.nik, type: 'PARENT_PORTAL' },
      PARENT_TOKEN_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      student: {
        id: student.id,
        name: student.name,
        className: student.className,
        schoolName: student.school.name,
      },
    });
  } catch (error) {
    console.error('Parent verify error:', error);
    res.status(500).json({ message: 'Gagal memverifikasi data siswa' });
  }
});

function verifyParentToken(token: string): { studentId: string } | null {
  try {
    const decoded = jwt.verify(token, PARENT_TOKEN_SECRET) as {
      studentId: string;
      type: string;
    };
    if (decoded.type !== 'PARENT_PORTAL') return null;
    return { studentId: decoded.studentId };
  } catch {
    return null;
  }
}

router.get('/rapor/:token', async (req: Request, res: Response) => {
  try {
    const payload = verifyParentToken(String(req.params.token));
    if (!payload) {
      res.status(401).json({ message: 'Sesi rapor tidak valid atau sudah kedaluwarsa. Silakan cek ulang.' });
      return;
    }

    const student = await prisma.student.findUnique({
      where: { id: payload.studentId },
      include: {
        school: true,
        screenings: {
          orderBy: { examinedAt: 'desc' },
          include: {
            examinedBy: { select: { name: true, role: true } },
          },
        },
        ttdLogs: {
          orderBy: { date: 'desc' },
          take: 24,
        },
        dewormingLogs: {
          include: { schedule: true },
          orderBy: { updatedAt: 'desc' },
        },
      },
    });

    if (!student) {
      res.status(404).json({ message: 'Data siswa tidak ditemukan' });
      return;
    }

    const formItems = await prisma.screeningFormItem.findMany({
      where: { level: student.school.level, isActive: true },
      orderBy: { orderIndex: 'asc' },
    });

    res.json({
      student: {
        id: student.id,
        nik: student.nik,
        name: student.name,
        birthDate: student.birthDate,
        gender: student.gender,
        className: student.className,
        school: student.school,
      },
      formItems,
      screenings: student.screenings,
      ttdLogs: student.ttdLogs,
      dewormingLogs: student.dewormingLogs,
    });
  } catch (error) {
    console.error('Get parent rapor error:', error);
    res.status(500).json({ message: 'Gagal memuat rapor kesehatan siswa' });
  }
});

router.post('/rapor/:token/ttd-checkin', async (req: Request, res: Response) => {
  try {
    const payload = verifyParentToken(String(req.params.token));
    if (!payload) {
      res.status(401).json({ message: 'Sesi rapor tidak valid atau sudah kedaluwarsa' });
      return;
    }

    const parsed = parentTtdCheckinSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0].message });
      return;
    }

    const student = await prisma.student.findUnique({
      where: { id: payload.studentId },
      include: { school: true },
    });

    if (!student) {
      res.status(404).json({ message: 'Siswa tidak ditemukan' });
      return;
    }

    if (student.gender !== 'P' || !['SMP', 'SMA_SMK'].includes(student.school.level)) {
      res.status(400).json({ message: 'Check-in TTD khusus untuk siswi remaja putri (SMP/SMA/SMK)' });
      return;
    }

    const checkDate = parsed.data.date ? new Date(parsed.data.date) : new Date();
    const log = await prisma.ttdStudentLog.create({
      data: {
        studentId: student.id,
        activityId: null,
        date: checkDate,
        source: 'ORANG_TUA',
        status: 'SUDAH_MINUM',
        notes: parsed.data.notes?.trim() || 'Check-in mandiri oleh Orang Tua melalui Portal Ortu',
      },
    });

    res.status(201).json({
      message: 'Terima kasih! Check-in konsumsi Tablet Tambah Darah berhasil dicatat.',
      log,
    });
  } catch (error) {
    console.error('Parent TTD checkin error:', error);
    res.status(500).json({ message: 'Gagal mencatat check-in TTD' });
  }
});

export default router;
