import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '../../config/db';
import { authenticate, signAuthToken } from '../../middlewares/auth.middleware';

const router = Router();

const loginSchema = z.object({
  email: z.string().email('Email tidak valid'),
  password: z.string().min(4, 'Password minimal 4 karakter'),
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0].message });
      return;
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: { school: true },
    });

    if (!user || !user.isActive) {
      res.status(401).json({ message: 'Email atau password salah' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ message: 'Email atau password salah' });
      return;
    }

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      schoolId: user.schoolId,
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        schoolId: user.schoolId,
        school: user.school,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat login' });
  }
});

router.get('/me', authenticate, async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { school: true },
    });

    if (!user) {
      res.status(404).json({ message: 'Pengguna tidak ditemukan' });
      return;
    }

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      schoolId: user.schoolId,
      school: user.school,
    });
  } catch (error) {
    console.error('Me error:', error);
    res.status(500).json({ message: 'Gagal memuat profil pengguna' });
  }
});

const updateProfileSchema = z.object({
  name: z.string().min(2, 'Nama minimal 2 karakter').optional(),
  email: z.string().email('Email tidak valid').optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6, 'Password baru minimal 6 karakter').optional().or(z.literal('')),
});

router.put('/me', authenticate, async (req: Request, res: Response) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0].message });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { school: true },
    });

    if (!user) {
      res.status(404).json({ message: 'Pengguna tidak ditemukan' });
      return;
    }

    const { name, email, currentPassword, newPassword } = parsed.data;
    const updateData: { name?: string; email?: string; passwordHash?: string } = {};

    if (name && name.trim()) updateData.name = name.trim();
    if (email && email.trim()) updateData.email = email.toLowerCase().trim();

    if (newPassword && newPassword.trim() !== '') {
      if (!currentPassword) {
        res.status(400).json({ message: 'Masukkan password saat ini untuk mengganti password' });
        return;
      }
      const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isValid) {
        res.status(400).json({ message: 'Password saat ini tidak sesuai' });
        return;
      }
      updateData.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      include: { school: true },
    });

    const token = signAuthToken({
      userId: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
      schoolId: updated.schoolId,
    });

    res.json({
      message: 'Profil akun berhasil diperbarui',
      token,
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        schoolId: updated.schoolId,
        school: updated.school,
      },
    });
  } catch (error: unknown) {
    console.error('Update profile error:', error);
    const err = error as { code?: string };
    if (err.code === 'P2002') {
      res.status(409).json({ message: 'Email sudah digunakan oleh akun lain' });
      return;
    }
    res.status(500).json({ message: 'Gagal memperbarui profil akun' });
  }
});

export default router;
