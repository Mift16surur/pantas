import { Router, Request, Response } from 'express';
import { DewormingPeriod, DewormingStatus } from '@prisma/client';
import { z } from 'zod';
import prisma from '../../config/db';
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware';

const router = Router();

const checklistItemSchema = z.object({
  studentId: z.string().min(1),
  status: z.nativeEnum(DewormingStatus),
  givenAt: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

async function ensureYearSchedules(year: number) {
  const periods: { period: DewormingPeriod; monthIndex: number }[] = [
    { period: 'FEBRUARI', monthIndex: 1 },
    { period: 'AGUSTUS', monthIndex: 7 },
  ];

  for (const p of periods) {
    await prisma.dewormingSchedule.upsert({
      where: { year_period: { year, period: p.period } },
      update: {},
      create: {
        year,
        period: p.period,
        scheduledDate: new Date(Date.UTC(year, p.monthIndex, 15)),
        isActive: true,
      },
    });
  }
}

router.get('/schedules', authenticate, async (req: Request, res: Response) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    await ensureYearSchedules(year);

    const schedules = await prisma.dewormingSchedule.findMany({
      where: { year },
      include: {
        _count: { select: { logs: true } },
      },
      orderBy: { scheduledDate: 'asc' },
    });

    const currentMonth = new Date().getMonth() + 1;
    const reminder =
      currentMonth === 2
        ? 'Bulan Februari adalah periode pemberian Obat Cacing semester 1 untuk siswa TK/PAUD.'
        : currentMonth === 8
        ? 'Bulan Agustus adalah periode pemberian Obat Cacing semester 2 untuk siswa TK/PAUD.'
        : currentMonth === 1
        ? 'Persiapan: Bulan depan (Februari) adalah jadwal pemberian Obat Cacing TK/PAUD.'
        : currentMonth === 7
        ? 'Persiapan: Bulan depan (Agustus) adalah jadwal pemberian Obat Cacing TK/PAUD.'
        : null;

    res.json({ year, reminder, schedules });
  } catch (error) {
    console.error('Get deworming schedules error:', error);
    res.status(500).json({ message: 'Gagal memuat jadwal obat cacing' });
  }
});

router.get('/schedules/:scheduleId/checklist', authenticate, async (req: Request, res: Response) => {
  try {
    const scheduleId = String(req.params.scheduleId);
    const { schoolId } = req.query;

    const studentWhere: Record<string, unknown> = {
      isActive: true,
      school: { level: 'TK_PAUD' },
    };

    if (req.user!.role === 'GURU_UKS' && req.user!.schoolId) {
      studentWhere.schoolId = req.user!.schoolId;
    } else if (schoolId && typeof schoolId === 'string') {
      studentWhere.schoolId = schoolId;
    }

    const [schedule, students, logs] = await Promise.all([
      prisma.dewormingSchedule.findUnique({ where: { id: scheduleId } }),
      prisma.student.findMany({
        where: studentWhere,
        include: { school: { select: { id: true, name: true, level: true } } },
        orderBy: [{ className: 'asc' }, { name: 'asc' }],
      }),
      prisma.dewormingLog.findMany({
        where: { scheduleId },
      }),
    ]);

    if (!schedule) {
      res.status(404).json({ message: 'Jadwal obat cacing tidak ditemukan' });
      return;
    }

    const logByStudent = new Map(logs.map((l) => [l.studentId, l]));

    const checklist = students.map((student) => {
      const log = logByStudent.get(student.id);
      return {
        student,
        status: log?.status ?? 'BELUM',
        givenAt: log?.givenAt ?? null,
        notes: log?.notes ?? '',
        logId: log?.id ?? null,
      };
    });

    res.json({ schedule, checklist });
  } catch (error) {
    console.error('Get deworming checklist error:', error);
    res.status(500).json({ message: 'Gagal memuat checklist obat cacing' });
  }
});

router.post(
  '/schedules/:scheduleId/checklist',
  authenticate,
  authorizeRoles('GURU_UKS', 'NAKES'),
  async (req: Request, res: Response) => {
    try {
      const scheduleId = String(req.params.scheduleId);
      const parsed = z.object({ items: z.array(checklistItemSchema) }).safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ message: parsed.error.issues[0].message });
        return;
      }

      await prisma.$transaction(
        parsed.data.items.map((item) =>
          prisma.dewormingLog.upsert({
            where: {
              scheduleId_studentId: {
                scheduleId,
                studentId: item.studentId,
              },
            },
            update: {
              status: item.status,
              givenAt: item.status === 'SUDAH' ? (item.givenAt ? new Date(item.givenAt) : new Date()) : null,
              notes: item.notes ?? null,
              recordedById: req.user!.userId,
            },
            create: {
              scheduleId,
              studentId: item.studentId,
              status: item.status,
              givenAt: item.status === 'SUDAH' ? (item.givenAt ? new Date(item.givenAt) : new Date()) : null,
              notes: item.notes ?? null,
              recordedById: req.user!.userId,
            },
          })
        )
      );

      res.json({ message: 'Checklist pemberian obat cacing berhasil disimpan' });
    } catch (error) {
      console.error('Save deworming checklist error:', error);
      res.status(500).json({ message: 'Gagal menyimpan checklist obat cacing' });
    }
  }
);

export default router;
