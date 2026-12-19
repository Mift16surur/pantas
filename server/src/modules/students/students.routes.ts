import { Router, Request, Response } from 'express';
import * as XLSX from 'xlsx';
import { Gender } from '@prisma/client';
import { z } from 'zod';
import prisma from '../../config/db';
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware';
import { uploadExcelMiddleware } from '../../middlewares/upload.middleware';

const router = Router();

const studentSchema = z.object({
  schoolId: z.string().min(1, 'Sekolah wajib dipilih'),
  nik: z.string().min(8, 'NIK minimal 8 digit'),
  name: z.string().min(2, 'Nama siswa wajib diisi'),
  birthDate: z.string().min(1, 'Tanggal lahir wajib diisi'),
  gender: z.nativeEnum(Gender),
  className: z.string().min(1, 'Kelas wajib diisi'),
  isActive: z.boolean().optional(),
});

router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const { schoolId, className, gender, search } = req.query;
    const where: Record<string, unknown> = {};

    if (req.user!.role === 'GURU_UKS') {
      if (!req.user!.schoolId) {
        res.json([]);
        return;
      }
      where.schoolId = req.user!.schoolId;
    } else if (schoolId && typeof schoolId === 'string') {
      where.schoolId = schoolId;
    }

    if (className && typeof className === 'string') {
      where.className = { contains: className, mode: 'insensitive' };
    }
    if (gender && (gender === 'L' || gender === 'P')) {
      where.gender = gender;
    }
    if (search && typeof search === 'string') {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { nik: { contains: search, mode: 'insensitive' } },
        { className: { contains: search, mode: 'insensitive' } },
      ];
    }

    const students = await prisma.student.findMany({
      where,
      include: {
        school: { select: { id: true, name: true, level: true } },
        screenings: {
          orderBy: { examinedAt: 'desc' },
          take: 1,
          select: {
            id: true,
            examinedAt: true,
            nutritionStatus: true,
            triageStatus: true,
            anemiaStatus: true,
            needsReferral: true,
          },
        },
      },
      orderBy: [{ school: { name: 'asc' } }, { className: 'asc' }, { name: 'asc' }],
    });

    res.json(students);
  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({ message: 'Gagal memuat data siswa' });
  }
});

router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const student = await prisma.student.findUnique({
      where: { id },
      include: {
        school: true,
        screenings: { orderBy: { examinedAt: 'desc' } },
        ttdLogs: { orderBy: { date: 'desc' }, take: 20 },
        dewormingLogs: { include: { schedule: true }, orderBy: { updatedAt: 'desc' } },
      },
    });
    if (!student) {
      res.status(404).json({ message: 'Siswa tidak ditemukan' });
      return;
    }
    res.json(student);
  } catch (error) {
    console.error('Get student detail error:', error);
    res.status(500).json({ message: 'Gagal memuat detail siswa' });
  }
});

router.post('/', authenticate, authorizeRoles('NAKES', 'GURU_UKS'), async (req: Request, res: Response) => {
  try {
    const body = { ...req.body };
    if (req.user!.role === 'GURU_UKS' && req.user!.schoolId) {
      body.schoolId = req.user!.schoolId;
    }

    const parsed = studentSchema.safeParse(body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0].message });
      return;
    }

    const { schoolId, nik, name, birthDate, gender, className, isActive } = parsed.data;
    const student = await prisma.student.create({
      data: {
        schoolId,
        nik: nik.trim(),
        name: name.trim(),
        birthDate: new Date(birthDate),
        gender,
        className: className.trim(),
        isActive: isActive ?? true,
      },
      include: { school: { select: { id: true, name: true, level: true } } },
    });

    res.status(201).json(student);
  } catch (error: unknown) {
    console.error('Create student error:', error);
    const err = error as { code?: string };
    if (err.code === 'P2002') {
      res.status(409).json({ message: 'NIK siswa sudah terdaftar' });
      return;
    }
    res.status(500).json({ message: 'Gagal menambahkan siswa' });
  }
});

router.put('/:id', authenticate, authorizeRoles('NAKES', 'GURU_UKS'), async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const parsed = studentSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0].message });
      return;
    }

    const data: Record<string, unknown> = {};
    if (parsed.data.schoolId) data.schoolId = parsed.data.schoolId;
    if (parsed.data.nik) data.nik = parsed.data.nik.trim();
    if (parsed.data.name) data.name = parsed.data.name.trim();
    if (parsed.data.birthDate) data.birthDate = new Date(parsed.data.birthDate);
    if (parsed.data.gender) data.gender = parsed.data.gender;
    if (parsed.data.className) data.className = parsed.data.className.trim();
    if (parsed.data.isActive !== undefined) data.isActive = parsed.data.isActive;

    const updated = await prisma.student.update({
      where: { id },
      data,
      include: { school: { select: { id: true, name: true, level: true } } },
    });

    res.json(updated);
  } catch (error: unknown) {
    console.error('Update student error:', error);
    const err = error as { code?: string };
    if (err.code === 'P2002') {
      res.status(409).json({ message: 'NIK siswa sudah terdaftar' });
      return;
    }
    res.status(500).json({ message: 'Gagal memperbarui data siswa' });
  }
});

router.delete('/:id', authenticate, authorizeRoles('NAKES'), async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.student.delete({ where: { id } });
    res.json({ message: 'Siswa berhasil dihapus' });
  } catch (error) {
    console.error('Delete student error:', error);
    res.status(500).json({ message: 'Gagal menghapus siswa' });
  }
});

function parseExcelDate(raw: unknown): Date | null {
  if (!raw) return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) return raw;
  if (typeof raw === 'number') {
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    return new Date(excelEpoch.getTime() + raw * 86400 * 1000);
  }
  const parsed = new Date(String(raw));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

router.post(
  '/import',
  authenticate,
  authorizeRoles('NAKES', 'GURU_UKS'),
  uploadExcelMiddleware.single('file'),
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({ message: 'File Excel wajib diunggah' });
        return;
      }

      const defaultSchoolId =
        req.user!.role === 'GURU_UKS' ? req.user!.schoolId : (req.body.schoolId as string | undefined);

      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[sheetName]);

      const schools = await prisma.school.findMany();
      const schoolByNpsn = new Map(schools.filter((s) => s.npsn).map((s) => [s.npsn!, s.id]));
      const schoolByName = new Map(schools.map((s) => [s.name.toLowerCase(), s.id]));

      let imported = 0;
      const errors: string[] = [];

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const nik = String(row.nik || row.NIK || '').trim();
        const name = String(
          row['Nama Siswa'] ||
            row['Nama Lengkap'] ||
            row.Nama ||
            row.nama ||
            row.name ||
            ''
        ).trim();
        const className = String(
          row.Kelas || row.kelas || row.className || '1A'
        ).trim();
        const genderRaw = String(
          row['Jenis Kelamin (L/P)'] ||
            row['Jenis Kelamin'] ||
            row.JK ||
            row.jk ||
            row.gender ||
            'L'
        )
          .trim()
          .toUpperCase();
        const gender: Gender =
          genderRaw.startsWith('P') || genderRaw === 'F' || genderRaw.includes('PEREMPUAN')
            ? 'P'
            : 'L';
        const birthDate = parseExcelDate(
          row['Tanggal Lahir'] ||
            row.tanggal_lahir ||
            row.tgl_lahir ||
            row.birthDate
        );

        let schoolId = '';
        const rowSchoolRaw = String(
          row.Sekolah ||
            row['Nama Sekolah'] ||
            row.sekolah ||
            row.school ||
            row['NPSN Sekolah'] ||
            row.NPSN ||
            row.npsn ||
            ''
        ).trim();
        const rowSchoolLower = rowSchoolRaw.toLowerCase();

        if (req.user!.role === 'GURU_UKS' && req.user!.schoolId) {
          schoolId = req.user!.schoolId;
        } else if (rowSchoolRaw) {
          if (schoolByName.has(rowSchoolLower)) {
            schoolId = schoolByName.get(rowSchoolLower)!;
          } else if (schoolByNpsn.has(rowSchoolRaw)) {
            schoolId = schoolByNpsn.get(rowSchoolRaw)!;
          } else {
            const matched = schools.find((s) => s.name.toLowerCase().includes(rowSchoolLower));
            if (matched) schoolId = matched.id;
          }
        }

        if (!rowSchoolRaw && defaultSchoolId) {
          schoolId = defaultSchoolId;
        }

        if (!schoolId && rowSchoolRaw) {
          errors.push(`Baris ${i + 2}: Sekolah "${rowSchoolRaw}" tidak ditemukan`);
          continue;
        }

        if (!nik || !name || !birthDate || !schoolId) {
          errors.push(`Baris ${i + 2}: Data Sekolah, NIK, Nama Lengkap, atau Tanggal Lahir tidak lengkap`);
          continue;
        }

        try {
          await prisma.student.upsert({
            where: { nik },
            update: { name, birthDate, gender, className, schoolId },
            create: { nik, name, birthDate, gender, className, schoolId },
          });
          imported++;
        } catch (err) {
          errors.push(`Baris ${i + 2} (${name}): ${(err as Error).message}`);
        }
      }

      res.json({
        message: `Berhasil mengimpor ${imported} siswa`,
        imported,
        total: rows.length,
        errors,
      });
    } catch (error) {
      console.error('Import students error:', error);
      res.status(500).json({ message: 'Gagal mengimpor file Excel siswa' });
    }
  }
);

export default router;
