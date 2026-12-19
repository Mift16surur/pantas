import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { z } from 'zod';
import prisma from '../../config/db';
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware';

const router = Router();

const DEFAULT_PERMISSIONS = [
  // NAKES
  { role: 'NAKES' as const, moduleKey: 'schools', moduleName: 'Data Sekolah', canView: true, canCreate: true, canEdit: true, canDelete: true },
  { role: 'NAKES' as const, moduleKey: 'students', moduleName: 'Data Siswa', canView: true, canCreate: true, canEdit: true, canDelete: true },
  { role: 'NAKES' as const, moduleKey: 'screenings', moduleName: 'Pemeriksaan & Skrining', canView: true, canCreate: true, canEdit: true, canDelete: true },
  { role: 'NAKES' as const, moduleKey: 'masters', moduleName: 'Master Aturan & Form', canView: true, canCreate: true, canEdit: true, canDelete: true },
  { role: 'NAKES' as const, moduleKey: 'ttd', moduleName: 'Monitoring TTD', canView: true, canCreate: true, canEdit: true, canDelete: false },
  { role: 'NAKES' as const, moduleKey: 'deworming', moduleName: 'Obat Cacing TK/PAUD', canView: true, canCreate: true, canEdit: true, canDelete: false },
  { role: 'NAKES' as const, moduleKey: 'export', moduleName: 'Ekspor Laporan Excel', canView: true, canCreate: false, canEdit: false, canDelete: false },
  // GURU_UKS
  { role: 'GURU_UKS' as const, moduleKey: 'schools', moduleName: 'Data Sekolah', canView: false, canCreate: false, canEdit: false, canDelete: false },
  { role: 'GURU_UKS' as const, moduleKey: 'students', moduleName: 'Data Siswa', canView: true, canCreate: true, canEdit: true, canDelete: false },
  { role: 'GURU_UKS' as const, moduleKey: 'screenings', moduleName: 'Feedback Skrining', canView: true, canCreate: false, canEdit: false, canDelete: false },
  { role: 'GURU_UKS' as const, moduleKey: 'masters', moduleName: 'Master Aturan & Form', canView: false, canCreate: false, canEdit: false, canDelete: false },
  { role: 'GURU_UKS' as const, moduleKey: 'ttd', moduleName: 'Checklist TTD & Foto', canView: true, canCreate: true, canEdit: true, canDelete: true },
  { role: 'GURU_UKS' as const, moduleKey: 'deworming', moduleName: 'Obat Cacing TK/PAUD', canView: true, canCreate: true, canEdit: true, canDelete: false },
  { role: 'GURU_UKS' as const, moduleKey: 'export', moduleName: 'Ekspor Laporan Excel', canView: true, canCreate: false, canEdit: false, canDelete: false },
];

async function ensureDefaultPermissions() {
  const count = await prisma.rolePermission.count();
  if (count === 0) {
    await prisma.rolePermission.createMany({ data: DEFAULT_PERMISSIONS });
  }
}

const createUserSchema = z.object({
  name: z.string().min(2, 'Nama wajib diisi'),
  email: z.string().email('Email tidak valid'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
  role: z.nativeEnum(Role),
  schoolId: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

const updateUserSchema = z.object({
  name: z.string().min(2, 'Nama wajib diisi').optional(),
  email: z.string().email('Email tidak valid').optional(),
  password: z.string().min(6, 'Password minimal 6 karakter').optional().or(z.literal('')),
  role: z.nativeEnum(Role).optional(),
  schoolId: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

// Dapat diakses semua role yang login untuk membaca hak akses RBAC dirinya
router.get('/my-permissions', authenticate, async (req: Request, res: Response) => {
  try {
    await ensureDefaultPermissions();
    if (req.user!.role === 'ADMIN') {
      res.json(
        DEFAULT_PERMISSIONS.filter((p) => p.role === 'NAKES').map((p) => ({
          ...p,
          role: 'ADMIN',
          canView: true,
          canCreate: true,
          canEdit: true,
          canDelete: true,
        }))
      );
      return;
    }

    const perms = await prisma.rolePermission.findMany({
      where: { role: req.user!.role },
      orderBy: { moduleKey: 'asc' },
    });
    res.json(perms);
  } catch (error) {
    console.error('Get my permissions error:', error);
    res.status(500).json({ message: 'Gagal memuat hak akses pengguna' });
  }
});

// ========================
// ADMIN ONLY ENDPOINTS
// ========================
router.get('/overview', authenticate, authorizeRoles('ADMIN'), async (_req: Request, res: Response) => {
  try {
    await ensureDefaultPermissions();
    const [totalUsers, adminCount, nakesCount, guruCount, activeUsers, totalSchools, totalStudents, totalScreenings] =
      await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { role: 'ADMIN' } }),
        prisma.user.count({ where: { role: 'NAKES' } }),
        prisma.user.count({ where: { role: 'GURU_UKS' } }),
        prisma.user.count({ where: { isActive: true } }),
        prisma.school.count(),
        prisma.student.count(),
        prisma.screening.count(),
      ]);

    res.json({
      users: {
        total: totalUsers,
        admin: adminCount,
        nakes: nakesCount,
        guru: guruCount,
        active: activeUsers,
        inactive: totalUsers - activeUsers,
      },
      system: {
        schools: totalSchools,
        students: totalStudents,
        screenings: totalScreenings,
      },
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    res.status(500).json({ message: 'Gagal memuat ringkasan administrator' });
  }
});

router.get('/users', authenticate, authorizeRoles('ADMIN'), async (req: Request, res: Response) => {
  try {
    const { role, search } = req.query;
    const where: Record<string, unknown> = {};

    if (role && Object.values(Role).includes(role as Role)) {
      where.role = role;
    }
    if (search && typeof search === 'string') {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        schoolId: true,
        school: { select: { id: true, name: true, level: true } },
        isActive: true,
        createdAt: true,
      },
      orderBy: [{ role: 'asc' }, { name: 'asc' }],
    });

    res.json(users);
  } catch (error) {
    console.error('Admin get users error:', error);
    res.status(500).json({ message: 'Gagal memuat daftar pengguna' });
  }
});

router.post('/users', authenticate, authorizeRoles('ADMIN'), async (req: Request, res: Response) => {
  try {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0].message });
      return;
    }

    const { name, email, password, role, schoolId, isActive } = parsed.data;
    if (role === 'GURU_UKS' && !schoolId) {
      res.status(400).json({ message: 'Akun Guru UKS wajib ditautkan ke sekolah' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.toLowerCase().trim(),
        passwordHash,
        role,
        schoolId: role === 'GURU_UKS' ? schoolId || null : null,
        isActive: isActive ?? true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        schoolId: true,
        school: { select: { id: true, name: true, level: true } },
        isActive: true,
        createdAt: true,
      },
    });

    res.status(201).json(created);
  } catch (error: unknown) {
    console.error('Admin create user error:', error);
    const err = error as { code?: string };
    if (err.code === 'P2002') {
      res.status(409).json({ message: 'Email sudah terdaftar atau sekolah sudah memiliki akun Guru UKS' });
      return;
    }
    res.status(500).json({ message: 'Gagal membuat akun pengguna' });
  }
});

router.put('/users/:id', authenticate, authorizeRoles('ADMIN'), async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0].message });
      return;
    }

    const { name, email, password, role, schoolId, isActive } = parsed.data;
    const data: Record<string, unknown> = {};
    if (name !== undefined) data.name = name.trim();
    if (email !== undefined) data.email = email.toLowerCase().trim();
    if (role !== undefined) {
      data.role = role;
      data.schoolId = role === 'GURU_UKS' ? schoolId || null : null;
    } else if (schoolId !== undefined) {
      data.schoolId = schoolId || null;
    }
    if (isActive !== undefined) data.isActive = isActive;
    if (password && password.trim() !== '') {
      data.passwordHash = await bcrypt.hash(password, 10);
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        schoolId: true,
        school: { select: { id: true, name: true, level: true } },
        isActive: true,
        createdAt: true,
      },
    });

    res.json(updated);
  } catch (error: unknown) {
    console.error('Admin update user error:', error);
    const err = error as { code?: string };
    if (err.code === 'P2002') {
      res.status(409).json({ message: 'Email sudah digunakan atau sekolah sudah memiliki akun Guru UKS' });
      return;
    }
    res.status(500).json({ message: 'Gagal memperbarui pengguna' });
  }
});

router.delete('/users/:id', authenticate, authorizeRoles('ADMIN'), async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (id === req.user!.userId) {
      res.status(400).json({ message: 'Anda tidak dapat menghapus akun Administrator Anda sendiri' });
      return;
    }
    await prisma.user.delete({ where: { id } });
    res.json({ message: 'Akun pengguna berhasil dihapus' });
  } catch (error) {
    console.error('Admin delete user error:', error);
    res.status(500).json({ message: 'Gagal menghapus pengguna' });
  }
});

router.get('/permissions', authenticate, authorizeRoles('ADMIN'), async (_req: Request, res: Response) => {
  try {
    await ensureDefaultPermissions();
    const permissions = await prisma.rolePermission.findMany({
      orderBy: [{ role: 'asc' }, { moduleKey: 'asc' }],
    });
    res.json(permissions);
  } catch (error) {
    console.error('Admin get permissions error:', error);
    res.status(500).json({ message: 'Gagal memuat matriks RBAC' });
  }
});

const updatePermissionsSchema = z.object({
  permissions: z.array(
    z.object({
      id: z.string(),
      canView: z.boolean(),
      canCreate: z.boolean(),
      canEdit: z.boolean(),
      canDelete: z.boolean(),
    })
  ),
});

router.put('/permissions', authenticate, authorizeRoles('ADMIN'), async (req: Request, res: Response) => {
  try {
    const parsed = updatePermissionsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: 'Format data RBAC tidak valid' });
      return;
    }

    await prisma.$transaction(
      parsed.data.permissions.map((p) =>
        prisma.rolePermission.update({
          where: { id: p.id },
          data: {
            canView: p.canView,
            canCreate: p.canCreate,
            canEdit: p.canEdit,
            canDelete: p.canDelete,
          },
        })
      )
    );

    const updated = await prisma.rolePermission.findMany({
      orderBy: [{ role: 'asc' }, { moduleKey: 'asc' }],
    });
    res.json({ message: 'Pengaturan RBAC berhasil disimpan', permissions: updated });
  } catch (error) {
    console.error('Admin update permissions error:', error);
    res.status(500).json({ message: 'Gagal menyimpan pengaturan RBAC' });
  }
});

export default router;
