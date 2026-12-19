import { Router, Request, Response } from 'express';
import * as XLSX from 'xlsx';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '../../config/db';
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware';
import { uploadExcelMiddleware } from '../../middlewares/upload.middleware';
import { calculateAgeMonths, calculateWhoZScores } from '../../utils/zscore.util';
import { evaluateMasterRules } from '../../utils/rule-engine.util';

const router = Router();

const screeningSchema = z.object({
  studentId: z.string().min(1, 'Siswa wajib dipilih'),
  examinedAt: z.string().optional(),
  heightCm: z.number().positive('Tinggi badan harus lebih dari 0'),
  weightKg: z.number().positive('Berat badan harus lebih dari 0'),
  dynamicValues: z.record(z.unknown()).optional().nullable(),
  referralNote: z.string().optional().nullable(),
});

router.get('/dashboard-summary', authenticate, async (req: Request, res: Response) => {
  try {
    const schoolFilter =
      req.user!.role === 'GURU_UKS' && req.user!.schoolId
        ? { schoolId: req.user!.schoolId }
        : {};

    const [
      totalSchools,
      totalStudents,
      totalScreenings,
      recentScreenings,
      referralScreenings,
      ttdActivitiesCount,
      ttdSubmittedCount,
    ] = await Promise.all([
      prisma.school.count({
        where: req.user!.role === 'GURU_UKS' && req.user!.schoolId ? { id: req.user!.schoolId } : {},
      }),
      prisma.student.count({ where: schoolFilter }),
      prisma.screening.count({
        where: { student: schoolFilter },
      }),
      prisma.screening.findMany({
        where: { student: schoolFilter },
        include: {
          student: {
            include: { school: { select: { id: true, name: true, level: true } } },
          },
        },
        orderBy: { examinedAt: 'desc' },
        take: 100,
      }),
      prisma.screening.findMany({
        where: { needsReferral: true, student: schoolFilter },
        include: {
          student: {
            include: { school: { select: { id: true, name: true, level: true } } },
          },
        },
        orderBy: { examinedAt: 'desc' },
        take: 20,
      }),
      prisma.ttdActivity.count({
        where: req.user!.role === 'GURU_UKS' && req.user!.schoolId ? { schoolId: req.user!.schoolId } : {},
      }),
      prisma.ttdActivity.count({
        where: {
          isSubmitted: true,
          ...(req.user!.role === 'GURU_UKS' && req.user!.schoolId ? { schoolId: req.user!.schoolId } : {}),
        },
      }),
    ]);

    const nutritionBreakdown: Record<string, number> = {
      Normal: 0,
      Stunting: 0,
      'Gizi Kurang/Buruk': 0,
      'Gizi Lebih/Obesitas': 0,
    };

    const triageBreakdown: Record<string, number> = {
      Hijau: 0,
      Kuning: 0,
      Merah: 0,
    };

    const anemiaBreakdown: Record<string, number> = {
      Normal: 0,
      Anemia: 0,
    };

    for (const s of recentScreenings) {
      const ns = (s.nutritionStatus || '').toLowerCase();
      if (ns.includes('pendek') || ns.includes('stunt')) {
        nutritionBreakdown['Stunting']++;
      } else if (ns.includes('kurang') || ns.includes('buruk')) {
        nutritionBreakdown['Gizi Kurang/Buruk']++;
      } else if (ns.includes('lebih') || ns.includes('obes')) {
        nutritionBreakdown['Gizi Lebih/Obesitas']++;
      } else {
        nutritionBreakdown['Normal']++;
      }

      const ts = (s.triageStatus || '').toLowerCase();
      if (ts.includes('merah') || s.needsReferral) {
        triageBreakdown['Merah']++;
      } else if (ts.includes('kuning')) {
        triageBreakdown['Kuning']++;
      } else {
        triageBreakdown['Hijau']++;
      }

      if (s.anemiaStatus) {
        if (s.anemiaStatus.toLowerCase().includes('anemia')) {
          anemiaBreakdown['Anemia']++;
        } else {
          anemiaBreakdown['Normal']++;
        }
      }
    }

    res.json({
      totals: {
        schools: totalSchools,
        students: totalStudents,
        screenings: totalScreenings,
        referrals: referralScreenings.length,
        ttdActivities: ttdActivitiesCount,
        ttdSubmitted: ttdSubmittedCount,
      },
      nutritionBreakdown: Object.entries(nutritionBreakdown).map(([name, value]) => ({ name, value })),
      triageBreakdown: Object.entries(triageBreakdown).map(([name, value]) => ({ name, value })),
      anemiaBreakdown: Object.entries(anemiaBreakdown).map(([name, value]) => ({ name, value })),
      referralList: referralScreenings,
      recentScreenings: recentScreenings.slice(0, 10),
    });
  } catch (error) {
    console.error('Dashboard summary error:', error);
    res.status(500).json({ message: 'Gagal memuat ringkasan dashboard' });
  }
});

router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const { schoolId, studentId, needsReferral, search } = req.query;
    const where: Prisma.ScreeningWhereInput = {};

    if (req.user!.role === 'GURU_UKS' && req.user!.schoolId) {
      where.student = { schoolId: req.user!.schoolId };
    } else if (schoolId && typeof schoolId === 'string') {
      where.student = { schoolId };
    }

    if (studentId && typeof studentId === 'string') {
      where.studentId = studentId;
    }

    if (needsReferral === 'true') {
      where.needsReferral = true;
    }

    if (search && typeof search === 'string') {
      where.student = {
        ...(where.student as Prisma.StudentWhereInput),
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { nik: { contains: search, mode: 'insensitive' } },
        ],
      };
    }

    const screenings = await prisma.screening.findMany({
      where,
      include: {
        student: {
          include: { school: { select: { id: true, name: true, level: true } } },
        },
        examinedBy: { select: { id: true, name: true, role: true } },
      },
      orderBy: { examinedAt: 'desc' },
    });

    res.json(screenings);
  } catch (error) {
    console.error('Get screenings error:', error);
    res.status(500).json({ message: 'Gagal memuat data pemeriksaan' });
  }
});

router.post('/', authenticate, authorizeRoles('NAKES', 'GURU_UKS'), async (req: Request, res: Response) => {
  try {
    const parsed = screeningSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0].message });
      return;
    }

    const { studentId, examinedAt, heightCm, weightKg, dynamicValues, referralNote } = parsed.data;
    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: { school: true },
    });

    if (!student) {
      res.status(404).json({ message: 'Siswa tidak ditemukan' });
      return;
    }

    const examDate = examinedAt ? new Date(examinedAt) : new Date();
    const ageMonths = calculateAgeMonths(student.birthDate, examDate);
    const zScores = calculateWhoZScores({
      gender: student.gender,
      ageMonths,
      heightCm,
      weightKg,
    });

    const rules = await prisma.masterRule.findMany({ where: { isActive: true } });
    const ruleEval = evaluateMasterRules(rules, {
      level: student.school.level,
      gender: student.gender,
      ageMonths,
      heightCm,
      weightKg,
      zScoreTbU: zScores.zScoreTbU,
      zScoreBbU: zScores.zScoreBbU,
      zScoreImtU: zScores.zScoreImtU,
      dynamicValues: dynamicValues || {},
    });

    const combinedReferralNote = [ruleEval.referralNote, referralNote?.trim()]
      .filter(Boolean)
      .join(' | ');

    const created = await prisma.screening.create({
      data: {
        studentId,
        examinedById: req.user!.userId,
        examinedAt: examDate,
        ageMonths,
        heightCm,
        weightKg,
        zScoreTbU: zScores.zScoreTbU,
        zScoreBbU: zScores.zScoreBbU,
        zScoreImtU: zScores.zScoreImtU,
        nutritionStatus: zScores.nutritionStatus,
        triageStatus: ruleEval.triageStatus,
        anemiaStatus: ruleEval.anemiaStatus,
        needsReferral: ruleEval.needsReferral,
        referralNote: combinedReferralNote || null,
        dynamicValues: (dynamicValues ?? Prisma.JsonNull) as Prisma.InputJsonValue,
      },
      include: {
        student: { include: { school: { select: { id: true, name: true, level: true } } } },
        examinedBy: { select: { id: true, name: true } },
      },
    });

    res.status(201).json({
      ...created,
      matchedRules: ruleEval.matchedRules,
    });
  } catch (error) {
    console.error('Create screening error:', error);
    res.status(500).json({ message: 'Gagal menyimpan hasil pemeriksaan' });
  }
});

router.put('/:id', authenticate, authorizeRoles('NAKES', 'GURU_UKS'), async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const parsed = screeningSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0].message });
      return;
    }

    const existing = await prisma.screening.findUnique({
      where: { id },
      include: { student: { include: { school: true } } },
    });

    if (!existing) {
      res.status(404).json({ message: 'Data pemeriksaan tidak ditemukan' });
      return;
    }

    const examDate = parsed.data.examinedAt ? new Date(parsed.data.examinedAt) : existing.examinedAt;
    const heightCm = parsed.data.heightCm ?? existing.heightCm;
    const weightKg = parsed.data.weightKg ?? existing.weightKg;
    const dynamicValues =
      parsed.data.dynamicValues !== undefined
        ? parsed.data.dynamicValues
        : (existing.dynamicValues as Record<string, unknown> | null);

    const ageMonths = calculateAgeMonths(existing.student.birthDate, examDate);
    const zScores = calculateWhoZScores({
      gender: existing.student.gender,
      ageMonths,
      heightCm,
      weightKg,
    });

    const rules = await prisma.masterRule.findMany({ where: { isActive: true } });
    const ruleEval = evaluateMasterRules(rules, {
      level: existing.student.school.level,
      gender: existing.student.gender,
      ageMonths,
      heightCm,
      weightKg,
      zScoreTbU: zScores.zScoreTbU,
      zScoreBbU: zScores.zScoreBbU,
      zScoreImtU: zScores.zScoreImtU,
      dynamicValues: dynamicValues || {},
    });

    const manualNote =
      parsed.data.referralNote !== undefined ? parsed.data.referralNote?.trim() : existing.referralNote;
    const combinedReferralNote = [ruleEval.referralNote, manualNote]
      .filter(Boolean)
      .filter((v, idx, arr) => arr.indexOf(v) === idx)
      .join(' | ');

    const updated = await prisma.screening.update({
      where: { id },
      data: {
        examinedAt: examDate,
        ageMonths,
        heightCm,
        weightKg,
        zScoreTbU: zScores.zScoreTbU,
        zScoreBbU: zScores.zScoreBbU,
        zScoreImtU: zScores.zScoreImtU,
        nutritionStatus: zScores.nutritionStatus,
        triageStatus: ruleEval.triageStatus,
        anemiaStatus: ruleEval.anemiaStatus,
        needsReferral: ruleEval.needsReferral,
        referralNote: combinedReferralNote || null,
        dynamicValues: (dynamicValues ?? Prisma.JsonNull) as Prisma.InputJsonValue,
      },
      include: {
        student: { include: { school: { select: { id: true, name: true, level: true } } } },
        examinedBy: { select: { id: true, name: true } },
      },
    });

    res.json(updated);
  } catch (error) {
    console.error('Update screening error:', error);
    res.status(500).json({ message: 'Gagal memperbarui data pemeriksaan' });
  }
});

router.delete('/:id', authenticate, authorizeRoles('NAKES'), async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.screening.delete({ where: { id } });
    res.json({ message: 'Data pemeriksaan berhasil dihapus' });
  } catch (error) {
    console.error('Delete screening error:', error);
    res.status(500).json({ message: 'Gagal menghapus data pemeriksaan' });
  }
});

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
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        workbook.Sheets[workbook.SheetNames[0]]
      );

      const rules = await prisma.masterRule.findMany({ where: { isActive: true } });
      let imported = 0;
      const errors: string[] = [];

      const reservedKeys = new Set([
        'nik',
        'NIK',
        'nama',
        'Nama',
        'heightCm',
        'tb',
        'TB',
        'tinggi_badan',
        'weightKg',
        'bb',
        'BB',
        'berat_badan',
        'examinedAt',
        'tanggal',
        'Tanggal',
      ]);

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const nik = String(row.nik || row.NIK || '').trim();
        const heightCm = Number(row.heightCm || row.tb || row.TB || row.tinggi_badan);
        const weightKg = Number(row.weightKg || row.bb || row.BB || row.berat_badan);

        if (!nik || Number.isNaN(heightCm) || Number.isNaN(weightKg) || heightCm <= 0 || weightKg <= 0) {
          errors.push(`Baris ${i + 2}: NIK, TB, atau BB tidak valid`);
          continue;
        }

        const student = await prisma.student.findUnique({
          where: { nik },
          include: { school: true },
        });

        if (!student) {
          errors.push(`Baris ${i + 2}: Siswa dengan NIK ${nik} tidak ditemukan`);
          continue;
        }

        const dynamicValues: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(row)) {
          if (!reservedKeys.has(k) && v !== undefined && v !== '') {
            dynamicValues[k.toLowerCase().trim()] = v;
          }
        }

        const examDate = row.examinedAt || row.tanggal || row.Tanggal
          ? new Date(String(row.examinedAt || row.tanggal || row.Tanggal))
          : new Date();

        const validDate = Number.isNaN(examDate.getTime()) ? new Date() : examDate;
        const ageMonths = calculateAgeMonths(student.birthDate, validDate);
        const zScores = calculateWhoZScores({
          gender: student.gender,
          ageMonths,
          heightCm,
          weightKg,
        });

        const ruleEval = evaluateMasterRules(rules, {
          level: student.school.level,
          gender: student.gender,
          ageMonths,
          heightCm,
          weightKg,
          zScoreTbU: zScores.zScoreTbU,
          zScoreBbU: zScores.zScoreBbU,
          zScoreImtU: zScores.zScoreImtU,
          dynamicValues,
        });

        await prisma.screening.create({
          data: {
            studentId: student.id,
            examinedById: req.user!.userId,
            examinedAt: validDate,
            ageMonths,
            heightCm,
            weightKg,
            zScoreTbU: zScores.zScoreTbU,
            zScoreBbU: zScores.zScoreBbU,
            zScoreImtU: zScores.zScoreImtU,
            nutritionStatus: zScores.nutritionStatus,
            triageStatus: ruleEval.triageStatus,
            anemiaStatus: ruleEval.anemiaStatus,
            needsReferral: ruleEval.needsReferral,
            referralNote: ruleEval.referralNote,
            dynamicValues: dynamicValues as Prisma.InputJsonValue,
          },
        });
        imported++;
      }

      res.json({
        message: `Berhasil mengimpor ${imported} data pemeriksaan`,
        imported,
        total: rows.length,
        errors,
      });
    } catch (error) {
      console.error('Import screenings error:', error);
      res.status(500).json({ message: 'Gagal mengimpor file Excel pemeriksaan' });
    }
  }
);

router.get('/export', authenticate, async (req: Request, res: Response) => {
  try {
    const { schoolId } = req.query;
    const where: Prisma.ScreeningWhereInput = {};
    if (req.user!.role === 'GURU_UKS' && req.user!.schoolId) {
      where.student = { schoolId: req.user!.schoolId };
    } else if (schoolId && typeof schoolId === 'string') {
      where.student = { schoolId };
    }

    const screenings = await prisma.screening.findMany({
      where,
      include: {
        student: { include: { school: true } },
        examinedBy: { select: { name: true } },
      },
      orderBy: { examinedAt: 'desc' },
    });

    const data = screenings.map((s) => ({
      Tanggal: s.examinedAt.toISOString().slice(0, 10),
      Sekolah: s.student.school.name,
      Jenjang: s.student.school.level,
      NIK: s.student.nik,
      'Nama Siswa': s.student.name,
      JK: s.student.gender,
      Kelas: s.student.className,
      'Umur (Bulan)': s.ageMonths,
      'TB (cm)': s.heightCm,
      'BB (kg)': s.weightKg,
      'Z-Score TB/U': s.zScoreTbU,
      'Z-Score BB/U': s.zScoreBbU ?? '-',
      'Z-Score IMT/U': s.zScoreImtU,
      'Status Gizi': s.nutritionStatus,
      'Status Anemia': s.anemiaStatus ?? '-',
      Triase: s.triageStatus ?? '-',
      'Perlu Rujukan': s.needsReferral ? 'YA' : 'TIDAK',
      'Catatan Rujukan': s.referralNote ?? '-',
      Pemeriksa: s.examinedBy.name,
      ...((s.dynamicValues as Record<string, unknown>) || {}),
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Hasil Pemeriksaan');
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader(
      'Content-Disposition',
      `attachment; filename="hasil-pemeriksaan-pantas-${Date.now()}.xlsx"`
    );
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.send(buffer);
  } catch (error) {
    console.error('Export screenings error:', error);
    res.status(500).json({ message: 'Gagal mengekspor data pemeriksaan' });
  }
});

export default router;
