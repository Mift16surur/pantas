import { Router, Request, Response } from 'express';
import { TtdStatus } from '@prisma/client';
import { z } from 'zod';
import prisma from '../../config/db';
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware';
import { uploadPhotosMiddleware } from '../../middlewares/upload.middleware';
import { deleteTtdPhoto, uploadTtdPhoto } from '../../config/cloudinary';

const router = Router();

const createActivitySchema = z.object({
  schoolId: z.string().optional(),
  activityDate: z.string().min(1, 'Tanggal kegiatan wajib diisi'),
  weekNumber: z.number().int().min(1).max(5),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
  notes: z.string().optional().nullable(),
});

const checklistSchema = z.object({
  logs: z.array(
    z.object({
      studentId: z.string().min(1),
      status: z.nativeEnum(TtdStatus),
      notes: z.string().optional().nullable(),
    })
  ),
});

router.get('/activities', authenticate, async (req: Request, res: Response) => {
  try {
    const { schoolId, month, year } = req.query;
    const where: Record<string, unknown> = {};

    if (req.user!.role === 'GURU_UKS' && req.user!.schoolId) {
      where.schoolId = req.user!.schoolId;
    } else if (schoolId && typeof schoolId === 'string') {
      where.schoolId = schoolId;
    }

    if (month) where.month = Number(month);
    if (year) where.year = Number(year);

    const activities = await prisma.ttdActivity.findMany({
      where,
      include: {
        school: { select: { id: true, name: true, level: true, ttdDay: true } },
        uploadedBy: { select: { id: true, name: true } },
        photos: { orderBy: { uploadedAt: 'asc' } },
        studentLogs: {
          include: { student: { select: { id: true, name: true, className: true, nik: true } } },
        },
      },
      orderBy: [{ year: 'desc' }, { month: 'desc' }, { weekNumber: 'desc' }],
    });

    res.json(activities);
  } catch (error) {
    console.error('Get TTD activities error:', error);
    res.status(500).json({ message: 'Gagal memuat data kegiatan TTD' });
  }
});

router.post(
  '/activities',
  authenticate,
  authorizeRoles('GURU_UKS', 'NAKES'),
  async (req: Request, res: Response) => {
    try {
      const parsed = createActivitySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ message: parsed.error.issues[0].message });
        return;
      }

      const schoolId =
        req.user!.role === 'GURU_UKS' ? req.user!.schoolId : parsed.data.schoolId;

      if (!schoolId) {
        res.status(400).json({ message: 'Sekolah wajib dipilih' });
        return;
      }

      const activity = await prisma.ttdActivity.create({
        data: {
          schoolId,
          uploadedById: req.user!.userId,
          activityDate: new Date(parsed.data.activityDate),
          weekNumber: parsed.data.weekNumber,
          month: parsed.data.month,
          year: parsed.data.year,
          notes: parsed.data.notes ?? null,
          isSubmitted: false,
        },
        include: {
          school: { select: { id: true, name: true, level: true } },
          photos: true,
          studentLogs: true,
        },
      });

      res.status(201).json(activity);
    } catch (error) {
      console.error('Create TTD activity error:', error);
      res.status(500).json({ message: 'Gagal membuat laporan kegiatan TTD' });
    }
  }
);

router.post(
  '/activities/:id/photos',
  authenticate,
  authorizeRoles('GURU_UKS', 'NAKES'),
  uploadPhotosMiddleware.array('photos', 10),
  async (req: Request, res: Response) => {
    try {
      const activityId = String(req.params.id);
      const files = req.files as Express.Multer.File[] | undefined;

      if (!files || files.length === 0) {
        res.status(400).json({ message: 'Minimal unggah 1 file foto' });
        return;
      }

      const activity = await prisma.ttdActivity.findUnique({
        where: { id: activityId },
        include: { photos: true },
      });

      if (!activity) {
        res.status(404).json({ message: 'Kegiatan TTD tidak ditemukan' });
        return;
      }

      const uploadedRecords = [];
      for (const file of files) {
        const uploaded = await uploadTtdPhoto(file.buffer, file.originalname);
        const rec = await prisma.ttdPhoto.create({
          data: {
            activityId,
            photoUrl: uploaded.photoUrl,
            publicId: uploaded.publicId,
          },
        });
        uploadedRecords.push(rec);
      }

      const totalPhotos = activity.photos.length + uploadedRecords.length;
      const isSubmitted = totalPhotos >= 3;

      const updated = await prisma.ttdActivity.update({
        where: { id: activityId },
        data: { isSubmitted },
        include: {
          photos: { orderBy: { uploadedAt: 'asc' } },
          studentLogs: true,
        },
      });

      res.json({
        message: isSubmitted
          ? 'Foto berhasil diunggah. Laporan TTD telah memenuhi syarat minimal 3 foto dan terkirim!'
          : `Foto berhasil diunggah (${totalPhotos}/3). Unggah minimal ${3 - totalPhotos} foto lagi agar laporan terkirim.`,
        activity: updated,
      });
    } catch (error) {
      console.error('Upload TTD photos error:', error);
      res.status(500).json({ message: 'Gagal mengunggah foto kegiatan TTD' });
    }
  }
);

router.delete(
  '/activities/:id/photos/:photoId',
  authenticate,
  authorizeRoles('GURU_UKS', 'NAKES'),
  async (req: Request, res: Response) => {
    try {
      const activityId = String(req.params.id);
      const photoId = String(req.params.photoId);

      const photo = await prisma.ttdPhoto.findUnique({ where: { id: photoId } });
      if (!photo || photo.activityId !== activityId) {
        res.status(404).json({ message: 'Foto tidak ditemukan' });
        return;
      }

      await deleteTtdPhoto(photo.publicId);
      await prisma.ttdPhoto.delete({ where: { id: photoId } });

      const remaining = await prisma.ttdPhoto.count({ where: { activityId } });
      await prisma.ttdActivity.update({
        where: { id: activityId },
        data: { isSubmitted: remaining >= 3 },
      });

      res.json({ message: 'Foto berhasil dihapus', remainingPhotos: remaining });
    } catch (error) {
      console.error('Delete TTD photo error:', error);
      res.status(500).json({ message: 'Gagal menghapus foto' });
    }
  }
);

router.post(
  '/activities/:id/checklist',
  authenticate,
  authorizeRoles('GURU_UKS', 'NAKES'),
  async (req: Request, res: Response) => {
    try {
      const activityId = String(req.params.id);
      const parsed = checklistSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ message: parsed.error.issues[0].message });
        return;
      }

      const activity = await prisma.ttdActivity.findUnique({ where: { id: activityId } });
      if (!activity) {
        res.status(404).json({ message: 'Kegiatan TTD tidak ditemukan' });
        return;
      }

      await prisma.$transaction(async (tx) => {
        await tx.ttdStudentLog.deleteMany({
          where: { activityId, source: 'GURU_SEKOLAH' },
        });

        if (parsed.data.logs.length > 0) {
          await tx.ttdStudentLog.createMany({
            data: parsed.data.logs.map((log) => ({
              studentId: log.studentId,
              activityId,
              date: activity.activityDate,
              source: 'GURU_SEKOLAH',
              status: log.status,
              notes: log.notes ?? null,
            })),
          });
        }
      });

      const updated = await prisma.ttdActivity.findUnique({
        where: { id: activityId },
        include: {
          photos: true,
          studentLogs: {
            include: { student: { select: { id: true, name: true, className: true } } },
          },
        },
      });

      res.json({ message: 'Checklist TTD siswi berhasil disimpan', activity: updated });
    } catch (error) {
      console.error('Save TTD checklist error:', error);
      res.status(500).json({ message: 'Gagal menyimpan checklist TTD' });
    }
  }
);

router.get('/monitoring', authenticate, authorizeRoles('NAKES'), async (req: Request, res: Response) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const month = Number(req.query.month) || new Date().getMonth() + 1;

    const schools = await prisma.school.findMany({
      where: { level: { in: ['SMP', 'SMA_SMK'] } },
      include: {
        _count: { select: { students: { where: { gender: 'P', isActive: true } } } },
        ttdActivities: {
          where: { year, month },
          include: { photos: true, studentLogs: true },
          orderBy: { weekNumber: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    });

    res.json({ year, month, schools });
  } catch (error) {
    console.error('TTD monitoring error:', error);
    res.status(500).json({ message: 'Gagal memuat monitoring TTD' });
  }
});

export default router;
