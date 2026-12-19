import { Router, Request, Response } from 'express';
import {
  FieldInputType,
  Gender,
  Prisma,
  RuleCategory,
  RuleOperator,
  SchoolLevel,
} from '@prisma/client';
import { z } from 'zod';
import prisma from '../../config/db';
import { authenticate, authorizeRoles } from '../../middlewares/auth.middleware';

const router = Router();

const masterRuleSchema = z.object({
  category: z.nativeEnum(RuleCategory),
  name: z.string().min(2, 'Nama aturan wajib diisi'),
  fieldKey: z.string().min(1, 'Field key wajib diisi'),
  levelTarget: z.nativeEnum(SchoolLevel).nullable().optional(),
  genderTarget: z.nativeEnum(Gender).nullable().optional(),
  operator: z.nativeEnum(RuleOperator),
  minValue: z.number().nullable().optional(),
  maxValue: z.number().nullable().optional(),
  textValue: z.string().nullable().optional(),
  statusLabel: z.string().min(1, 'Label status wajib diisi'),
  colorBadge: z.string().default('amber'),
  recommendation: z.string().nullable().optional(),
  priority: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

const formItemSchema = z.object({
  level: z.nativeEnum(SchoolLevel),
  fieldName: z.string().min(2, 'Nama field wajib diisi'),
  fieldKey: z.string().min(1, 'Key field wajib diisi'),
  inputType: z.nativeEnum(FieldInputType),
  unit: z.string().nullable().optional(),
  optionsJson: z.array(z.string()).nullable().optional(),
  isRequired: z.boolean().default(false),
  orderIndex: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

// ========================
// MASTER RULES
// ========================
router.get('/rules', authenticate, async (req: Request, res: Response) => {
  try {
    const { category } = req.query;
    const where: Record<string, unknown> = {};
    if (category && Object.values(RuleCategory).includes(category as RuleCategory)) {
      where.category = category;
    }
    const rules = await prisma.masterRule.findMany({
      where,
      orderBy: [{ category: 'asc' }, { priority: 'desc' }, { createdAt: 'desc' }],
    });
    res.json(rules);
  } catch (error) {
    console.error('Get master rules error:', error);
    res.status(500).json({ message: 'Gagal memuat master aturan' });
  }
});

router.post('/rules', authenticate, authorizeRoles('NAKES'), async (req: Request, res: Response) => {
  try {
    const parsed = masterRuleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0].message });
      return;
    }
    const created = await prisma.masterRule.create({
      data: {
        ...parsed.data,
        levelTarget: parsed.data.levelTarget ?? null,
        genderTarget: parsed.data.genderTarget ?? null,
        minValue: parsed.data.minValue ?? null,
        maxValue: parsed.data.maxValue ?? null,
        textValue: parsed.data.textValue ?? null,
        recommendation: parsed.data.recommendation ?? null,
      },
    });
    res.status(201).json(created);
  } catch (error) {
    console.error('Create rule error:', error);
    res.status(500).json({ message: 'Gagal membuat aturan baru' });
  }
});

router.put('/rules/:id', authenticate, authorizeRoles('NAKES'), async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const parsed = masterRuleSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0].message });
      return;
    }
    const updated = await prisma.masterRule.update({
      where: { id },
      data: parsed.data,
    });
    res.json(updated);
  } catch (error) {
    console.error('Update rule error:', error);
    res.status(500).json({ message: 'Gagal memperbarui aturan' });
  }
});

router.delete('/rules/:id', authenticate, authorizeRoles('NAKES'), async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.masterRule.delete({ where: { id } });
    res.json({ message: 'Aturan berhasil dihapus' });
  } catch (error) {
    console.error('Delete rule error:', error);
    res.status(500).json({ message: 'Gagal menghapus aturan' });
  }
});

// ========================
// SCREENING FORM ITEMS
// ========================
router.get('/form-items', authenticate, async (req: Request, res: Response) => {
  try {
    const { level } = req.query;
    const where: Record<string, unknown> = {};
    if (level && Object.values(SchoolLevel).includes(level as SchoolLevel)) {
      where.level = level;
    }
    const items = await prisma.screeningFormItem.findMany({
      where,
      orderBy: [{ level: 'asc' }, { orderIndex: 'asc' }],
    });
    res.json(items);
  } catch (error) {
    console.error('Get form items error:', error);
    res.status(500).json({ message: 'Gagal memuat item form pemeriksaan' });
  }
});

router.post('/form-items', authenticate, authorizeRoles('NAKES'), async (req: Request, res: Response) => {
  try {
    const parsed = formItemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0].message });
      return;
    }
    const created = await prisma.screeningFormItem.create({
      data: {
        level: parsed.data.level,
        fieldName: parsed.data.fieldName,
        fieldKey: parsed.data.fieldKey.trim().toLowerCase().replace(/\s+/g, '_'),
        inputType: parsed.data.inputType,
        unit: parsed.data.unit ?? null,
        optionsJson: parsed.data.optionsJson ?? Prisma.JsonNull,
        isRequired: parsed.data.isRequired,
        orderIndex: parsed.data.orderIndex,
        isActive: parsed.data.isActive,
      },
    });
    res.status(201).json(created);
  } catch (error: unknown) {
    console.error('Create form item error:', error);
    const err = error as { code?: string };
    if (err.code === 'P2002') {
      res.status(409).json({ message: 'Key field untuk jenjang ini sudah ada' });
      return;
    }
    res.status(500).json({ message: 'Gagal membuat item form pemeriksaan' });
  }
});

router.put('/form-items/:id', authenticate, authorizeRoles('NAKES'), async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const parsed = formItemSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0].message });
      return;
    }
    const data: Prisma.ScreeningFormItemUpdateInput = {
      ...(parsed.data.level !== undefined ? { level: parsed.data.level } : {}),
      ...(parsed.data.fieldName !== undefined ? { fieldName: parsed.data.fieldName } : {}),
      ...(parsed.data.fieldKey !== undefined ? { fieldKey: parsed.data.fieldKey } : {}),
      ...(parsed.data.inputType !== undefined ? { inputType: parsed.data.inputType } : {}),
      ...(parsed.data.unit !== undefined ? { unit: parsed.data.unit } : {}),
      ...(parsed.data.optionsJson !== undefined
        ? { optionsJson: parsed.data.optionsJson ?? Prisma.JsonNull }
        : {}),
      ...(parsed.data.isRequired !== undefined ? { isRequired: parsed.data.isRequired } : {}),
      ...(parsed.data.orderIndex !== undefined ? { orderIndex: parsed.data.orderIndex } : {}),
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
    };

    const updated = await prisma.screeningFormItem.update({
      where: { id },
      data,
    });
    res.json(updated);
  } catch (error) {
    console.error('Update form item error:', error);
    res.status(500).json({ message: 'Gagal memperbarui item form' });
  }
});

router.delete('/form-items/:id', authenticate, authorizeRoles('NAKES'), async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.screeningFormItem.delete({ where: { id } });
    res.json({ message: 'Item form berhasil dihapus' });
  } catch (error) {
    console.error('Delete form item error:', error);
    res.status(500).json({ message: 'Gagal menghapus item form' });
  }
});

export default router;
