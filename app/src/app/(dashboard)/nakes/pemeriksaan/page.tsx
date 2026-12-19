'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload,
  Download,
  Stethoscope,
  Activity,
  Pencil,
  Trash2,
  X,
  Eye,
  Search,
  ChevronDown,
  Check,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { previewWhoZScores } from '@/lib/zscore';
import { downloadTemplateExcel } from '@/lib/excel';
import type { Screening, ScreeningFormItem, Student } from '@/types';
import { formatDateId } from '@/lib/utils';
import { DynamicScreeningForm } from '@/components/forms/DynamicScreeningForm';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Badge, getTriageTone } from '@/components/ui/badge';

export default function NakesPemeriksaanPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [screenings, setScreenings] = useState<Screening[]>([]);
  const [formItems, setFormItems] = useState<ScreeningFormItem[]>([]);

  const [studentId, setStudentId] = useState('');
  const [studentQuery, setStudentQuery] = useState('');
  const [studentDropdownOpen, setStudentDropdownOpen] = useState(false);
  const comboboxRef = useRef<HTMLDivElement>(null);
  const [examinedAt, setExaminedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [dynamicValues, setDynamicValues] = useState<Record<string, unknown>>({});
  const [referralNote, setReferralNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);

  const [editingScreening, setEditingScreening] = useState<Screening | null>(null);
  const [editFormItems, setEditFormItems] = useState<ScreeningFormItem[]>([]);
  const [editExaminedAt, setEditExaminedAt] = useState('');
  const [editHeightCm, setEditHeightCm] = useState('');
  const [editWeightKg, setEditWeightKg] = useState('');
  const [editDynamicValues, setEditDynamicValues] = useState<Record<string, unknown>>({});
  const [editReferralNote, setEditReferralNote] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [viewingScreening, setViewingScreening] = useState<Screening | null>(null);
  const [viewFormItems, setViewFormItems] = useState<ScreeningFormItem[]>([]);

  const loadAll = async () => {
    const [st, sc] = await Promise.all([
      apiFetch<Student[]>('/students'),
      apiFetch<Screening[]>('/screenings'),
    ]);
    setStudents(st);
    setScreenings(sc);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === studentId),
    [students, studentId]
  );

  const formatStudentLabel = (st: Student) =>
    `${st.name} (${st.school?.name || '-'} - ${st.className})`;

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q || (selectedStudent && studentQuery === formatStudentLabel(selectedStudent))) {
      return students;
    }
    return students.filter(
      (st) =>
        st.name.toLowerCase().includes(q) ||
        st.nik.toLowerCase().includes(q) ||
        (st.school?.name || '').toLowerCase().includes(q) ||
        st.className.toLowerCase().includes(q)
    );
  }, [students, studentQuery, selectedStudent]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (comboboxRef.current && !comboboxRef.current.contains(event.target as Node)) {
        setStudentDropdownOpen(false);
        if (selectedStudent) {
          setStudentQuery(formatStudentLabel(selectedStudent));
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [selectedStudent]);

  useEffect(() => {
    if (!selectedStudent?.school?.level) {
      setFormItems([]);
      return;
    }
    apiFetch<ScreeningFormItem[]>(`/masters/form-items?level=${selectedStudent.school.level}`)
      .then(setFormItems)
      .catch(console.error);
  }, [selectedStudent?.school?.level]);

  const zPreview = useMemo(() => {
    const h = Number(heightCm);
    const w = Number(weightKg);
    if (!selectedStudent || !h || !w) return null;
    return previewWhoZScores({
      gender: selectedStudent.gender,
      birthDate: selectedStudent.birthDate,
      heightCm: h,
      weightKg: w,
    });
  }, [selectedStudent, heightCm, weightKg]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/screenings', {
        method: 'POST',
        body: JSON.stringify({
          studentId,
          examinedAt,
          heightCm: Number(heightCm),
          weightKg: Number(weightKg),
          dynamicValues,
          referralNote: referralNote || null,
        }),
      });
      setHeightCm('');
      setWeightKg('');
      setDynamicValues({});
      setReferralNote('');
      await loadAll();
      alert('Hasil pemeriksaan berhasil disimpan & dievaluasi otomatis!');
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleOpenView = async (s: Screening) => {
    setViewingScreening(s);
    if (s.student?.school?.level) {
      try {
        const items = await apiFetch<ScreeningFormItem[]>(
          `/masters/form-items?level=${s.student.school.level}`
        );
        setViewFormItems(items);
      } catch {
        setViewFormItems([]);
      }
    } else {
      setViewFormItems([]);
    }
  };

  const handleOpenEdit = async (s: Screening) => {
    setEditingScreening(s);
    setEditExaminedAt(s.examinedAt ? new Date(s.examinedAt).toISOString().slice(0, 10) : '');
    setEditHeightCm(String(s.heightCm));
    setEditWeightKg(String(s.weightKg));
    setEditDynamicValues((s.dynamicValues as Record<string, unknown>) || {});
    setEditReferralNote(s.referralNote || '');
    if (s.student?.school?.level) {
      try {
        const items = await apiFetch<ScreeningFormItem[]>(
          `/masters/form-items?level=${s.student.school.level}`
        );
        setEditFormItems(items);
      } catch {
        setEditFormItems([]);
      }
    } else {
      setEditFormItems([]);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingScreening) return;
    setSavingEdit(true);
    try {
      await apiFetch(`/screenings/${editingScreening.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          examinedAt: editExaminedAt,
          heightCm: Number(editHeightCm),
          weightKg: Number(editWeightKg),
          dynamicValues: editDynamicValues,
          referralNote: editReferralNote || null,
        }),
      });
      setEditingScreening(null);
      await loadAll();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string, studentName?: string) => {
    if (!confirm(`Hapus riwayat pemeriksaan ${studentName || 'siswa ini'}?`)) return;
    try {
      await apiFetch(`/screenings/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch<{ message: string }>('/screenings/import', {
        method: 'POST',
        body: fd,
      });
      alert(res.message);
      await loadAll();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Entri Skrining & Pemeriksaan</h2>
          <p className="text-sm text-slate-500">
            Kalkulasi Z-Score WHO, evaluasi Anemia, Triase, dan Rujukan otomatis dari Master Aturan.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadTemplateExcel(
                ['NIK', 'Tanggal', 'TB', 'BB', 'Hb', 'Tensi', 'Gigi', 'Mata', 'Keluhan'],
                'template-impor-pemeriksaan.xlsx'
              )
            }
          >
            <Download className="h-4 w-4" />
            Template Excel
          </Button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700">
            <Upload className="h-4 w-4" />
            {importing ? 'Mengimpor...' : 'Impor Excel Pemeriksaan'}
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleImport}
              disabled={importing}
            />
          </label>
        </div>
      </div>

      {/* Form Entri Pemeriksaan */}
      <Card>
        <CardHeader>
          <CardTitle>Form Pemeriksaan Siswa</CardTitle>
          <CardDescription>
            Item pemeriksaan di bawah akan menyesuaikan jenjang sekolah siswa secara dinamis.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <div className="md:col-span-2" ref={comboboxRef}>
                <Label>Pilih Siswa *</Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    value={studentQuery}
                    onFocus={() => setStudentDropdownOpen(true)}
                    onChange={(e) => {
                      setStudentQuery(e.target.value);
                      setStudentDropdownOpen(true);
                      if (e.target.value === '') {
                        setStudentId('');
                        setDynamicValues({});
                      }
                    }}
                    placeholder="Ketik nama siswa, NIK, sekolah, atau kelas..."
                    className="pl-9 pr-16"
                  />
                  <div className="absolute right-2.5 top-2 flex items-center gap-1">
                    {studentQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setStudentId('');
                          setStudentQuery('');
                          setDynamicValues({});
                          setStudentDropdownOpen(true);
                        }}
                        className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                        title="Hapus pilihan"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setStudentDropdownOpen((prev) => !prev)}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                      tabIndex={-1}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>

                  {studentDropdownOpen && (
                    <div className="absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-teal-200 bg-white p-1.5 shadow-xl">
                      {filteredStudents.length === 0 ? (
                        <p className="px-3 py-3 text-center text-xs text-slate-500">
                          Siswa tidak ditemukan untuk kata kunci &ldquo;{studentQuery}&rdquo;
                        </p>
                      ) : (
                        filteredStudents.map((st) => {
                          const isSelected = st.id === studentId;
                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => {
                                setStudentId(st.id);
                                setStudentQuery(formatStudentLabel(st));
                                setDynamicValues({});
                                setStudentDropdownOpen(false);
                              }}
                              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition cursor-pointer ${
                                isSelected
                                  ? 'bg-teal-50 text-teal-900'
                                  : 'hover:bg-slate-50 text-slate-800'
                              }`}
                            >
                              <div>
                                <p className="font-bold">
                                  {st.name}{' '}
                                  <span className="font-mono text-xs font-normal text-slate-400">
                                    • {st.nik}
                                  </span>
                                </p>
                                <p className="text-xs text-teal-700">
                                  {st.school?.name} — Kelas {st.className}
                                </p>
                              </div>
                              {isSelected && <Check className="h-4 w-4 shrink-0 text-teal-600" />}
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div>
                <Label>Tanggal Periksa *</Label>
                <Input
                  type="date"
                  required
                  value={examinedAt}
                  onChange={(e) => setExaminedAt(e.target.value)}
                />
              </div>
              <div className="flex items-end">
                {selectedStudent && (
                  <Badge tone="teal" className="py-2">
                    Jenjang: {selectedStudent.school?.level} • JK: {selectedStudent.gender}
                  </Badge>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Label>Tinggi Badan (cm) *</Label>
                <Input
                  type="number"
                  step="0.1"
                  required
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="Contoh: 155"
                />
              </div>
              <div>
                <Label>Berat Badan (kg) *</Label>
                <Input
                  type="number"
                  step="0.1"
                  required
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder="Contoh: 46"
                />
              </div>
            </div>

            {/* Live Preview Z-Score WHO */}
            {zPreview && (
              <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4">
                <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase text-teal-800">
                  <Activity className="h-4 w-4" />
                  Pratinjau Kalkulasi Z-Score WHO ({zPreview.ageMonths} bulan • IMT {zPreview.bmi})
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                  <div>
                    <span className="text-xs text-slate-500">TB/U:</span>{' '}
                    <strong className="text-teal-900">{zPreview.zScoreTbU}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">BB/U:</span>{' '}
                    <strong className="text-teal-900">{zPreview.zScoreBbU ?? '-'}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">IMT/U:</span>{' '}
                    <strong className="text-teal-900">{zPreview.zScoreImtU}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Status Gizi:</span>{' '}
                    <strong className="text-emerald-800">{zPreview.nutritionStatus}</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Dynamic Form Items */}
            {selectedStudent && (
              <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-4">
                <h4 className="mb-3 text-sm font-bold text-slate-800">
                  Item Pemeriksaan Jenjang {selectedStudent.school?.level}
                </h4>
                <DynamicScreeningForm
                  items={formItems}
                  values={dynamicValues}
                  onChange={(key, val) => setDynamicValues((prev) => ({ ...prev, [key]: val }))}
                />
              </div>
            )}

            <div>
              <Label>Catatan Rujukan Tambahan (Opsional)</Label>
              <Input
                value={referralNote}
                onChange={(e) => setReferralNote(e.target.value)}
                placeholder="Catatan khusus dari bidan/perawat jika diperlukan"
              />
            </div>

            <Button type="submit" disabled={saving || !studentId}>
              <Stethoscope className="h-4 w-4" />
              {saving ? 'Menyimpan...' : 'Simpan Hasil Pemeriksaan'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Riwayat Pemeriksaan */}
      <Card>
        <CardHeader>
          <CardTitle>Riwayat Skrining Terbaru ({screenings.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-teal-100 text-xs uppercase text-slate-500">
                  <th className="py-3 pr-4">Tanggal</th>
                  <th className="py-3 pr-4">Nama Siswa</th>
                  <th className="py-3 pr-4">Sekolah</th>
                  <th className="py-3 pr-4">TB / BB</th>
                  <th className="py-3 pr-4">Status Gizi</th>
                  <th className="py-3 pr-4">Anemia</th>
                  <th className="py-3 pr-4">Triase</th>
                  <th className="py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {screenings.slice(0, 30).map((s) => (
                  <tr key={s.id} className="hover:bg-teal-50/30">
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {formatDateId(s.examinedAt)}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-bold text-slate-900">{s.student?.name}</p>
                      <p className="text-xs text-slate-500">Kelas {s.student?.className}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs font-medium text-slate-700">
                      {s.student?.school?.name || '-'}
                    </td>
                    <td className="py-3 pr-4 text-xs font-semibold">
                      {s.heightCm} cm / {s.weightKg} kg
                    </td>
                    <td className="py-3 pr-4 text-xs font-medium text-slate-700">
                      {s.nutritionStatus}
                    </td>
                    <td className="py-3 pr-4">
                      {s.anemiaStatus ? (
                        <Badge tone={getTriageTone(s.anemiaStatus)}>{s.anemiaStatus}</Badge>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge tone={getTriageTone(s.triageStatus)}>{s.triageStatus}</Badge>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenView(s)}
                          className="text-sky-700 hover:bg-sky-50"
                          title="Lihat detail pemeriksaan"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEdit(s)}
                          className="text-teal-700 hover:bg-teal-50"
                          title="Edit pemeriksaan"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(s.id, s.student?.name)}
                          className="text-rose-600 hover:bg-rose-50"
                          title="Hapus pemeriksaan"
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

      {/* Modal Detail (View) Pemeriksaan */}
      {viewingScreening && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-teal-100 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Detail Lengkap Hasil Pemeriksaan
                </h3>
                <p className="text-xs text-slate-500">
                  {viewingScreening.student?.name} • {viewingScreening.student?.school?.name} (Kelas{' '}
                  {viewingScreening.student?.className})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingScreening(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5">
              {/* Info Umum */}
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-teal-50/50 p-3.5 text-xs sm:grid-cols-3">
                <div>
                  <p className="text-slate-500">Tanggal Periksa</p>
                  <p className="font-bold text-slate-900">
                    {formatDateId(viewingScreening.examinedAt)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Umur Saat Periksa</p>
                  <p className="font-bold text-slate-900">{viewingScreening.ageMonths} bulan</p>
                </div>
                <div>
                  <p className="text-slate-500">Pemeriksa</p>
                  <p className="font-bold text-slate-900">
                    {viewingScreening.examinedBy?.name || '-'}
                  </p>
                </div>
              </div>

              {/* Antropometri & Z-Score */}
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                  Pengukuran &amp; Z-Score WHO
                </h4>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-100 p-3 text-xs">
                    <p className="text-slate-500">Tinggi Badan</p>
                    <p className="text-sm font-bold text-slate-900">
                      {viewingScreening.heightCm} cm
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 p-3 text-xs">
                    <p className="text-slate-500">Berat Badan</p>
                    <p className="text-sm font-bold text-slate-900">
                      {viewingScreening.weightKg} kg
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 p-3 text-xs">
                    <p className="text-slate-500">Status Gizi</p>
                    <p className="text-sm font-bold text-emerald-800">
                      {viewingScreening.nutritionStatus || '-'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-teal-100 bg-teal-50/40 p-3 text-xs">
                    <p className="text-slate-500">Z-Score TB/U</p>
                    <p className="text-sm font-extrabold text-teal-800">
                      {viewingScreening.zScoreTbU ?? '-'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-amber-100 bg-amber-50/40 p-3 text-xs">
                    <p className="text-slate-500">Z-Score BB/U</p>
                    <p className="text-sm font-extrabold text-amber-800">
                      {viewingScreening.zScoreBbU ?? '-'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 text-xs">
                    <p className="text-slate-500">Z-Score IMT/U</p>
                    <p className="text-sm font-extrabold text-indigo-800">
                      {viewingScreening.zScoreImtU ?? '-'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Status Evaluasi & Rujukan */}
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                  Evaluasi Triase, Anemia &amp; Rujukan
                </h4>
                <div className="space-y-2 rounded-xl border border-slate-100 p-3.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={getTriageTone(viewingScreening.triageStatus)}>
                      Triase: {viewingScreening.triageStatus || '-'}
                    </Badge>
                    {viewingScreening.anemiaStatus && (
                      <Badge tone={getTriageTone(viewingScreening.anemiaStatus)}>
                        Anemia: {viewingScreening.anemiaStatus}
                      </Badge>
                    )}
                    <Badge tone={viewingScreening.needsReferral ? 'red' : 'green'}>
                      {viewingScreening.needsReferral ? 'Perlu Rujukan' : 'Tidak Perlu Rujukan'}
                    </Badge>
                  </div>
                  <p className="text-slate-700">
                    <span className="font-semibold">Catatan Rujukan: </span>
                    {viewingScreening.referralNote || '-'}
                  </p>
                </div>
              </div>

              {/* Semua Nilai Inputan Dinamis */}
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                  Item Pemeriksaan Jenjang {viewingScreening.student?.school?.level}
                </h4>
                {viewingScreening.dynamicValues &&
                Object.keys(viewingScreening.dynamicValues).length > 0 ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {Object.entries(viewingScreening.dynamicValues).map(([key, val]) => {
                      const meta = viewFormItems.find((i) => i.fieldKey === key);
                      const displayVal =
                        typeof val === 'boolean' ? (val ? 'Ya' : 'Tidak') : String(val ?? '-');
                      return (
                        <div key={key} className="rounded-xl border border-slate-100 p-3 text-xs">
                          <p className="text-slate-500">{meta?.fieldName || key}</p>
                          <p className="mt-0.5 text-sm font-bold text-slate-900">
                            {displayVal} {meta?.unit ? meta.unit : ''}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-500">
                    Tidak ada data item pemeriksaan tambahan.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
              <Button variant="outline" onClick={() => setViewingScreening(null)}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Pemeriksaan */}
      {editingScreening && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-teal-100 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Edit Hasil Pemeriksaan</h3>
                <p className="text-xs text-slate-500">
                  {editingScreening.student?.name} • {editingScreening.student?.school?.name} (
                  {editingScreening.student?.className})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingScreening(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <Label>Tanggal Periksa *</Label>
                  <Input
                    type="date"
                    required
                    value={editExaminedAt}
                    onChange={(e) => setEditExaminedAt(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Tinggi Badan (cm) *</Label>
                  <Input
                    type="number"
                    step="0.1"
                    required
                    value={editHeightCm}
                    onChange={(e) => setEditHeightCm(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Berat Badan (kg) *</Label>
                  <Input
                    type="number"
                    step="0.1"
                    required
                    value={editWeightKg}
                    onChange={(e) => setEditWeightKg(e.target.value)}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-4">
                <h4 className="mb-3 text-xs font-bold uppercase text-slate-700">
                  Item Pemeriksaan Jenjang {editingScreening.student?.school?.level}
                </h4>
                <DynamicScreeningForm
                  items={editFormItems}
                  values={editDynamicValues}
                  onChange={(key, val) =>
                    setEditDynamicValues((prev) => ({ ...prev, [key]: val }))
                  }
                />
              </div>

              <div>
                <Label>Catatan Rujukan</Label>
                <Input
                  value={editReferralNote}
                  onChange={(e) => setEditReferralNote(e.target.value)}
                  placeholder="Catatan rujukan (opsional)"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingScreening(null)}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={savingEdit}>
                  {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
