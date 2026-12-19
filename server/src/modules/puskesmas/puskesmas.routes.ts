import { Router, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '../../config/db';
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware';
import { uploadPhotosMiddleware } from '../../middlewares/upload.middleware';
import { uploadTtdPhoto } from '../../config/cloudinary';

const router = Router();

export const DEFAULT_PUSKESMAS_PROFILE = {
  id: 'default',
  puskesmasName: 'UPTD Puskesmas Sukamaju',
  tagline: 'Melayani Sepenuh Hati untuk Generasi Sehat & Cerdas',
  address: 'Jl. Kesehatan Raya No. 1, Kec. Sukamaju',
  phone: '(021) 555-0199',
  leaderName: 'dr. Ratna Dewi Kusuma, M.K.M',
  leaderTitle: 'Kepala UPTD Puskesmas Sukamaju',
  leaderPhotoUrl: null as string | null,
  welcomeMessage:
    'Selamat datang di platform PANTAS (Pantau Anak Tumbuh Aktif Sehat). Melalui sinergi antara tenaga kesehatan Puskesmas, Guru UKS di setiap sekolah, dan peran aktif orang tua di rumah, kami berkomitmen mengawal tumbuh kembang anak sejak usia TK/PAUD hingga SMA/SMK secara akurat, transparan, dan berkelanjutan.',
  vision:
    'Terwujudnya peserta didik yang sehat, tumbuh kembang optimal, aktif, bebas anemia, dan berdaya saing melalui layanan UKS digital yang terintegrasi.',
  missionsJson: [
    'Menyelenggarakan skrining kesehatan dan pemantauan status gizi berkala berbasis standar Z-Score WHO di seluruh jenjang sekolah binaan.',
    'Mendeteksi dini anemia, gangguan tumbuh kembang, serta mempercepat tindak lanjut rujukan medis ke Puskesmas.',
    'Mengawal program pencegahan rutin berupa konsumsi Tablet Tambah Darah (TTD) remaja putri dan pemberian Obat Cacing bagi siswa TK/PAUD.',
    'Menghadirkan Rapor Kesehatan Digital yang mudah diakses dan dicetak langsung oleh orang tua siswa.',
  ],
};

async function getOrCreateProfile() {
  const existing = await prisma.puskesmasProfile.findUnique({
    where: { id: 'default' },
  });
  if (existing) return existing;

  return prisma.puskesmasProfile.create({
    data: {
      ...DEFAULT_PUSKESMAS_PROFILE,
      missionsJson: DEFAULT_PUSKESMAS_PROFILE.missionsJson as Prisma.InputJsonValue,
    },
  });
}

// Endpoint publik untuk halaman Beranda
router.get('/profile', async (_req: Request, res: Response) => {
  try {
    const profile = await getOrCreateProfile();
    res.json(profile);
  } catch (error) {
    console.error('Get puskesmas profile error:', error);
    // Fallback agar beranda tetap tampil mulus
    res.json(DEFAULT_PUSKESMAS_PROFILE);
  }
});

const updateProfileSchema = z.object({
  puskesmasName: z.string().min(2, 'Nama Puskesmas wajib diisi'),
  tagline: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  leaderName: z.string().min(2, 'Nama pejabat/pimpinan wajib diisi'),
  leaderTitle: z.string().min(2, 'Jabatan wajib diisi'),
  leaderPhotoUrl: z.string().nullable().optional(),
  welcomeMessage: z.string().min(10, 'Sambutan minimal 10 karakter'),
  vision: z.string().min(5, 'Visi wajib diisi'),
  missionsJson: z.array(z.string().min(1)).min(1, 'Minimal isi 1 poin misi'),
});

router.put(
  '/profile',
  authenticate,
  authorizeRoles('ADMIN', 'NAKES'),
  async (req: Request, res: Response) => {
    try {
      const parsed = updateProfileSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ message: parsed.error.issues[0].message });
        return;
      }

      const d = parsed.data;
      const updated = await prisma.puskesmasProfile.upsert({
        where: { id: 'default' },
        update: {
          puskesmasName: d.puskesmasName.trim(),
          tagline: d.tagline?.trim() || null,
          address: d.address?.trim() || null,
          phone: d.phone?.trim() || null,
          leaderName: d.leaderName.trim(),
          leaderTitle: d.leaderTitle.trim(),
          ...(d.leaderPhotoUrl !== undefined ? { leaderPhotoUrl: d.leaderPhotoUrl } : {}),
          welcomeMessage: d.welcomeMessage.trim(),
          vision: d.vision.trim(),
          missionsJson: d.missionsJson.map((m) => m.trim()).filter(Boolean) as Prisma.InputJsonValue,
        },
        create: {
          id: 'default',
          puskesmasName: d.puskesmasName.trim(),
          tagline: d.tagline?.trim() || null,
          address: d.address?.trim() || null,
          phone: d.phone?.trim() || null,
          leaderName: d.leaderName.trim(),
          leaderTitle: d.leaderTitle.trim(),
          leaderPhotoUrl: d.leaderPhotoUrl || null,
          welcomeMessage: d.welcomeMessage.trim(),
          vision: d.vision.trim(),
          missionsJson: d.missionsJson.map((m) => m.trim()).filter(Boolean) as Prisma.InputJsonValue,
        },
      });

      res.json({ message: 'Profil Puskesmas & Sambutan berhasil diperbarui', profile: updated });
    } catch (error) {
      console.error('Update puskesmas profile error:', error);
      res.status(500).json({ message: 'Gagal memperbarui profil Puskesmas' });
    }
  }
);

router.post(
  '/profile/photo',
  authenticate,
  authorizeRoles('ADMIN', 'NAKES'),
  uploadPhotosMiddleware.single('photo'),
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({ message: 'File foto wajib diunggah' });
        return;
      }

      await getOrCreateProfile();
      const uploaded = await uploadTtdPhoto(req.file.buffer, req.file.originalname, 'pantas/puskesmas');
      const updated = await prisma.puskesmasProfile.update({
        where: { id: 'default' },
        data: { leaderPhotoUrl: uploaded.photoUrl },
      });

      res.json({ message: 'Foto pimpinan berhasil diperbarui', photoUrl: updated.leaderPhotoUrl });
    } catch (error) {
      console.error('Upload leader photo error:', error);
      res.status(500).json({ message: 'Gagal mengunggah foto pimpinan' });
    }
  }
);

export default router;
