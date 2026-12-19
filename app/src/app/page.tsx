'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Sparkles,
  FileText,
  Pill,
  Activity,
  ArrowRight,
  Stethoscope,
  Quote,
  Building2,
  Target,
  CheckCircle2,
  Camera,
  Calendar,
  Users,
  ChevronDown,
  MapPin,
  Phone,
  GraduationCap,
  HeartHandshake,
  AlertTriangle,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { PuskesmasProfile } from '@/types';

const FALLBACK_PROFILE: PuskesmasProfile = {
  id: 'default',
  puskesmasName: 'UPTD Puskesmas Sukamaju',
  tagline: 'Melayani Sepenuh Hati untuk Generasi Sehat & Cerdas',
  address: 'Jl. Kesehatan Raya No. 1, Kec. Sukamaju',
  phone: '(021) 555-0199',
  leaderName: 'dr. Ratna Dewi Kusuma, M.K.M',
  leaderTitle: 'Kepala UPTD Puskesmas Sukamaju',
  leaderPhotoUrl: null,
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

const LEVEL_TABS = [
  {
    key: 'TK_PAUD',
    label: 'TK / PAUD',
    age: 'Usia 3–6 Tahun',
    focus: 'Tumbuh Kembang Dini & Pencegahan Kecacingan',
    items: [
      'Pengukuran TB, BB & Z-Score WHO (TB/U, BB/U, IMT/U)',
      'Pengukuran Lingkar Kepala berkala',
      'Pemeriksaan Kesehatan Gigi, Mata & Telinga',
      'Program Obat Cacing 2x Setahun (Februari & Agustus)',
    ],
    badge: 'Pengingat Otomatis Obat Cacing',
  },
  {
    key: 'SD',
    label: 'SD / MI',
    age: 'Usia 7–12 Tahun',
    focus: 'Skrining Fisik Dasar & Perilaku Hidup Bersih',
    items: [
      'Pemantauan Z-Score TB/U, BB/U (≤10 thn), & IMT/U',
      'Skrining Karies Gigi & Kesehatan Mulut',
      'Pemeriksaan Ketajaman Penglihatan (Visus Mata) & Telinga',
      'Evaluasi Kebersihan Kuku, Rambut, & Rapor PDF Orang Tua',
    ],
    badge: 'Deteksi Dini Stunting & Visus',
  },
  {
    key: 'SMP',
    label: 'SMP / MTs',
    age: 'Usia 13–15 Tahun',
    focus: 'Pencegahan Anemia Remaja Putri & Tensi',
    items: [
      'Pemeriksaan Kadar Hemoglobin (Hb) & Klasifikasi Anemia',
      'Pengukuran Tekanan Darah (Sistolik / Diastolik)',
      'Pemantauan Tablet Tambah Darah (TTD) Mingguan + Min. 3 Foto',
      'Check-in TTD Mandiri oleh Orang Tua di Portal Ortu',
    ],
    badge: 'Program Aksi Bergizi & TTD',
  },
  {
    key: 'SMA_SMK',
    label: 'SMA / SMK / MA',
    age: 'Usia 16–18 Tahun',
    focus: 'Kesehatan Remaja, Anemia & Skrining Jiwa',
    items: [
      'Pemeriksaan Kadar Hemoglobin (Hb) & Tensi Remaja',
      'Skrining Kesehatan Jiwa (SDQ) & Konseling Dini',
      'Monitoring TTD Rematri Mingguan & Dokumentasi Sekolah',
      'Evaluasi Rujukan Otomatis ke Puskesmas bila berisiko',
    ],
    badge: 'Persiapan Generasi Sehat Dewasa',
  },
];

const FAQS = [
  {
    q: 'Bagaimana cara orang tua melihat Rapor Kesehatan anak?',
    a: 'Orang tua cukup klik tombol "Portal Orang Tua" atau "Cek Rapor Kesehatan Anak", lalu masukkan NIK siswa, Nama Lengkap, dan Tanggal Lahir. Tidak perlu membuat akun atau menginstal aplikasi tambahan.',
  },
  {
    q: 'Apakah hasil Z-Score WHO dihitung otomatis?',
    a: 'Ya. Saat Bidan atau Perawat memasukkan Tinggi Badan dan Berat Badan siswa, sistem otomatis menghitung umur dalam bulan, Z-Score TB/U, BB/U (usia ≤10 tahun), dan IMT/U beserta status gizinya sesuai referensi LMS WHO.',
  },
  {
    q: 'Mengapa laporan TTD mingguan sekolah mewajibkan minimal 3 foto?',
    a: 'Syarat minimal 3 foto kegiatan minum TTD bersama memastikan validitas dokumentasi di sekolah. Foto akan otomatis dikompresi di perangkat guru sebelum diunggah agar tetap ringan dan hemat kuota.',
  },
  {
    q: 'Bisakah Puskesmas mengubah ambang batas Anemia atau item pemeriksaan?',
    a: 'Bisa. Melalui menu Master Aturan, Tenaga Kesehatan maupun Administrator dapat menyesuaikan ambang batas Anemia, Triase, Rujukan, serta menambah/mengubah poin pemeriksaan untuk setiap jenjang sekolah.',
  },
];

export default function HomePage() {
  const [profile, setProfile] = useState<PuskesmasProfile>(FALLBACK_PROFILE);
  const [activeLevel, setActiveLevel] = useState('TK_PAUD');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    apiFetch<PuskesmasProfile>('/puskesmas/profile', { auth: false })
      .then((res) => {
        if (res && res.puskesmasName) {
          setProfile(res);
        }
      })
      .catch(() => {
        // tetap tampilkan fallback default bila backend belum aktif
      });
  }, []);

  const currentTab = LEVEL_TABS.find((t) => t.key === activeLevel) || LEVEL_TABS[0];
  const missions = Array.isArray(profile.missionsJson)
    ? profile.missionsJson
    : FALLBACK_PROFILE.missionsJson;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#dceae5] via-[#e4f0ec] to-[#d6e6e0] text-slate-900">
      {/* ===== Topbar Melayang ===== */}
      <div className="sticky top-4 z-30 mx-auto max-w-6xl px-4 sm:px-6">
        <header className="flex items-center justify-between gap-4 rounded-[2rem] border border-teal-200/80 bg-[#f4faf8]/95 px-5 py-3 shadow-[0_14px_40px_-12px_rgba(15,41,36,0.20)] backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-teal-100 bg-white p-1.5 shadow-sm">
              <img
                src="/logo-icon.png"
                alt="Logo PANTAS"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-teal-950">PANTAS</span>
              <p className="text-[11px] font-semibold text-teal-700">
                Pantau Anak Tumbuh Aktif Sehat
              </p>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-xs font-bold text-slate-600 md:flex">
            <a href="#sambutan" className="transition hover:text-teal-700">
              Sambutan &amp; Visi
            </a>
            <a href="#fitur" className="transition hover:text-teal-700">
              Fitur Utama
            </a>
            <a href="#jenjang" className="transition hover:text-teal-700">
              Cakupan Jenjang
            </a>
            <a href="#faq" className="transition hover:text-teal-700">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/cek-rapor"
              className="rounded-full border border-teal-200/90 bg-white px-4 py-2 text-xs font-bold text-teal-900 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500 hover:bg-gradient-to-r hover:from-emerald-600 hover:to-teal-500 hover:text-white hover:shadow-[0_10px_24px_-5px_rgba(16,185,129,0.6)] sm:text-sm"
            >
              Portal Orang Tua
            </Link>
            <Link
              href="/login"
              className="rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 px-4 py-2 text-xs font-bold text-white shadow-md shadow-emerald-600/20 transition hover:from-emerald-700 hover:to-teal-600 sm:text-sm"
            >
              Masuk Petugas
            </Link>
          </div>
        </header>
      </div>

      {/* ===== Hero Section (Section 01 — Tetap) ===== */}
      <main>
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
        <section className="mx-auto max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-200/80 bg-[#f8fbfa] px-4 py-1.5 text-xs font-bold text-teal-800 shadow-xs">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            {profile.puskesmasName} • Platform UKS &amp; Puskesmas Terintegrasi
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Pantau Tumbuh Kembang &amp; Kesehatan Siswa{' '}
            <span className="bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">
              Lebih Ceria &amp; Akurat
            </span>
          </h1>
          <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
            Dari skrining kesehatan berkala, kalkulasi otomatis Z-Score WHO, evaluasi anemia &amp;
            rujukan dinamis, hingga pemantauan Tablet Tambah Darah (TTD) dan Obat Cacing TK/PAUD
            dalam satu ekosistem modern.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/cek-rapor"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:from-emerald-700 hover:to-teal-600 sm:text-base"
            >
              <FileText className="h-5 w-5" />
              Cek Rapor Kesehatan Anak
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-[#f8fbfa] px-6 py-3.5 text-sm font-bold text-teal-900 shadow-xs transition hover:bg-white sm:text-base"
            >
              <Stethoscope className="h-5 w-5 text-teal-600" />
              Login Nakes &amp; Guru UKS
            </Link>
          </div>
        </section>

        {/* 4 Kartu Fitur Ringkas */}
        <section className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Activity,
              title: 'Z-Score WHO Otomatis',
              desc: 'Hitung TB/U, BB/U, dan IMT/U secara instan beserta grafik tren pertumbuhan.',
              bg: 'bg-teal-50 text-teal-700',
            },
            {
              icon: ShieldCheck,
              title: 'Aturan Triase Dinamis',
              desc: 'Nakes dapat mengatur ambang batas Anemia, Triase, dan Rujukan per jenjang.',
              bg: 'bg-amber-50 text-amber-700',
            },
            {
              icon: Pill,
              title: 'Monitoring TTD Rematri',
              desc: 'Checklist mingguan SMP/SMA, upload min. 3 foto terkompresi, & check-in orang tua.',
              bg: 'bg-rose-50 text-rose-700',
            },
            {
              icon: FileText,
              title: 'Obat Cacing & Rapor PDF',
              desc: 'Pengingat otomatis Februari & Agustus untuk TK/PAUD serta rapor siap cetak.',
              bg: 'bg-indigo-50 text-indigo-700',
            },
          ].map((f) => (
            <div
              key={f.title}
              className="rounded-3xl border border-teal-200/60 bg-[#f8fbfa] p-6 shadow-[0_8px_28px_-12px_rgba(15,41,36,0.14)] transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div
                className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl ${f.bg}`}
              >
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{f.desc}</p>
            </div>
          ))}
        </section>

        {/* Quick Stats Strip */}
        <section className="mt-8 grid grid-cols-2 gap-3 rounded-3xl border border-teal-200/70 bg-[#f2f8f6]/90 p-5 text-center shadow-sm sm:grid-cols-4">
          {[
            { value: '4 Jenjang', label: 'TK/PAUD, SD, SMP & SMA/SMK' },
            { value: '3 Indikator', label: 'Z-Score TB/U, BB/U & IMT/U' },
            { value: '2x Setahun', label: 'Pengingat Obat Cacing Feb & Ags' },
            { value: '100% Digital', label: 'Rapor Kesehatan & Cetak PDF' },
          ].map((st) => (
            <div key={st.label} className="px-2 py-1">
              <p className="text-xl font-extrabold text-teal-800 sm:text-2xl">{st.value}</p>
              <p className="mt-0.5 text-xs font-medium text-slate-600">{st.label}</p>
            </div>
          ))}
        </section>
        </div>

        {/* ===== SECTION 02: SAMBUTAN PIMPINAN & PROFIL VISI-MISI PUSKESMAS ===== */}
        <section
          id="sambutan"
          className="w-full scroll-mt-24 border-t border-teal-300/60 bg-[#eaf3f0]/90 py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1400px] px-4 sm:px-8 lg:px-12">
            <SectionDivider number="02" label="Profil & Sambutan Puskesmas" />
            <div className="mb-10 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-900/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-teal-900">
                <Building2 className="h-3.5 w-3.5" />
                Profil &amp; Sambutan Puskesmas
              </span>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {profile.puskesmasName}
              </h2>
              {profile.tagline && (
                <p className="mt-1 text-sm font-medium text-teal-800">{profile.tagline}</p>
              )}
            </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Kolom Kiri: Sambutan Kepala Puskesmas / Bidan / Perawat */}
            <div className="flex flex-col justify-between rounded-3xl border border-teal-200/70 bg-gradient-to-br from-emerald-950 via-teal-900 to-emerald-800 p-7 text-white shadow-xl lg:col-span-5">
              <div>
                <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-emerald-200">
                  <Quote className="h-5 w-5" />
                </div>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">
                  Kata Sambutan
                </p>
                <p className="mt-3 text-sm leading-relaxed text-emerald-50/95 sm:text-base">
                  &ldquo;{profile.welcomeMessage}&rdquo;
                </p>
              </div>

              <div className="mt-7 flex items-center gap-4 border-t border-white/15 pt-5">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-emerald-300/60 bg-white/15 text-xl font-extrabold text-white shadow-md">
                  {profile.leaderPhotoUrl ? (
                    <img
                      src={profile.leaderPhotoUrl}
                      alt={profile.leaderName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    profile.leaderName.trim().charAt(0).toUpperCase() || 'P'
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-base font-extrabold text-white">
                    {profile.leaderName}
                  </p>
                  <p className="text-xs font-semibold text-emerald-200">{profile.leaderTitle}</p>
                  <div className="mt-1.5 flex flex-wrap gap-3 text-[11px] text-emerald-100/80">
                    {profile.address && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {profile.address}
                      </span>
                    )}
                    {profile.phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {profile.phone}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Kolom Kanan: Visi & Misi Puskesmas */}
            <div className="flex flex-col justify-between gap-5 rounded-3xl border border-teal-200/70 bg-[#f8fbfa] p-7 shadow-[0_10px_32px_-12px_rgba(15,41,36,0.14)] lg:col-span-7">
              <div className="rounded-2xl border border-teal-100 bg-teal-50/70 p-5">
                <div className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-teal-800">
                  <Target className="h-4 w-4 text-teal-600" />
                  Visi Program Kesehatan Anak Sekolah
                </div>
                <p className="text-sm font-semibold leading-relaxed text-teal-950 sm:text-base">
                  {profile.vision}
                </p>
              </div>

              <div>
                <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Misi &amp; Komitmen Layanan
                </h3>
                <ul className="space-y-3">
                  {missions.map((m, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm text-slate-700">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-teal-500 text-xs font-extrabold text-white shadow-xs">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{m}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          </div>
        </section>

        {/* ===== SECTION 03: FITUR UTAMA (Z-SCORE, ANEMIA/TRIASE, TTD & OBAT CACING) ===== */}
        <section
          id="fitur"
          className="w-full scroll-mt-24 border-t border-teal-300/60 bg-[#dceae5] py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1400px] space-y-10 px-4 sm:px-8 lg:px-12">
            <SectionDivider number="03" label="Fitur Utama & Kalkulasi Klinis" />
            <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-teal-200/70 bg-[#f8fbfa] p-7 shadow-sm lg:grid-cols-2 lg:p-10">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-800">
                <Activity className="h-3.5 w-3.5" />
                Kalkulasi Otomatis Standar WHO
              </span>
              <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Hitung Z-Score TB/U, BB/U &amp; IMT/U Secara Instan
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Tidak perlu lagi membuka tabel referensi manual. Begitu Bidan atau Perawat
                memasukkan Tinggi Badan dan Berat Badan siswa, PANTAS otomatis menghitung usia dalam
                bulan dan nilai Z-Score berbasis metode LMS WHO beserta klasifikasi status gizinya.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                {[
                  'Deteksi otomatis Normal, Stunting (Pendek), Sangat Pendek, Gizi Kurang/Buruk, hingga Obesitas.',
                  'Grafik tren pertumbuhan tersimpan dari semester ke semester.',
                  'Mendukung impor massal Excel hasil skrining dari banyak sekolah sekaligus.',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Preview Kartu Z-Score */}
            <div className="rounded-3xl border border-teal-100 bg-gradient-to-br from-teal-50/90 to-white p-6 shadow-inner">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-teal-700">CONTOH PRATINJAU KALKULASI</p>
                  <p className="text-sm font-extrabold text-slate-900">
                    Nadia Azzahra • 14 Tahun (171 bln)
                  </p>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  Gizi Baik (Normal)
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl border border-teal-100 bg-white p-3.5 shadow-xs">
                  <p className="text-[11px] font-semibold text-slate-500">Z-Score TB/U</p>
                  <p className="mt-1 text-xl font-extrabold text-teal-700">-0.38</p>
                  <p className="text-[10px] text-emerald-600">Normal</p>
                </div>
                <div className="rounded-2xl border border-indigo-100 bg-white p-3.5 shadow-xs">
                  <p className="text-[11px] font-semibold text-slate-500">Z-Score IMT/U</p>
                  <p className="mt-1 text-xl font-extrabold text-indigo-700">-0.15</p>
                  <p className="text-[10px] text-emerald-600">Normal</p>
                </div>
                <div className="rounded-2xl border border-amber-100 bg-white p-3.5 shadow-xs">
                  <p className="text-[11px] font-semibold text-slate-500">TB / BB</p>
                  <p className="mt-1 text-lg font-extrabold text-slate-900">157 / 47</p>
                  <p className="text-[10px] text-slate-500">cm / kg</p>
                </div>
              </div>
              {/* Mini SVG Growth Curve */}
              <div className="mt-4 rounded-2xl border border-teal-100 bg-white p-4">
                <p className="mb-2 text-[11px] font-bold text-slate-500">
                  Kurva Tren Pertumbuhan Z-Score (WHO)
                </p>
                <svg viewBox="0 0 320 90" className="h-20 w-full">
                  <line x1="0" y1="45" x2="320" y2="45" stroke="#0d9488" strokeDasharray="4 4" strokeWidth="1" />
                  <line x1="0" y1="72" x2="320" y2="72" stroke="#f59e0b" strokeDasharray="3 3" strokeWidth="1" />
                  <path
                    d="M 15 62 Q 95 54, 165 48 T 305 36"
                    fill="none"
                    stroke="#0d9488"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <circle cx="15" cy="62" r="4" fill="#0d9488" />
                  <circle cx="165" cy="48" r="4" fill="#0d9488" />
                  <circle cx="305" cy="36" r="5" fill="#10b981" />
                </svg>
              </div>
            </div>
          </div>

          {/* ===== SECTION DETAIL 2: EVALUASI ANEMIA & TRIASE DINAMIS ===== */}
          <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-teal-200/70 bg-[#f8fbfa] p-7 shadow-sm lg:grid-cols-2 lg:p-10">
            {/* Visual Lampu Triase */}
            <div className="order-2 space-y-3 lg:order-1">
              {[
                {
                  tone: 'border-emerald-200 bg-emerald-50/80 text-emerald-900',
                  dot: 'bg-emerald-500',
                  title: 'Hijau — Sehat / Normal',
                  rule: 'Hb ≥ 12 g/dL • Z-Score Normal • Tidak ada keluhan',
                  action: 'Pertahankan pola makan bergizi seimbang & konsumsi TTD rutin.',
                },
                {
                  tone: 'border-amber-200 bg-amber-50/80 text-amber-900',
                  dot: 'bg-amber-500',
                  title: 'Kuning — Perlu Pemantauan',
                  rule: 'Hb 11.0 – 11.9 g/dL (Anemia Ringan) atau Stunting',
                  action: 'Pantau konsumsi TTD mingguan bersama Guru UKS & Orang Tua.',
                },
                {
                  tone: 'border-rose-200 bg-rose-50/80 text-rose-900',
                  dot: 'bg-rose-500',
                  title: 'Merah — Perlu Rujukan Puskesmas',
                  rule: 'Hb < 11 g/dL (Anemia Sedang/Berat) • Tensi ≥ 140 • Karies Berat',
                  action: 'Tampil otomatis di daftar prioritas rujukan Nakes & Guru UKS.',
                },
              ].map((t) => (
                <div key={t.title} className={`rounded-2xl border p-4 ${t.tone}`}>
                  <div className="flex items-center gap-2.5">
                    <span className={`h-3 w-3 rounded-full ${t.dot}`} />
                    <p className="text-sm font-extrabold">{t.title}</p>
                  </div>
                  <p className="mt-1 font-mono text-[11px] opacity-80">{t.rule}</p>
                  <p className="mt-1.5 text-xs font-medium">{t.action}</p>
                </div>
              ))}
            </div>

            <div className="order-1 lg:order-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                <AlertTriangle className="h-3.5 w-3.5" />
                Aturan Klinis Dinamis (Rule Engine)
              </span>
              <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Evaluasi Anemia, Triase &amp; Rujukan Otomatis Tanpa Ribet
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Bidan dan Perawat memiliki kendali penuh atas aturan evaluasi melalui menu{' '}
                <strong>Master Aturan</strong>. Setiap kali hasil skrining diinput, sistem langsung
                menilai risiko Anemia, status Triase, dan rekomendasi rujukan sesuai pedoman terbaru
                Puskesmas.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                {[
                  'Aturan bisa dibedakan berdasarkan jenjang sekolah maupun jenis kelamin (khusus Rematri).',
                  'Daftar siswa perlu rujukan langsung tersampaikan ke Dashboard Guru UKS dan Rapor Orang Tua.',
                  'Item formulir skrining juga dinamis mengikuti jenjang TK/PAUD, SD, SMP, atau SMA/SMK.',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* ===== SECTION DETAIL 3: TTD REMATRI & OBAT CACING TK/PAUD ===== */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* TTD Rematri */}
            <div className="rounded-3xl border border-rose-200/70 bg-gradient-to-br from-[#fff9fa] to-rose-50/40 p-7 shadow-sm">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
                <Pill className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900">
                Pemantauan Tablet Tambah Darah (TTD) Rematri
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Dirancang khusus untuk siswi <strong>SMP/MTs dan SMA/SMK/MA</strong> agar konsumsi
                TTD mingguan terpantau nyata baik di sekolah maupun di rumah.
              </p>
              <div className="mt-5 space-y-3 text-sm text-slate-700">
                <div className="flex items-start gap-3 rounded-2xl bg-white/90 p-3.5 shadow-xs">
                  <Camera className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>
                    <strong>Validasi Min. 3 Foto Terkompresi:</strong> Laporan mingguan sekolah baru
                    berstatus terkirim setelah mengunggah minimal 3 foto kegiatan minum TTD bersama.
                  </span>
                </div>
                <div className="flex items-start gap-3 rounded-2xl bg-white/90 p-3.5 shadow-xs">
                  <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>
                    <strong>Check-in Mandiri Orang Tua:</strong> Saat hari libur sekolah, orang tua
                    tetap bisa mencatat konsumsi TTD langsung dari Portal Rapor.
                  </span>
                </div>
              </div>
            </div>

            {/* Obat Cacing TK/PAUD */}
            <div className="rounded-3xl border border-amber-200/70 bg-gradient-to-br from-[#fffdf7] to-amber-50/50 p-7 shadow-sm">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                <Calendar className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900">
                Jadwal &amp; Checklist Obat Cacing TK/PAUD
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Mendukung program pemberian obat cacing massal <strong>2 kali setahun</strong> bagi
                peserta didik jenjang <strong>TK / PAUD</strong> tanpa risiko terlewat.
              </p>
              <div className="mt-5 space-y-3 text-sm text-slate-700">
                <div className="flex items-start gap-3 rounded-2xl bg-white/90 p-3.5 shadow-xs">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    <strong>Pengingat Otomatis Februari &amp; Agustus:</strong> Sistem menyiapkan
                    jadwal tahunan otomatis beserta banner pengingat di dashboard Guru UKS.
                  </span>
                </div>
                <div className="flex items-start gap-3 rounded-2xl bg-white/90 p-3.5 shadow-xs">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    <strong>Status Per Anak:</strong> Catat status <em>Sudah</em>, <em>Belum</em>,
                    atau <em>Tunda</em> per siswa dan langsung tampil di Rapor Kesehatan anak.
                  </span>
                </div>
              </div>
            </div>
          </div>
          </div>
        </section>

        {/* ===== SECTION 04: TAB INTERAKTIF CAKUPAN PER JENJANG ===== */}
        <section
          id="jenjang"
          className="w-full scroll-mt-24 border-t border-teal-300/60 bg-[#eef6f3]/90 py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1400px] px-4 sm:px-8 lg:px-12">
            <SectionDivider number="04" label="Cakupan Skrining per Jenjang" />
            <div className="mb-8 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-900/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-teal-900">
                <GraduationCap className="h-3.5 w-3.5" />
                Disesuaikan Setiap Tahap Usia
              </span>
              <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Fokus Skrining &amp; Program per Jenjang Sekolah
              </h2>
            </div>

          <div className="rounded-3xl border border-teal-200/70 bg-[#f8fbfa] p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap justify-center gap-2">
              {LEVEL_TABS.map((t) => {
                const active = t.key === activeLevel;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setActiveLevel(t.key)}
                    className={`rounded-full px-5 py-2.5 text-xs font-bold transition cursor-pointer sm:text-sm ${
                      active
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-md shadow-emerald-600/25'
                        : 'border border-teal-200 bg-white text-slate-700 hover:bg-emerald-50 hover:text-emerald-900'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-7 grid grid-cols-1 items-center gap-6 rounded-2xl border border-teal-100 bg-teal-50/40 p-6 md:grid-cols-12">
              <div className="md:col-span-5">
                <span className="inline-block rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-800">
                  {currentTab.age}
                </span>
                <h3 className="mt-3 text-xl font-extrabold text-slate-900">{currentTab.label}</h3>
                <p className="mt-1 text-sm font-semibold text-teal-800">{currentTab.focus}</p>
                <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-emerald-700 shadow-xs">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  {currentTab.badge}
                </div>
              </div>
              <div className="md:col-span-7">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Poin Pemeriksaan &amp; Layanan Utama
                </p>
                <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {currentTab.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 rounded-xl bg-white p-3 text-xs font-semibold text-slate-700 shadow-xs"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          </div>
        </section>

        {/* ===== SECTION 05: ALUR EKOSISTEM 3 PERAN ===== */}
        <section className="w-full border-t border-teal-300/60 bg-[#dceae5] py-16 lg:py-20">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-8 lg:px-12">
            <SectionDivider number="05" label="Ekosistem Terhubung 3 Peran" />
            <div className="mb-8 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-900/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-teal-900">
                <Users className="h-3.5 w-3.5" />
                Satu Ekosistem Terhubung
              </span>
              <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Sinergi Puskesmas, Sekolah &amp; Orang Tua
              </h2>
            </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                step: '01',
                role: 'Tenaga Kesehatan (Puskesmas)',
                desc: 'Mengelola data sekolah & siswa, melakukan skrining kesehatan, mengatur Master Aturan Anemia/Triase/Rujukan, dan memantau grafik gizi wilayah.',
              },
              {
                step: '02',
                role: 'Guru UKS (Sekolah)',
                desc: 'Menerima feedback hasil skrining & daftar rujukan siswa, mencatat checklist TTD mingguan (+ min. 3 foto) serta Obat Cacing TK/PAUD, dan ekspor Excel.',
              },
              {
                step: '03',
                role: 'Orang Tua Siswa (Portal Ortu)',
                desc: 'Akses langsung Rapor Kesehatan anak pakai NIK + Nama + Tanggal Lahir, melihat grafik Z-Score, cetak PDF resmi, dan check-in TTD mandiri di rumah.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="relative rounded-3xl border border-teal-200/70 bg-[#f8fbfa] p-6 shadow-sm"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-500 text-sm font-extrabold text-white shadow-sm">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-extrabold text-slate-900">{item.role}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
          </div>
        </section>

        {/* ===== SECTION 06: FAQ & CTA ===== */}
        <section
          id="faq"
          className="w-full scroll-mt-24 border-t border-teal-300/60 bg-[#eaf3f0]/90 py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1400px] px-4 sm:px-8 lg:px-12">
            <SectionDivider number="06" label="Tanya Jawab & Akses Cepat" />
            <div className="mb-8 text-center">
              <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Pertanyaan yang Sering Diajukan
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Informasi singkat seputar penggunaan Portal Orang Tua dan layanan UKS PANTAS.
              </p>
            </div>

            <div className="mx-auto max-w-4xl space-y-3">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.q}
                    className="overflow-hidden rounded-2xl border border-teal-200/70 bg-[#f8fbfa] shadow-xs"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-slate-900 transition hover:bg-teal-50/60 cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-teal-700 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-teal-100 px-5 py-3.5 text-sm leading-relaxed text-slate-600">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* CTA Banner */}
            <div className="mt-16 rounded-3xl bg-gradient-to-r from-emerald-800 via-teal-700 to-emerald-600 p-8 text-center text-white shadow-xl sm:p-12">
              <h2 className="text-2xl font-extrabold sm:text-3xl">
                Siap Memantau Kesehatan Anak Sekolah Lebih Mudah?
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm text-emerald-50 sm:text-base">
                Orang tua dapat langsung mengecek rapor kesehatan ananda, atau petugas Puskesmas
                &amp; Guru UKS dapat masuk ke dashboard kerja.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link
                  href="/cek-rapor"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-extrabold text-teal-900 shadow-md transition hover:bg-emerald-50"
                >
                  <FileText className="h-4 w-4" />
                  Buka Portal Orang Tua
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-extrabold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  Masuk Dashboard Petugas
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ===== FOOTER RESMI ===== */}
      <footer className="border-t border-teal-300/60 bg-[#f4faf8] py-8">
        <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:px-8 lg:px-12 sm:text-left">
          <div className="flex items-center gap-3">
            <img src="/logo-icon.png" alt="Logo PANTAS" className="h-10 w-10 object-contain" />
            <div>
              <p className="text-sm font-extrabold text-teal-950">
                PANTAS — Pantau Anak Tumbuh Aktif Sehat
              </p>
              <p className="text-xs text-slate-600">{profile.puskesmasName}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-full border border-teal-200/70 bg-white px-4 py-2 shadow-xs">
            <img
              src="/logo-synergy.png"
              alt="Logo Synergy Dynamics"
              className="h-7 w-7 object-contain"
            />
            <div className="text-left">
              <p className="text-[11px] font-extrabold text-teal-950">
                pantas@2026 • Synergy Dynamics
              </p>
              <p className="text-[10px] font-medium text-slate-500">
                Miftahus Surur — Divisi: Integrated Solutions
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

function SectionDivider({ number, label }: { number: string; label: string }) {
  return (
    <div className="mb-8 flex items-center gap-4">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-teal-400/50 to-teal-500/70" />
      <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/70 bg-white/90 px-4 py-1.5 shadow-xs">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-teal-500 text-[11px] font-extrabold text-white">
          {number}
        </span>
        <span className="text-xs font-extrabold uppercase tracking-wider text-teal-900">
          {label}
        </span>
      </div>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-teal-400/50 to-teal-500/70" />
    </div>
  );
}
