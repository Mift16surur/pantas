'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, SlidersHorizontal, ListChecks, Pencil, X, Eye } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type {
  FieldInputType,
  Gender,
  MasterRule,
  RuleCategory,
  RuleOperator,
  SchoolLevel,
  ScreeningFormItem,
} from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

const INPUT_TYPE_LABELS: Record<FieldInputType, string> = {
  NUMBER: 'Angka (contoh: 11.5)',
  TEXT: 'Teks Singkat (contoh: 110/70)',
  TEXTAREA: 'Catatan Panjang',
  SELECT: 'Pilihan Daftar (Dropdown)',
  BOOLEAN: 'Centang Ya / Tidak',
};

function toSlugKey(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, '_');
}

export default function NakesMasterPage() {
  const [tab, setTab] = useState<'rules' | 'forms'>('rules');
  const [rules, setRules] = useState<MasterRule[]>([]);
  const [formItems, setFormItems] = useState<ScreeningFormItem[]>([]);

  const [ruleForm, setRuleForm] = useState({
    category: 'ANEMIA' as RuleCategory,
    name: '',
    fieldKey: 'hb',
    levelTarget: '' as '' | SchoolLevel,
    genderTarget: '' as '' | Gender,
    operator: 'LT' as RuleOperator,
    minValue: '',
    maxValue: '',
    textValue: '',
    statusLabel: '',
    colorBadge: 'amber',
    recommendation: '',
    priority: '50',
  });

  const [itemForm, setItemForm] = useState({
    level: 'SMP' as SchoolLevel,
    fieldName: '',
    fieldKey: '',
    inputType: 'TEXT' as FieldInputType,
    unit: '',
    optionsText: '',
    isRequired: false,
    orderIndex: '10',
  });

  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [editRuleForm, setEditRuleForm] = useState({
    category: 'ANEMIA' as RuleCategory,
    name: '',
    fieldKey: '',
    levelTarget: '' as '' | SchoolLevel,
    genderTarget: '' as '' | Gender,
    operator: 'LT' as RuleOperator,
    minValue: '',
    maxValue: '',
    textValue: '',
    statusLabel: '',
    colorBadge: 'amber',
    recommendation: '',
    priority: '50',
  });
  const [savingRuleEdit, setSavingRuleEdit] = useState(false);

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemForm, setEditItemForm] = useState({
    level: 'SMP' as SchoolLevel,
    fieldName: '',
    fieldKey: '',
    inputType: 'TEXT' as FieldInputType,
    unit: '',
    optionsText: '',
    isRequired: false,
    orderIndex: '0',
  });
  const [savingItemEdit, setSavingItemEdit] = useState(false);

  const [viewingRule, setViewingRule] = useState<MasterRule | null>(null);
  const [viewingItem, setViewingItem] = useState<ScreeningFormItem | null>(null);

  const loadData = async () => {
    const [r, f] = await Promise.all([
      apiFetch<MasterRule[]>('/masters/rules'),
      apiFetch<ScreeningFormItem[]>('/masters/form-items'),
    ]);
    setRules(r);
    setFormItems(f);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/masters/rules', {
        method: 'POST',
        body: JSON.stringify({
          category: ruleForm.category,
          name: ruleForm.name,
          fieldKey: ruleForm.fieldKey,
          levelTarget: ruleForm.levelTarget || null,
          genderTarget: ruleForm.genderTarget || null,
          operator: ruleForm.operator,
          minValue: ruleForm.minValue !== '' ? Number(ruleForm.minValue) : null,
          maxValue: ruleForm.maxValue !== '' ? Number(ruleForm.maxValue) : null,
          textValue: ruleForm.textValue || null,
          statusLabel: ruleForm.statusLabel,
          colorBadge: ruleForm.colorBadge,
          recommendation: ruleForm.recommendation || null,
          priority: Number(ruleForm.priority) || 0,
        }),
      });
      setRuleForm((p) => ({ ...p, name: '', statusLabel: '', recommendation: '' }));
      await loadData();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleOpenEditRule = (r: MasterRule) => {
    setEditingRuleId(r.id);
    setEditRuleForm({
      category: r.category,
      name: r.name,
      fieldKey: r.fieldKey,
      levelTarget: r.levelTarget || '',
      genderTarget: r.genderTarget || '',
      operator: r.operator,
      minValue: r.minValue !== null && r.minValue !== undefined ? String(r.minValue) : '',
      maxValue: r.maxValue !== null && r.maxValue !== undefined ? String(r.maxValue) : '',
      textValue: r.textValue || '',
      statusLabel: r.statusLabel,
      colorBadge: r.colorBadge || 'amber',
      recommendation: r.recommendation || '',
      priority: String(r.priority ?? 0),
    });
  };

  const handleUpdateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRuleId) return;
    setSavingRuleEdit(true);
    try {
      await apiFetch(`/masters/rules/${editingRuleId}`, {
        method: 'PUT',
        body: JSON.stringify({
          category: editRuleForm.category,
          name: editRuleForm.name,
          fieldKey: editRuleForm.fieldKey,
          levelTarget: editRuleForm.levelTarget || null,
          genderTarget: editRuleForm.genderTarget || null,
          operator: editRuleForm.operator,
          minValue: editRuleForm.minValue !== '' ? Number(editRuleForm.minValue) : null,
          maxValue: editRuleForm.maxValue !== '' ? Number(editRuleForm.maxValue) : null,
          textValue: editRuleForm.textValue || null,
          statusLabel: editRuleForm.statusLabel,
          colorBadge: editRuleForm.colorBadge,
          recommendation: editRuleForm.recommendation || null,
          priority: Number(editRuleForm.priority) || 0,
        }),
      });
      setEditingRuleId(null);
      await loadData();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setSavingRuleEdit(false);
    }
  };

  const handleOpenEditItem = (it: ScreeningFormItem) => {
    setEditingItemId(it.id);
    setEditItemForm({
      level: it.level,
      fieldName: it.fieldName,
      fieldKey: it.fieldKey,
      inputType: it.inputType,
      unit: it.unit || '',
      optionsText: Array.isArray(it.optionsJson) ? it.optionsJson.join(', ') : '',
      isRequired: it.isRequired,
      orderIndex: String(it.orderIndex ?? 0),
    });
  };

  const handleUpdateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItemId) return;
    setSavingItemEdit(true);
    try {
      const optionsJson =
        editItemForm.inputType === 'SELECT' && editItemForm.optionsText.trim()
          ? editItemForm.optionsText.split(',').map((s) => s.trim()).filter(Boolean)
          : null;

      await apiFetch(`/masters/form-items/${editingItemId}`, {
        method: 'PUT',
        body: JSON.stringify({
          level: editItemForm.level,
          fieldName: editItemForm.fieldName,
          fieldKey: editItemForm.fieldKey,
          inputType: editItemForm.inputType,
          unit: editItemForm.unit || null,
          optionsJson,
          isRequired: editItemForm.isRequired,
          orderIndex: Number(editItemForm.orderIndex) || 0,
        }),
      });
      setEditingItemId(null);
      await loadData();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setSavingItemEdit(false);
    }
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const optionsJson =
        itemForm.inputType === 'SELECT' && itemForm.optionsText.trim()
          ? itemForm.optionsText.split(',').map((s) => s.trim()).filter(Boolean)
          : null;

      await apiFetch('/masters/form-items', {
        method: 'POST',
        body: JSON.stringify({
          level: itemForm.level,
          fieldName: itemForm.fieldName,
          fieldKey: itemForm.fieldKey,
          inputType: itemForm.inputType,
          unit: itemForm.unit || null,
          optionsJson,
          isRequired: itemForm.isRequired,
          orderIndex: Number(itemForm.orderIndex) || 0,
        }),
      });
      setItemForm((p) => ({ ...p, fieldName: '', fieldKey: '', unit: '', optionsText: '' }));
      await loadData();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Master Aturan & Form Dinamis</h2>
          <p className="text-sm text-slate-500">
            Atur ambang batas Anemia, Triase, Rujukan, serta daftar pemeriksaan per jenjang sekolah.
          </p>
        </div>
        <div className="flex gap-2 rounded-2xl bg-white p-1 shadow-xs border border-teal-100">
          <Button
            size="sm"
            variant={tab === 'rules' ? 'default' : 'ghost'}
            onClick={() => setTab('rules')}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Aturan Dinamis ({rules.length})
          </Button>
          <Button
            size="sm"
            variant={tab === 'forms' ? 'default' : 'ghost'}
            onClick={() => setTab('forms')}
          >
            <ListChecks className="h-4 w-4" />
            Form per Jenjang ({formItems.length})
          </Button>
        </div>
      </div>

      {tab === 'rules' ? (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Tambah Aturan Evaluasi Baru</CardTitle>
              <CardDescription>
                Contoh kode parameter: <code>hb</code> (Hemoglobin), <code>systolic</code> (Tensi
                Sistolik), <code>zScoreTbU</code> (Z-Score TB/U), <code>zScoreImtU</code> (Z-Score
                IMT/U), <code>gigi</code> (Kesehatan Gigi).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateRule} className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <div>
                  <Label>Kategori Evaluasi *</Label>
                  <Select
                    value={ruleForm.category}
                    onChange={(e) =>
                      setRuleForm({ ...ruleForm, category: e.target.value as RuleCategory })
                    }
                  >
                    <option value="ANEMIA">Anemia</option>
                    <option value="TRIASE">Triase Kesehatan</option>
                    <option value="RUJUKAN">Rujukan Puskesmas</option>
                  </Select>
                </div>
                <div>
                  <Label>Nama Aturan *</Label>
                  <Input
                    required
                    value={ruleForm.name}
                    onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
                    placeholder="Contoh: Anemia Ringan Rematri"
                  />
                </div>
                <div>
                  <Label>Parameter Pemeriksaan *</Label>
                  <Input
                    required
                    value={ruleForm.fieldKey}
                    onChange={(e) => setRuleForm({ ...ruleForm, fieldKey: e.target.value })}
                    placeholder="hb / systolic / gigi"
                  />
                </div>
                <div>
                  <Label>Kondisi Pembanding *</Label>
                  <Select
                    value={ruleForm.operator}
                    onChange={(e) =>
                      setRuleForm({ ...ruleForm, operator: e.target.value as RuleOperator })
                    }
                  >
                    <option value="LT">Kurang dari (&lt;)</option>
                    <option value="LTE">Kurang dari / sama dengan (&lt;=)</option>
                    <option value="GT">Lebih dari (&gt;)</option>
                    <option value="GTE">Lebih dari / sama dengan (&gt;=)</option>
                    <option value="BETWEEN">Di antara (Rentang Nilai)</option>
                    <option value="EQ">Sama dengan (= / Teks)</option>
                  </Select>
                </div>
                <div>
                  <Label>Nilai Batas / Minimal</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={ruleForm.minValue}
                    onChange={(e) => setRuleForm({ ...ruleForm, minValue: e.target.value })}
                    placeholder="Contoh: 11"
                  />
                </div>
                <div>
                  <Label>Nilai Maksimal (untuk Rentang)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={ruleForm.maxValue}
                    onChange={(e) => setRuleForm({ ...ruleForm, maxValue: e.target.value })}
                    placeholder="Contoh: 11.9"
                  />
                </div>
                <div>
                  <Label>Hasil Teks (untuk Sama Dengan)</Label>
                  <Input
                    value={ruleForm.textValue}
                    onChange={(e) => setRuleForm({ ...ruleForm, textValue: e.target.value })}
                    placeholder="Contoh: Karies Berat"
                  />
                </div>
                <div>
                  <Label>Hasil / Status Diagnosa *</Label>
                  <Input
                    required
                    value={ruleForm.statusLabel}
                    onChange={(e) => setRuleForm({ ...ruleForm, statusLabel: e.target.value })}
                    placeholder="Contoh: Anemia Sedang"
                  />
                </div>
                <div>
                  <Label>Sasaran Jenjang Sekolah</Label>
                  <Select
                    value={ruleForm.levelTarget}
                    onChange={(e) =>
                      setRuleForm({ ...ruleForm, levelTarget: e.target.value as '' | SchoolLevel })
                    }
                  >
                    <option value="">Semua Jenjang</option>
                    <option value="TK_PAUD">TK / PAUD</option>
                    <option value="SD">SD / MI</option>
                    <option value="SMP">SMP / MTs</option>
                    <option value="SMA_SMK">SMA / SMK / MA</option>
                  </Select>
                </div>
                <div>
                  <Label>Sasaran Jenis Kelamin</Label>
                  <Select
                    value={ruleForm.genderTarget}
                    onChange={(e) =>
                      setRuleForm({ ...ruleForm, genderTarget: e.target.value as '' | Gender })
                    }
                  >
                    <option value="">Semua (Laki-laki &amp; Perempuan)</option>
                    <option value="P">Perempuan Saja (Rematri)</option>
                    <option value="L">Laki-laki Saja</option>
                  </Select>
                </div>
                <div>
                  <Label>Urutan Prioritas (Angka besar dicek duluan)</Label>
                  <Input
                    type="number"
                    value={ruleForm.priority}
                    onChange={(e) => setRuleForm({ ...ruleForm, priority: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Rekomendasi Tindakan</Label>
                  <Input
                    value={ruleForm.recommendation}
                    onChange={(e) => setRuleForm({ ...ruleForm, recommendation: e.target.value })}
                    placeholder="Saran untuk guru/orang tua"
                  />
                </div>
                <div className="md:col-span-4">
                  <Button type="submit">
                    <Plus className="h-4 w-4" />
                    Tambah Aturan
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Daftar Aturan Aktif</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-teal-100 text-xs uppercase text-slate-500">
                      <th className="py-3 pr-4">Kategori</th>
                      <th className="py-3 pr-4">Nama Aturan</th>
                      <th className="py-3 pr-4">Rekomendasi</th>
                      <th className="py-3 pr-4">Kondisi</th>
                      <th className="py-3 pr-4">Label Output</th>
                      <th className="py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rules.map((r) => (
                      <tr key={r.id} className="hover:bg-teal-50/30">
                        <td className="py-3 pr-4">
                          <Badge tone={r.category === 'RUJUKAN' ? 'red' : r.category === 'ANEMIA' ? 'amber' : 'teal'}>
                            {r.category}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4 font-bold text-slate-900">{r.name}</td>
                        <td className="py-3 pr-4 text-xs text-slate-600 max-w-xs">
                          {r.recommendation || '-'}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-slate-700">
                          {r.fieldKey} {r.operator}{' '}
                          {r.operator === 'BETWEEN'
                            ? `${r.minValue}..${r.maxValue}`
                            : r.textValue ?? r.minValue}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-slate-800">{r.statusLabel}</td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-sky-700 hover:bg-sky-50"
                              onClick={() => setViewingRule(r)}
                              title="Lihat detail aturan"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-teal-700 hover:bg-teal-50"
                              onClick={() => handleOpenEditRule(r)}
                              title="Edit aturan"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-rose-600 hover:bg-rose-50"
                              onClick={async () => {
                                if (!confirm(`Hapus aturan "${r.name}"?`)) return;
                                await apiFetch(`/masters/rules/${r.id}`, { method: 'DELETE' });
                                await loadData();
                              }}
                              title="Hapus aturan"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Tambah Item Pemeriksaan per Jenjang</CardTitle>
              <CardDescription>
                Tambahkan poin pemeriksaan yang akan muncul pada formulir skrining sesuai jenjang
                sekolah.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateItem} className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <div>
                  <Label>Jenjang Sekolah *</Label>
                  <Select
                    value={itemForm.level}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, level: e.target.value as SchoolLevel })
                    }
                  >
                    <option value="TK_PAUD">TK / PAUD</option>
                    <option value="SD">SD / MI</option>
                    <option value="SMP">SMP / MTs</option>
                    <option value="SMA_SMK">SMA / SMK / MA</option>
                  </Select>
                </div>
                <div>
                  <Label>Nama Pemeriksaan *</Label>
                  <Input
                    required
                    value={itemForm.fieldName}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setItemForm((prev) => ({
                        ...prev,
                        fieldName: nextName,
                        fieldKey:
                          prev.fieldKey === '' || prev.fieldKey === toSlugKey(prev.fieldName)
                            ? toSlugKey(nextName)
                            : prev.fieldKey,
                      }));
                    }}
                    placeholder="Contoh: Lingkar Lengan Atas"
                  />
                </div>
                <div>
                  <Label>Kode Pemeriksaan *</Label>
                  <Input
                    required
                    value={itemForm.fieldKey}
                    onChange={(e) => setItemForm({ ...itemForm, fieldKey: e.target.value })}
                    placeholder="Otomatis terisi, misal: lila"
                  />
                </div>
                <div>
                  <Label>Jenis Isian *</Label>
                  <Select
                    value={itemForm.inputType}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, inputType: e.target.value as FieldInputType })
                    }
                  >
                    <option value="NUMBER">Angka (contoh: 11.5)</option>
                    <option value="TEXT">Teks Singkat (contoh: 110/70)</option>
                    <option value="TEXTAREA">Catatan Panjang</option>
                    <option value="SELECT">Pilihan Daftar (Dropdown)</option>
                    <option value="BOOLEAN">Centang Ya / Tidak</option>
                  </Select>
                </div>
                <div>
                  <Label>Satuan Ukur</Label>
                  <Input
                    value={itemForm.unit}
                    onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })}
                    placeholder="cm / g/dL / mmHg"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label>Pilihan Jawaban (khusus Pilihan Daftar, pisahkan koma)</Label>
                  <Input
                    value={itemForm.optionsText}
                    onChange={(e) => setItemForm({ ...itemForm, optionsText: e.target.value })}
                    placeholder="Contoh: Normal, Perlu Periksa, Rujuk"
                  />
                </div>
                <div>
                  <Label>Urutan Tampil</Label>
                  <Input
                    type="number"
                    value={itemForm.orderIndex}
                    onChange={(e) => setItemForm({ ...itemForm, orderIndex: e.target.value })}
                  />
                </div>
                <div className="md:col-span-4">
                  <Button type="submit">
                    <Plus className="h-4 w-4" />
                    Tambah Item Pemeriksaan
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Daftar Item Pemeriksaan per Jenjang</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-teal-100 text-xs uppercase text-slate-500">
                      <th className="py-3 pr-4">Jenjang</th>
                      <th className="py-3 pr-4">Nama Pemeriksaan</th>
                      <th className="py-3 pr-4">Kode</th>
                      <th className="py-3 pr-4">Jenis Isian</th>
                      <th className="py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {formItems.map((it) => (
                      <tr key={it.id} className="hover:bg-teal-50/30">
                        <td className="py-3 pr-4">
                          <Badge tone="teal">{it.level}</Badge>
                        </td>
                        <td className="py-3 pr-4 font-bold text-slate-900">
                          {it.fieldName} {it.unit ? `(${it.unit})` : ''}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-slate-600">{it.fieldKey}</td>
                        <td className="py-3 pr-4 text-xs text-slate-600">
                          {INPUT_TYPE_LABELS[it.inputType] || it.inputType}
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-sky-700 hover:bg-sky-50"
                              onClick={() => setViewingItem(it)}
                              title="Lihat detail item form"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-teal-700 hover:bg-teal-50"
                              onClick={() => handleOpenEditItem(it)}
                              title="Edit item form"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-rose-600 hover:bg-rose-50"
                              onClick={async () => {
                                if (!confirm(`Hapus item form "${it.fieldName}"?`)) return;
                                await apiFetch(`/masters/form-items/${it.id}`, {
                                  method: 'DELETE',
                                });
                                await loadData();
                              }}
                              title="Hapus item form"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal Detail (View) Aturan Dinamis */}
      {viewingRule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-teal-100 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <Badge
                  tone={
                    viewingRule.category === 'RUJUKAN'
                      ? 'red'
                      : viewingRule.category === 'ANEMIA'
                      ? 'amber'
                      : 'teal'
                  }
                >
                  {viewingRule.category}
                </Badge>
                <h3 className="mt-2 text-lg font-extrabold text-slate-900">{viewingRule.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingRule(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Field Key</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                  {viewingRule.fieldKey}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Operator</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                  {viewingRule.operator}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Min Value</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                  {viewingRule.minValue ?? '-'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Max Value</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                  {viewingRule.maxValue ?? '-'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Text Value</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {viewingRule.textValue || '-'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Label Output</p>
                <p className="mt-0.5 text-sm font-bold text-teal-800">{viewingRule.statusLabel}</p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Target Jenjang</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {viewingRule.levelTarget || 'Semua Jenjang'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Target Jenis Kelamin</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {viewingRule.genderTarget === 'P'
                    ? 'Perempuan (P)'
                    : viewingRule.genderTarget === 'L'
                    ? 'Laki-laki (L)'
                    : 'Semua (L & P)'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Prioritas</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">{viewingRule.priority}</p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Status Aturan</p>
                <p className="mt-0.5 text-sm font-bold text-emerald-700">
                  {viewingRule.isActive ? 'Aktif' : 'Nonaktif'}
                </p>
              </div>
              <div className="col-span-2 rounded-xl border border-teal-100 bg-teal-50/40 p-3.5">
                <p className="text-slate-500">Rekomendasi Tindakan</p>
                <p className="mt-1 text-sm font-medium text-slate-800">
                  {viewingRule.recommendation || '-'}
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
              <Button variant="outline" onClick={() => setViewingRule(null)}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Detail (View) Item Form */}
      {viewingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-teal-100 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <Badge tone="teal">{viewingItem.level}</Badge>
                <h3 className="mt-2 text-lg font-extrabold text-slate-900">
                  {viewingItem.fieldName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingItem(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Kode Pemeriksaan</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                  {viewingItem.fieldKey}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Jenis Isian</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {INPUT_TYPE_LABELS[viewingItem.inputType] || viewingItem.inputType}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Satuan Ukur</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {viewingItem.unit || '-'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Urutan Tampil</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">{viewingItem.orderIndex}</p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Wajib Diisi</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {viewingItem.isRequired ? 'Ya (Wajib)' : 'Opsional'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Status Field</p>
                <p className="mt-0.5 text-sm font-bold text-emerald-700">
                  {viewingItem.isActive ? 'Aktif' : 'Nonaktif'}
                </p>
              </div>
              {Array.isArray(viewingItem.optionsJson) && viewingItem.optionsJson.length > 0 && (
                <div className="col-span-2 rounded-xl border border-teal-100 bg-teal-50/40 p-3">
                  <p className="text-slate-500">Opsi Pilihan</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {viewingItem.optionsJson.map((opt) => (
                      <Badge key={opt} tone="teal">
                        {opt}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
              <Button variant="outline" onClick={() => setViewingItem(null)}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Aturan Dinamis */}
      {editingRuleId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-teal-100 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Edit Aturan Evaluasi</h3>
              <button
                type="button"
                onClick={() => setEditingRuleId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateRule} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Kategori *</Label>
                <Select
                  value={editRuleForm.category}
                  onChange={(e) =>
                    setEditRuleForm({ ...editRuleForm, category: e.target.value as RuleCategory })
                  }
                >
                  <option value="ANEMIA">ANEMIA</option>
                  <option value="TRIASE">TRIASE</option>
                  <option value="RUJUKAN">RUJUKAN</option>
                </Select>
              </div>
              <div>
                <Label>Nama Aturan *</Label>
                <Input
                  required
                  value={editRuleForm.name}
                  onChange={(e) => setEditRuleForm({ ...editRuleForm, name: e.target.value })}
                />
              </div>
              <div>
                <Label>Field Key *</Label>
                <Input
                  required
                  value={editRuleForm.fieldKey}
                  onChange={(e) => setEditRuleForm({ ...editRuleForm, fieldKey: e.target.value })}
                />
              </div>
              <div>
                <Label>Operator *</Label>
                <Select
                  value={editRuleForm.operator}
                  onChange={(e) =>
                    setEditRuleForm({ ...editRuleForm, operator: e.target.value as RuleOperator })
                  }
                >
                  <option value="LT">&lt; (Kurang dari)</option>
                  <option value="LTE">&lt;= (Kurang dari sama dengan)</option>
                  <option value="GT">&gt; (Lebih dari)</option>
                  <option value="GTE">&gt;= (Lebih dari sama dengan)</option>
                  <option value="BETWEEN">BETWEEN (Rentang Min-Max)</option>
                  <option value="EQ">== (Sama dengan / Teks)</option>
                </Select>
              </div>
              <div>
                <Label>Min Value</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={editRuleForm.minValue}
                  onChange={(e) => setEditRuleForm({ ...editRuleForm, minValue: e.target.value })}
                />
              </div>
              <div>
                <Label>Max Value (utk BETWEEN)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={editRuleForm.maxValue}
                  onChange={(e) => setEditRuleForm({ ...editRuleForm, maxValue: e.target.value })}
                />
              </div>
              <div>
                <Label>Text Value (utk EQ)</Label>
                <Input
                  value={editRuleForm.textValue}
                  onChange={(e) => setEditRuleForm({ ...editRuleForm, textValue: e.target.value })}
                />
              </div>
              <div>
                <Label>Label Status *</Label>
                <Input
                  required
                  value={editRuleForm.statusLabel}
                  onChange={(e) =>
                    setEditRuleForm({ ...editRuleForm, statusLabel: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Target Jenjang</Label>
                <Select
                  value={editRuleForm.levelTarget}
                  onChange={(e) =>
                    setEditRuleForm({
                      ...editRuleForm,
                      levelTarget: e.target.value as '' | SchoolLevel,
                    })
                  }
                >
                  <option value="">Semua Jenjang</option>
                  <option value="TK_PAUD">TK / PAUD</option>
                  <option value="SD">SD</option>
                  <option value="SMP">SMP</option>
                  <option value="SMA_SMK">SMA / SMK</option>
                </Select>
              </div>
              <div>
                <Label>Target JK</Label>
                <Select
                  value={editRuleForm.genderTarget}
                  onChange={(e) =>
                    setEditRuleForm({
                      ...editRuleForm,
                      genderTarget: e.target.value as '' | Gender,
                    })
                  }
                >
                  <option value="">Semua (L &amp; P)</option>
                  <option value="P">Perempuan (P)</option>
                  <option value="L">Laki-laki (L)</option>
                </Select>
              </div>
              <div>
                <Label>Prioritas (Tertinggi duluan)</Label>
                <Input
                  type="number"
                  value={editRuleForm.priority}
                  onChange={(e) => setEditRuleForm({ ...editRuleForm, priority: e.target.value })}
                />
              </div>
              <div>
                <Label>Rekomendasi Tindakan</Label>
                <Input
                  value={editRuleForm.recommendation}
                  onChange={(e) =>
                    setEditRuleForm({ ...editRuleForm, recommendation: e.target.value })
                  }
                />
              </div>
              <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setEditingRuleId(null)}>
                  Batal
                </Button>
                <Button type="submit" disabled={savingRuleEdit}>
                  {savingRuleEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Item Form Pemeriksaan */}
      {editingItemId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-teal-100 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Edit Item Form Pemeriksaan</h3>
              <button
                type="button"
                onClick={() => setEditingItemId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateItem} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Jenjang Sekolah *</Label>
                <Select
                  value={editItemForm.level}
                  onChange={(e) =>
                    setEditItemForm({ ...editItemForm, level: e.target.value as SchoolLevel })
                  }
                >
                  <option value="TK_PAUD">TK / PAUD</option>
                  <option value="SD">SD / MI</option>
                  <option value="SMP">SMP / MTs</option>
                  <option value="SMA_SMK">SMA / SMK / MA</option>
                </Select>
              </div>
              <div>
                <Label>Nama Pemeriksaan *</Label>
                <Input
                  required
                  value={editItemForm.fieldName}
                  onChange={(e) =>
                    setEditItemForm({ ...editItemForm, fieldName: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Kode Pemeriksaan *</Label>
                <Input
                  required
                  value={editItemForm.fieldKey}
                  onChange={(e) =>
                    setEditItemForm({ ...editItemForm, fieldKey: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Jenis Isian *</Label>
                <Select
                  value={editItemForm.inputType}
                  onChange={(e) =>
                    setEditItemForm({
                      ...editItemForm,
                      inputType: e.target.value as FieldInputType,
                    })
                  }
                >
                  <option value="NUMBER">Angka (contoh: 11.5)</option>
                  <option value="TEXT">Teks Singkat (contoh: 110/70)</option>
                  <option value="TEXTAREA">Catatan Panjang</option>
                  <option value="SELECT">Pilihan Daftar (Dropdown)</option>
                  <option value="BOOLEAN">Centang Ya / Tidak</option>
                </Select>
              </div>
              <div>
                <Label>Satuan Ukur</Label>
                <Input
                  value={editItemForm.unit}
                  onChange={(e) => setEditItemForm({ ...editItemForm, unit: e.target.value })}
                />
              </div>
              <div>
                <Label>Urutan Tampil</Label>
                <Input
                  type="number"
                  value={editItemForm.orderIndex}
                  onChange={(e) =>
                    setEditItemForm({ ...editItemForm, orderIndex: e.target.value })
                  }
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Pilihan Jawaban (khusus Pilihan Daftar, pisahkan koma)</Label>
                <Input
                  value={editItemForm.optionsText}
                  onChange={(e) =>
                    setEditItemForm({ ...editItemForm, optionsText: e.target.value })
                  }
                />
              </div>
              <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setEditingItemId(null)}>
                  Batal
                </Button>
                <Button type="submit" disabled={savingItemEdit}>
                  {savingItemEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
