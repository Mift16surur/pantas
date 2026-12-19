# PANTAS — Pemantauan Kesehatan Anak Sekolah

Aplikasi full-stack untuk pemantauan skrining kesehatan anak sekolah, kalkulasi otomatis Z-Score WHO, evaluasi aturan dinamis (Anemia, Triase, Rujukan), monitoring Tablet Tambah Darah (TTD) Rematri, Obat Cacing TK/PAUD (Februari & Agustus), serta Portal Rapor Digital Orang Tua.

## Struktur Proyek

- `server/` — Backend Express.js + TypeScript + Prisma + PostgreSQL (Neon) + Cloudinary
- `app/` — Frontend Next.js App Router + Tailwind CSS + Recharts + SheetJS (Excel)

## Cara Menjalankan

### 1. Konfigurasi Database & Backend (`server/`)

1. Buka `server/.env` dan isi `DATABASE_URL` serta `DIRECT_URL` dengan connection string Neon PostgreSQL Anda (dan opsional kredensial Cloudinary; jika kosong, upload foto otomatis tersimpan secara lokal di `server/uploads/ttd`).
2. Jalankan migrasi & seed data awal:

```bash
cd server
npm run prisma:push
npm run prisma:seed
npm run dev
```

Backend akan berjalan di `http://localhost:4000`.

### 2. Jalankan Frontend (`app/`)

```bash
cd app
npm run dev
```

Frontend akan berjalan di `http://localhost:3000`.

## Akun Demo (Hasil Seed)

- **Nakes (Puskesmas):** `nakes@pantas.id` / `pantas123`
- **Guru UKS TK:** `guru.tk@pantas.id` / `pantas123`
- **Guru UKS SD:** `guru.sd@pantas.id` / `pantas123`
- **Guru UKS SMP:** `guru.smp@pantas.id` / `pantas123`
- **Guru UKS SMA:** `guru.sma@pantas.id` / `pantas123`
- **Portal Orang Tua (`/cek-rapor`):** NIK `3201010101120004`, Nama `Nadia Azzahra Putri`, Tanggal Lahir `2012-08-17`
