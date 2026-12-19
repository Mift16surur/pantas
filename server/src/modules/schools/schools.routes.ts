import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import * as XLSX from 'xlsx';
import { SchoolLevel } from '@prisma/client';
import { z } from 'zod';
import prisma from '../../config/db';
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware';
import { uploadExcelMiddleware } from '../../middlewares/upload.middleware';

const router = Router();

const schoolSchema = z.object({
  npsn: z.string().optional().nullable(),
  name: z.string().min(2, 'Nama sekolah wajib diisi'),
  level: z.nativeEnum(SchoolLevel),
  address: z.string().optional().nullable(),
  village: z.string().optional().nullable(),
  ttdDay: z.string().optional().nullable(),
  guruName: z.string().optional(),
  guruEmail: z.string().email().optional().or(z.literal('')),
  guruPassword: z.string().min(6).optional().or(z.literal('')),
});

router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const { level, search } = req.query;
    const where: Record<string, unknown> = {};

    if (req.user!.role === 'GURU_UKS' && req.user!.schoolId) {
      where.id = req.user!.schoolId;
    } else {
      if (level && Object.values(SchoolLevel).includes(level as SchoolLevel)) {
        where.level = level;
      }
      if (search && typeof search === 'string') {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { npsn: { contains: search, mode: 'insensitive' } },
          { village: { contains: search, mode: 'insensitive' } },
        ];
      }
    }

    const schools = await prisma.school.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, isActive: true } },
        _count: { select: { students: true, ttdActivities: true } },
      },
      orderBy: { name: 'asc' },
    });

    res.json(schools);
  } catch (error) {
    console.error('Get schools error:', error);
    res.status(500).json({ message: 'Gagal memuat data sekolah' });
  }
});

router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const school = await prisma.school.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, isActive: true } },
        _count: { select: { students: true, ttdActivities: true } },
      },
    });
    if (!school) {
      res.status(404).json({ message: 'Sekolah tidak ditemukan' });
      return;
    }
    res.json(school);
  } catch (error) {
    console.error('Get school detail error:', error);
    res.status(500).json({ message: 'Gagal memuat detail sekolah' });
  }
});

router.post('/', authenticate, authorizeRoles('NAKES'), async (req: Request, res: Response) => {
  try {
    const parsed = schoolSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0].message });
      return;
    }

    const { npsn, name, level, address, village, ttdDay, guruName, guruEmail, guruPassword } =
      parsed.data;

    const school = await prisma.$transaction(async (tx) => {
      const created = await tx.school.create({
        data: {
          npsn: npsn?.trim() || null,
          name: name.trim(),
          level,
          address: address?.trim() || null,
          village: village?.trim() || null,
          ttdDay: ttdDay?.trim() || null,
        },
      });

      if (guruEmail && guruPassword) {
        const passwordHash = await bcrypt.hash(guruPassword, 10);
        await tx.user.create({
          data: {
            name: guruName?.trim() || `Guru UKS ${name.trim()}`,
            email: guruEmail.toLowerCase().trim(),
            passwordHash,
            role: 'GURU_UKS',
            schoolId: created.id,
          },
        });
      }

      return tx.school.findUnique({
        where: { id: created.id },
        include: {
          user: { select: { id: true, name: true, email: true, isActive: true } },
          _count: { select: { students: true } },
        },
      });
    });

    res.status(201).json(school);
  } catch (error: unknown) {
    console.error('Create school error:', error);
    const err = error as { code?: string };
    if (err.code === 'P2002') {
      res.status(409).json({ message: 'NPSN atau Email Guru UKS sudah terdaftar' });
      return;
    }
    res.status(500).json({ message: 'Gagal menambahkan sekolah' });
  }
});

router.put('/:id', authenticate, authorizeRoles('NAKES'), async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const parsed = schoolSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0].message });
      return;
    }

    const { npsn, name, level, address, village, ttdDay, guruName, guruEmail, guruPassword } =
      parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.school.update({
        where: { id },
        data: {
          ...(npsn !== undefined ? { npsn: npsn?.trim() || null } : {}),
          ...(name !== undefined ? { name: name.trim() } : {}),
          ...(level !== undefined ? { level } : {}),
          ...(address !== undefined ? { address: address?.trim() || null } : {}),
          ...(village !== undefined ? { village: village?.trim() || null } : {}),
          ...(ttdDay !== undefined ? { ttdDay: ttdDay?.trim() || null } : {}),
        },
      });

      if (guruEmail) {
        const existingUser = await tx.user.findUnique({ where: { schoolId: id } });
        const passwordHash = guruPassword ? await bcrypt.hash(guruPassword, 10) : undefined;
        if (existingUser) {
          await tx.user.update({
            where: { id: existingUser.id },
            data: {
              name: guruName?.trim() || existingUser.name,
              email: guruEmail.toLowerCase().trim(),
              ...(passwordHash ? { passwordHash } : {}),
            },
          });
        } else if (passwordHash) {
          await tx.user.create({
            data: {
              name: guruName?.trim() || `Guru UKS ${name || ''}`.trim(),
              email: guruEmail.toLowerCase().trim(),
              passwordHash,
              role: 'GURU_UKS',
              schoolId: id,
            },
          });
        }
      }

      return tx.school.findUnique({
        where: { id },
        include: {
          user: { select: { id: true, name: true, email: true, isActive: true } },
          _count: { select: { students: true } },
        },
      });
    });

    res.json(updated);
  } catch (error: unknown) {
    console.error('Update school error:', error);
    const err = error as { code?: string };
    if (err.code === 'P2002') {
      res.status(409).json({ message: 'NPSN atau Email sudah digunakan' });
      return;
    }
    res.status(500).json({ message: 'Gagal memperbarui data sekolah' });
  }
});

router.delete('/:id', authenticate, authorizeRoles('NAKES'), async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.school.delete({ where: { id } });
    res.json({ message: 'Sekolah berhasil dihapus' });
  } catch (error) {
    console.error('Delete school error:', error);
    res.status(500).json({ message: 'Gagal menghapus sekolah' });
  }
});

function normalizeLevel(raw: unknown): SchoolLevel {
  const val = String(raw || '').toUpperCase().replace(/[^A-Z]/g, '');
  if (val.includes('TK') || val.includes('PAUD')) return 'TK_PAUD';
  if (val.includes('SMA') || val.includes('SMK') || val.includes('MA')) return 'SMA_SMK';
  if (val.includes('SMP') || val.includes('MTS')) return 'SMP';
  return 'SD';
}

router.post(
  '/import',
  authenticate,
  authorizeRoles('NAKES'),
  uploadExcelMiddleware.single('file'),
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({ message: 'File Excel wajib diunggah' });
        return;
      }

      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[sheetName]);

      let imported = 0;
      const errors: string[] = [];

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const name = String(row.name || row.nama || row.Nama || row['Nama Sekolah'] || '').trim();
        if (!name) {
          errors.push(`Baris ${i + 2}: Nama sekolah kosong`);
          continue;
        }

        const npsn = String(row.npsn || row.NPSN || '').trim() || null;
        const level = normalizeLevel(row.level || row.jenjang || row.Jenjang || 'SD');
        const address = String(row.address || row.alamat || row.Alamat || '').trim() || null;
        const village = String(row.village || row.desa || row.Desa || row.kelurahan || '').trim() || null;
        const ttdDay = String(row.ttdDay || row.hari_ttd || row['Hari TTD'] || '').trim() || null;

        try {
          if (npsn) {
            await prisma.school.upsert({
              where: { npsn },
              update: { name, level, address, village, ttdDay },
              create: { npsn, name, level, address, village, ttdDay },
            });
          } else {
            await prisma.school.create({
              data: { name, level, address, village, ttdDay },
            });
          }
          imported++;
        } catch (err) {
          errors.push(`Baris ${i + 2} (${name}): ${(err as Error).message}`);
        }
      }

      res.json({
        message: `Berhasil mengimpor ${imported} sekolah`,
        imported,
        total: rows.length,
        errors,
      });
    } catch (error) {
      console.error('Import schools error:', error);
      res.status(500).json({ message: 'Gagal mengimpor file Excel sekolah' });
    }
  }
);

export default router;
