import 'dotenv/config';
import { PrismaClient, SchoolLevel } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Memulai seeding database PANTAS...');

  const passwordHash = await bcrypt.hash('pantas123', 10);
  const adminPasswordHash = await bcrypt.hash('admin123', 10);

  // 0. Akun Administrator (Kontrol Utama & RBAC)
  await prisma.user.upsert({
    where: { email: 'admin@pantas.id' },
    update: { name: 'Miftahus Surur' },
    create: {
      name: 'Miftahus Surur',
      email: 'admin@pantas.id',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  // 0b. Default RBAC Permissions
  const defaultPermissions = [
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

  for (const perm of defaultPermissions) {
    await prisma.rolePermission.upsert({
      where: { role_moduleKey: { role: perm.role, moduleKey: perm.moduleKey } },
      update: {},
      create: perm,
    });
  }

  // 0c. Default Profil Puskesmas & Sambutan Beranda
  await prisma.puskesmasProfile.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      puskesmasName: 'UPTD Puskesmas Sukamaju',
      tagline: 'Melayani Sepenuh Hati untuk Generasi Sehat & Cerdas',
      address: 'Jl. Kesehatan Raya No. 1, Kec. Sukamaju',
      phone: '(021) 555-0199',
      leaderName: 'dr. Ratna Dewi Kusuma, M.K.M',
      leaderTitle: 'Kepala UPTD Puskesmas Sukamaju',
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
    },
  });

  // 1. Akun Nakes (Bidan / Perawat Puskesmas)
  const nakes = await prisma.user.upsert({
    where: { email: 'nakes@pantas.id' },
    update: {},
    create: {
      name: 'Bd. Sari Rahmawati, S.Tr.Keb',
      email: 'nakes@pantas.id',
      passwordHash,
      role: 'NAKES',
    },
  });

  // 2. Sekolah per Jenjang + Akun Guru UKS
  const schoolsData = [
    {
      npsn: '20100001',
      name: 'TK Pertiwi Ceria',
      level: SchoolLevel.TK_PAUD,
      address: 'Jl. Melati No. 12',
      village: 'Desa Sukamaju',
      ttdDay: null,
      guruEmail: 'guru.tk@pantas.id',
      guruName: 'Ibu Rina Kusuma',
    },
    {
      npsn: '20100002',
      name: 'SDN 01 Sukamaju',
      level: SchoolLevel.SD,
      address: 'Jl. Merdeka No. 45',
      village: 'Desa Sukamaju',
      ttdDay: null,
      guruEmail: 'guru.sd@pantas.id',
      guruName: 'Bpk. Hendra Wijaya',
    },
    {
      npsn: '20100003',
      name: 'SMPN 1 Harapan Bangsa',
      level: SchoolLevel.SMP,
      address: 'Jl. Pendidikan No. 88',
      village: 'Desa Harapan',
      ttdDay: 'JUMAT',
      guruEmail: 'guru.smp@pantas.id',
      guruName: 'Ibu Dewi Lestari',
    },
    {
      npsn: '20100004',
      name: 'SMAN 1 Nusantara',
      level: SchoolLevel.SMA_SMK,
      address: 'Jl. Ahmad Yani No. 100',
      village: 'Desa Nusantara',
      ttdDay: 'JUMAT',
      guruEmail: 'guru.sma@pantas.id',
      guruName: 'Ibu Fitri Handayani',
    },
  ];

  const schools: Record<string, { id: string; level: SchoolLevel }> = {};

  for (const s of schoolsData) {
    const school = await prisma.school.upsert({
      where: { npsn: s.npsn },
      update: { name: s.name, level: s.level, address: s.address, village: s.village, ttdDay: s.ttdDay },
      create: {
        npsn: s.npsn,
        name: s.name,
        level: s.level,
        address: s.address,
        village: s.village,
        ttdDay: s.ttdDay,
      },
    });
    schools[s.level] = { id: school.id, level: school.level };

    await prisma.user.upsert({
      where: { email: s.guruEmail },
      update: {},
      create: {
        name: s.guruName,
        email: s.guruEmail,
        passwordHash,
        role: 'GURU_UKS',
        schoolId: school.id,
      },
    });
  }

  // 3. Master Form Pemeriksaan Dinamis per Jenjang
  const formItems = [
    // TK / PAUD
    { level: SchoolLevel.TK_PAUD, fieldName: 'Lingkar Kepala', fieldKey: 'lingkar_kepala', inputType: 'NUMBER' as const, unit: 'cm', isRequired: true, orderIndex: 1 },
    { level: SchoolLevel.TK_PAUD, fieldName: 'Kesehatan Gigi & Mulut', fieldKey: 'gigi', inputType: 'SELECT' as const, optionsJson: ['Normal', 'Karies Ringan', 'Karies Berat'], isRequired: true, orderIndex: 2 },
    { level: SchoolLevel.TK_PAUD, fieldName: 'Kesehatan Mata', fieldKey: 'mata', inputType: 'SELECT' as const, optionsJson: ['Normal', 'Konjungtivitis', 'Perlu Periksa Lanjut'], isRequired: true, orderIndex: 3 },
    { level: SchoolLevel.TK_PAUD, fieldName: 'Kesehatan Telinga', fieldKey: 'telinga', inputType: 'SELECT' as const, optionsJson: ['Normal', 'Serumen', 'Infeksi'], isRequired: false, orderIndex: 4 },
    { level: SchoolLevel.TK_PAUD, fieldName: 'Keluhan / Catatan', fieldKey: 'keluhan', inputType: 'TEXTAREA' as const, isRequired: false, orderIndex: 5 },

    // SD
    { level: SchoolLevel.SD, fieldName: 'Kesehatan Gigi & Mulut', fieldKey: 'gigi', inputType: 'SELECT' as const, optionsJson: ['Normal', 'Karies Ringan', 'Karies Berat'], isRequired: true, orderIndex: 1 },
    { level: SchoolLevel.SD, fieldName: 'Ketajaman Penglihatan (Mata)', fieldKey: 'mata', inputType: 'SELECT' as const, optionsJson: ['Normal', 'Gangguan Visus Ringan', 'Gangguan Visus Berat'], isRequired: true, orderIndex: 2 },
    { level: SchoolLevel.SD, fieldName: 'Kesehatan Telinga', fieldKey: 'telinga', inputType: 'SELECT' as const, optionsJson: ['Normal', 'Serumen', 'Infeksi'], isRequired: true, orderIndex: 3 },
    { level: SchoolLevel.SD, fieldName: 'Kebersihan Kuku & Rambut', fieldKey: 'kebersihan_diri', inputType: 'SELECT' as const, optionsJson: ['Bersih', 'Kurang Bersih'], isRequired: false, orderIndex: 4 },
    { level: SchoolLevel.SD, fieldName: 'Keluhan / Catatan', fieldKey: 'keluhan', inputType: 'TEXTAREA' as const, isRequired: false, orderIndex: 5 },

    // SMP
    { level: SchoolLevel.SMP, fieldName: 'Kadar Hemoglobin (Hb)', fieldKey: 'hb', inputType: 'NUMBER' as const, unit: 'g/dL', isRequired: false, orderIndex: 1 },
    { level: SchoolLevel.SMP, fieldName: 'Tekanan Darah', fieldKey: 'tensi', inputType: 'TEXT' as const, unit: 'mmHg', isRequired: true, orderIndex: 2 },
    { level: SchoolLevel.SMP, fieldName: 'Kesehatan Gigi & Mulut', fieldKey: 'gigi', inputType: 'SELECT' as const, optionsJson: ['Normal', 'Karies Ringan', 'Karies Berat'], isRequired: true, orderIndex: 3 },
    { level: SchoolLevel.SMP, fieldName: 'Ketajaman Penglihatan (Mata)', fieldKey: 'mata', inputType: 'SELECT' as const, optionsJson: ['Normal', 'Gangguan Visus Ringan', 'Gangguan Visus Berat'], isRequired: true, orderIndex: 4 },
    { level: SchoolLevel.SMP, fieldName: 'Keluhan / Catatan', fieldKey: 'keluhan', inputType: 'TEXTAREA' as const, isRequired: false, orderIndex: 5 },

    // SMA / SMK
    { level: SchoolLevel.SMA_SMK, fieldName: 'Kadar Hemoglobin (Hb)', fieldKey: 'hb', inputType: 'NUMBER' as const, unit: 'g/dL', isRequired: false, orderIndex: 1 },
    { level: SchoolLevel.SMA_SMK, fieldName: 'Tekanan Darah', fieldKey: 'tensi', inputType: 'TEXT' as const, unit: 'mmHg', isRequired: true, orderIndex: 2 },
    { level: SchoolLevel.SMA_SMK, fieldName: 'Kesehatan Gigi & Mulut', fieldKey: 'gigi', inputType: 'SELECT' as const, optionsJson: ['Normal', 'Karies Ringan', 'Karies Berat'], isRequired: true, orderIndex: 3 },
    { level: SchoolLevel.SMA_SMK, fieldName: 'Ketajaman Penglihatan (Mata)', fieldKey: 'mata', inputType: 'SELECT' as const, optionsJson: ['Normal', 'Gangguan Visus Ringan', 'Gangguan Visus Berat'], isRequired: true, orderIndex: 4 },
    { level: SchoolLevel.SMA_SMK, fieldName: 'Skrining Kesehatan Jiwa (SDQ)', fieldKey: 'kesehatan_jiwa', inputType: 'SELECT' as const, optionsJson: ['Normal', 'Borderline', 'Perlu Konseling'], isRequired: false, orderIndex: 5 },
    { level: SchoolLevel.SMA_SMK, fieldName: 'Keluhan / Catatan', fieldKey: 'keluhan', inputType: 'TEXTAREA' as const, isRequired: false, orderIndex: 6 },
  ];

  for (const item of formItems) {
    await prisma.screeningFormItem.upsert({
      where: { level_fieldKey: { level: item.level, fieldKey: item.fieldKey } },
      update: {
        fieldName: item.fieldName,
        inputType: item.inputType,
        unit: item.unit ?? null,
        optionsJson: item.optionsJson ?? undefined,
        isRequired: item.isRequired,
        orderIndex: item.orderIndex,
      },
      create: {
        level: item.level,
        fieldName: item.fieldName,
        fieldKey: item.fieldKey,
        inputType: item.inputType,
        unit: item.unit ?? null,
        optionsJson: item.optionsJson ?? undefined,
        isRequired: item.isRequired,
        orderIndex: item.orderIndex,
      },
    });
  }

  // 4. Master Aturan Dinamis (Anemia, Triase, Rujukan)
  const existingRulesCount = await prisma.masterRule.count();
  if (existingRulesCount === 0) {
    await prisma.masterRule.createMany({
      data: [
        // ANEMIA
        {
          category: 'ANEMIA',
          name: 'Anemia Berat Rematri',
          fieldKey: 'hb',
          genderTarget: 'P',
          operator: 'LT',
          minValue: 8,
          statusLabel: 'Anemia Berat',
          colorBadge: 'red',
          recommendation: 'Segera rujuk ke Puskesmas/RS untuk penanganan anemia berat.',
          priority: 100,
        },
        {
          category: 'ANEMIA',
          name: 'Anemia Sedang Rematri',
          fieldKey: 'hb',
          genderTarget: 'P',
          operator: 'BETWEEN',
          minValue: 8,
          maxValue: 10.9,
          statusLabel: 'Anemia Sedang',
          colorBadge: 'red',
          recommendation: 'Rujuk ke Puskesmas, berikan edukasi gizi tinggi zat besi & pantau TTD rutin.',
          priority: 90,
        },
        {
          category: 'ANEMIA',
          name: 'Anemia Ringan Rematri',
          fieldKey: 'hb',
          genderTarget: 'P',
          operator: 'BETWEEN',
          minValue: 11,
          maxValue: 11.9,
          statusLabel: 'Anemia Ringan',
          colorBadge: 'amber',
          recommendation: 'Pastikan konsumsi TTD rutin 1x seminggu dan tingkatkan asupan protein hewani.',
          priority: 80,
        },
        {
          category: 'ANEMIA',
          name: 'Hemoglobin Normal',
          fieldKey: 'hb',
          operator: 'GTE',
          minValue: 12,
          statusLabel: 'Normal',
          colorBadge: 'green',
          recommendation: 'Pertahankan pola makan bergizi seimbang dan konsumsi TTD teratur.',
          priority: 50,
        },
        // RUJUKAN
        {
          category: 'RUJUKAN',
          name: 'Rujukan Anemia Berat/Sedang',
          fieldKey: 'hb',
          operator: 'LT',
          minValue: 11,
          statusLabel: 'Rujukan Anemia',
          colorBadge: 'red',
          recommendation: 'Perlu pemeriksaan lanjutan & terapi zat besi di Puskesmas.',
          priority: 100,
        },
        {
          category: 'RUJUKAN',
          name: 'Rujukan Hipertensi Remaja',
          fieldKey: 'systolic',
          operator: 'GTE',
          minValue: 140,
          statusLabel: 'Rujukan Tekanan Darah Tinggi',
          colorBadge: 'red',
          recommendation: 'Tekanan darah sistolik >= 140 mmHg, rujuk untuk evaluasi dokter.',
          priority: 95,
        },
        {
          category: 'RUJUKAN',
          name: 'Rujukan Sangat Pendek (Severely Stunted)',
          fieldKey: 'zScoreTbU',
          operator: 'LT',
          minValue: -3,
          statusLabel: 'Rujukan Stunting Berat',
          colorBadge: 'red',
          recommendation: 'Konsultasi gizi dan tumbuh kembang ke Puskesmas.',
          priority: 90,
        },
        {
          category: 'RUJUKAN',
          name: 'Rujukan Gizi Buruk',
          fieldKey: 'zScoreImtU',
          operator: 'LT',
          minValue: -3,
          statusLabel: 'Rujukan Gizi Buruk',
          colorBadge: 'red',
          recommendation: 'Segera tindak lanjut program perbaikan gizi di Puskesmas.',
          priority: 90,
        },
        {
          category: 'RUJUKAN',
          name: 'Rujukan Karies Gigi Berat',
          fieldKey: 'gigi',
          operator: 'EQ',
          textValue: 'Karies Berat',
          statusLabel: 'Rujukan Poli Gigi',
          colorBadge: 'amber',
          recommendation: 'Rujuk ke Poli Gigi Puskesmas untuk perawatan gigi berlubang.',
          priority: 70,
        },
        // TRIASE
        {
          category: 'TRIASE',
          name: 'Triase Merah - Hb Sangat Rendah',
          fieldKey: 'hb',
          operator: 'LT',
          minValue: 11,
          statusLabel: 'Merah (Perlu Rujukan)',
          colorBadge: 'red',
          recommendation: 'Tindak lanjut segera ke fasilitas kesehatan.',
          priority: 100,
        },
        {
          category: 'TRIASE',
          name: 'Triase Kuning - Anemia Ringan',
          fieldKey: 'hb',
          operator: 'BETWEEN',
          minValue: 11,
          maxValue: 11.9,
          statusLabel: 'Kuning (Perlu Pemantauan)',
          colorBadge: 'amber',
          recommendation: 'Pantau konsumsi TTD mingguan bersama Guru UKS & Orang Tua.',
          priority: 80,
        },
      ],
    });
  }

  // 5. Data Sample Siswa
  const studentsSeed = [
    {
      nik: '3201010101210001',
      name: 'Aisyah Putri Ramadhani',
      birthDate: new Date('2021-03-14'),
      gender: 'P' as const,
      className: 'TK B',
      schoolId: schools.TK_PAUD.id,
    },
    {
      nik: '3201010101210002',
      name: 'Muhammad Rafa Pratama',
      birthDate: new Date('2021-07-20'),
      gender: 'L' as const,
      className: 'TK B',
      schoolId: schools.TK_PAUD.id,
    },
    {
      nik: '3201010101170003',
      name: 'Bima Sakti Nugroho',
      birthDate: new Date('2017-05-10'),
      gender: 'L' as const,
      className: '3A',
      schoolId: schools.SD.id,
    },
    {
      nik: '3201010101120004',
      name: 'Nadia Azzahra Putri',
      birthDate: new Date('2012-08-17'),
      gender: 'P' as const,
      className: '8A',
      schoolId: schools.SMP.id,
    },
    {
      nik: '3201010101120005',
      name: 'Siti Aulia Rahma',
      birthDate: new Date('2012-11-05'),
      gender: 'P' as const,
      className: '8A',
      schoolId: schools.SMP.id,
    },
    {
      nik: '3201010101090006',
      name: 'Zahra Amelia Kartika',
      birthDate: new Date('2009-02-22'),
      gender: 'P' as const,
      className: '11 IPA 1',
      schoolId: schools.SMA_SMK.id,
    },
  ];

  const createdStudents: Record<string, string> = {};
  for (const st of studentsSeed) {
    const rec = await prisma.student.upsert({
      where: { nik: st.nik },
      update: {},
      create: st,
    });
    createdStudents[st.nik] = rec.id;
  }

  // 6. Sample Pemeriksaan Awal
  const existingScreenings = await prisma.screening.count();
  if (existingScreenings === 0) {
    await prisma.screening.createMany({
      data: [
        {
          studentId: createdStudents['3201010101120004'],
          examinedById: nakes.id,
          examinedAt: new Date('2026-06-10'),
          ageMonths: 165,
          heightCm: 155,
          weightKg: 45,
          zScoreTbU: -0.52,
          zScoreBbU: null,
          zScoreImtU: -0.25,
          nutritionStatus: 'Gizi Baik (Normal)',
          triageStatus: 'Kuning (Perlu Pemantauan)',
          anemiaStatus: 'Anemia Ringan',
          needsReferral: false,
          dynamicValues: { hb: 11.4, tensi: '110/70', gigi: 'Normal', mata: 'Normal', keluhan: 'Kadang pusing' },
        },
        {
          studentId: createdStudents['3201010101120004'],
          examinedById: nakes.id,
          examinedAt: new Date('2026-11-15'),
          ageMonths: 171,
          heightCm: 157,
          weightKg: 47,
          zScoreTbU: -0.38,
          zScoreBbU: null,
          zScoreImtU: -0.15,
          nutritionStatus: 'Gizi Baik (Normal)',
          triageStatus: 'Hijau (Sehat)',
          anemiaStatus: 'Normal',
          needsReferral: false,
          dynamicValues: { hb: 12.6, tensi: '115/75', gigi: 'Normal', mata: 'Normal', keluhan: '-' },
        },
        {
          studentId: createdStudents['3201010101120005'],
          examinedById: nakes.id,
          examinedAt: new Date('2026-11-15'),
          ageMonths: 168,
          heightCm: 152,
          weightKg: 41,
          zScoreTbU: -1.18,
          zScoreBbU: null,
          zScoreImtU: -0.82,
          nutritionStatus: 'Gizi Baik (Normal)',
          triageStatus: 'Merah (Perlu Rujukan)',
          anemiaStatus: 'Anemia Sedang',
          needsReferral: true,
          referralNote: 'Rujukan Anemia: Perlu pemeriksaan lanjutan & terapi zat besi di Puskesmas.',
          dynamicValues: { hb: 10.2, tensi: '100/70', gigi: 'Karies Ringan', mata: 'Normal', keluhan: 'Mudah lelah dan pucat' },
        },
        {
          studentId: createdStudents['3201010101210001'],
          examinedById: nakes.id,
          examinedAt: new Date('2026-11-10'),
          ageMonths: 68,
          heightCm: 111,
          weightKg: 18.5,
          zScoreTbU: -0.45,
          zScoreBbU: -0.32,
          zScoreImtU: -0.12,
          nutritionStatus: 'Gizi Baik (Normal)',
          triageStatus: 'Hijau (Sehat)',
          anemiaStatus: null,
          needsReferral: false,
          dynamicValues: { lingkar_kepala: 50, gigi: 'Normal', mata: 'Normal', telinga: 'Normal', keluhan: '-' },
        },
      ],
    });
  }

  // 7. Jadwal Obat Cacing tahun berjalan
  const year = new Date().getFullYear();
  await prisma.dewormingSchedule.upsert({
    where: { year_period: { year, period: 'FEBRUARI' } },
    update: {},
    create: { year, period: 'FEBRUARI', scheduledDate: new Date(Date.UTC(year, 1, 15)) },
  });
  await prisma.dewormingSchedule.upsert({
    where: { year_period: { year, period: 'AGUSTUS' } },
    update: {},
    create: { year, period: 'AGUSTUS', scheduledDate: new Date(Date.UTC(year, 7, 15)) },
  });

  console.log('✅ Seeding database PANTAS selesai!');
  console.log('   Login Admin   : admin@pantas.id / admin123');
  console.log('   Login Nakes   : nakes@pantas.id / pantas123');
  console.log('   Login Guru TK : guru.tk@pantas.id / pantas123');
  console.log('   Login Guru SD : guru.sd@pantas.id / pantas123');
  console.log('   Login Guru SMP: guru.smp@pantas.id / pantas123');
  console.log('   Login Guru SMA: guru.sma@pantas.id / pantas123');
  console.log('   Portal Ortu   : NIK 3201010101120004 | Nadia Azzahra Putri | 2012-08-17');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
