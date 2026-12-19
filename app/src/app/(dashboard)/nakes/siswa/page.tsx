'use client';

import { useEffect, useState } from 'react';
import { Plus, Upload, Download, Trash2, Pencil, X, Eye } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { downloadTemplateExcel } from '@/lib/excel';
import type { Gender, School, Student } from '@/types';
import { formatDateId } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

export default function NakesSiswaPage() {
  const [schools, setSchools] = useState<School[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [filterSchool, setFilterSchool] = useState('');
  const [search, setSearch] = useState('');
  const [importing, setImporting] = useState(false);

  const [form, setForm] = useState({
    schoolId: '',
    nik: '',
    name: '',
    birthDate: '',
    gender: 'P' as Gender,
    className: '',
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    schoolId: '',
    nik: '',
    name: '',
    birthDate: '',
    gender: 'P' as Gender,
    className: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);

  const loadData = async () => {
    const query = new URLSearchParams();
    if (filterSchool) query.set('schoolId', filterSchool);
    if (search) query.set('search', search);

    const [sc, st] = await Promise.all([
      apiFetch<School[]>('/schools'),
      apiFetch<Student[]>(`/students?${query.toString()}`),
    ]);
    setSchools(sc);
    setStudents(st);
    if (!form.schoolId && sc.length > 0) {
      setForm((prev) => ({ ...prev, schoolId: sc[0].id }));
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterSchool]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/students', { method: 'POST', body: JSON.stringify(form) });
      setForm((prev) => ({ ...prev, nik: '', name: '', birthDate: '', className: '' }));
      await loadData();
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
      const fallbackSchool = filterSchool || form.schoolId;
      if (fallbackSchool) fd.append('schoolId', fallbackSchool);
      const res = await apiFetch<{ message: string; errors: string[] }>('/students/import', {
        method: 'POST',
        body: fd,
      });
      alert(
        res.errors?.length
          ? `${res.message}\nCatatan:\n${res.errors.slice(0, 5).join('\n')}`
          : res.message
      );
      await loadData();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleOpenEdit = (st: Student) => {
    setEditingId(st.id);
    setEditForm({
      schoolId: st.schoolId,
      nik: st.nik,
      name: st.name,
      birthDate: st.birthDate ? new Date(st.birthDate).toISOString().slice(0, 10) : '',
      gender: st.gender,
      className: st.className,
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setSavingEdit(true);
    try {
      await apiFetch(`/students/${editingId}`, {
        method: 'PUT',
        body: JSON.stringify(editForm),
      });
      setEditingId(null);
      await loadData();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus data siswa ${name}?`)) return;
    await apiFetch(`/students/${id}`, { method: 'DELETE' });
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Manajemen Data Siswa</h2>
          <p className="text-sm text-slate-500">
            Kelola biodata siswa lintas sekolah beserta fitur impor massal Excel.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadTemplateExcel(
                [
                  'Sekolah',
                  'NIK',
                  'Nama Lengkap',
                  'Tanggal Lahir',
                  'Jenis Kelamin (L/P)',
                  'Kelas',
                ],
                'template-impor-siswa.xlsx'
              )
            }
          >
            <Download className="h-4 w-4" />
            Template Excel
          </Button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700">
            <Upload className="h-4 w-4" />
            {importing ? 'Mengimpor...' : 'Impor Excel Siswa'}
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

      {/* Tambah Siswa */}
      <Card>
        <CardHeader>
          <CardTitle>Tambah Siswa Baru</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <Label>Sekolah *</Label>
              <Select
                required
                value={form.schoolId}
                onChange={(e) => setForm({ ...form, schoolId: e.target.value })}
              >
                <option value="">-- Pilih Sekolah --</option>
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.level})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>NIK *</Label>
              <Input
                required
                value={form.nik}
                onChange={(e) => setForm({ ...form, nik: e.target.value })}
                placeholder="16 digit NIK"
              />
            </div>
            <div>
              <Label>Nama Lengkap *</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Nama lengkap siswa"
              />
            </div>
            <div>
              <Label>Tanggal Lahir *</Label>
              <Input
                type="date"
                required
                value={form.birthDate}
                onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
              />
            </div>
            <div>
              <Label>Jenis Kelamin *</Label>
              <Select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
              >
                <option value="P">Perempuan (P)</option>
                <option value="L">Laki-laki (L)</option>
              </Select>
            </div>
            <div>
              <Label>Kelas *</Label>
              <Input
                required
                value={form.className}
                onChange={(e) => setForm({ ...form, className: e.target.value })}
                placeholder="Contoh: 8A / TK B"
              />
            </div>
            <div className="md:col-span-3">
              <Button type="submit">
                <Plus className="h-4 w-4" />
                Simpan Siswa
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Filter & Daftar Siswa */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Daftar Siswa ({students.length})</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Select
              value={filterSchool}
              onChange={(e) => setFilterSchool(e.target.value)}
              className="w-52"
            >
              <option value="">Semua Sekolah</option>
              {schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadData()}
              placeholder="Cari nama / NIK..."
              className="w-48"
            />
            <Button variant="secondary" size="sm" onClick={loadData}>
              Cari
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-teal-100 text-xs uppercase text-slate-500">
                  <th className="py-3 pr-4">Nama Lengkap</th>
                  <th className="py-3 pr-4">NIK</th>
                  <th className="py-3 pr-4">Sekolah</th>
                  <th className="py-3 pr-4">Kelas</th>
                  <th className="py-3 pr-4">JK / Tgl Lahir</th>
                  <th className="py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((st) => (
                  <tr key={st.id} className="hover:bg-teal-50/30">
                    <td className="py-3 pr-4 font-bold text-slate-900">{st.name}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-600">{st.nik}</td>
                    <td className="py-3 pr-4 text-slate-700">{st.school?.name}</td>
                    <td className="py-3 pr-4">
                      <Badge tone="teal">{st.className}</Badge>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {st.gender === 'L' ? 'Laki-laki' : 'Perempuan'} • {formatDateId(st.birthDate)}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setViewingStudent(st)}
                          className="text-sky-700 hover:bg-sky-50"
                          title="Lihat detail siswa"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEdit(st)}
                          className="text-teal-700 hover:bg-teal-50"
                          title="Edit siswa"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(st.id, st.name)}
                          className="text-rose-600 hover:bg-rose-50"
                          title="Hapus siswa"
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

      {/* Modal Detail (View) Siswa */}
      {viewingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-teal-100 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <Badge tone="teal">Kelas {viewingStudent.className}</Badge>
                <h3 className="mt-2 text-lg font-extrabold text-slate-900">
                  {viewingStudent.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingStudent(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">NIK</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                  {viewingStudent.nik}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Sekolah</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {viewingStudent.school?.name || '-'} ({viewingStudent.school?.level || '-'})
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Jenis Kelamin</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {viewingStudent.gender === 'L' ? 'Laki-laki (L)' : 'Perempuan (P)'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Tanggal Lahir</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {formatDateId(viewingStudent.birthDate)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Status Siswa</p>
                <p className="mt-0.5 text-sm font-bold text-emerald-700">
                  {viewingStudent.isActive ? 'Aktif' : 'Nonaktif'}
                </p>
              </div>
              <div className="rounded-xl border border-teal-100 bg-teal-50/40 p-3">
                <p className="text-slate-500">Skrining Terakhir</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {viewingStudent.screenings?.[0]
                    ? `${viewingStudent.screenings[0].triageStatus || '-'} (${viewingStudent.screenings[0].nutritionStatus || '-'})`
                    : 'Belum ada skrining'}
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
              <Button variant="outline" onClick={() => setViewingStudent(null)}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Siswa */}
      {editingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-lg rounded-2xl border border-teal-100 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Edit Data Siswa</h3>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label>Sekolah *</Label>
                <Select
                  required
                  value={editForm.schoolId}
                  onChange={(e) => setEditForm({ ...editForm, schoolId: e.target.value })}
                >
                  <option value="">-- Pilih Sekolah --</option>
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.level})
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>NIK *</Label>
                <Input
                  required
                  value={editForm.nik}
                  onChange={(e) => setEditForm({ ...editForm, nik: e.target.value })}
                />
              </div>
              <div>
                <Label>Nama Lengkap *</Label>
                <Input
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div>
                <Label>Tanggal Lahir *</Label>
                <Input
                  type="date"
                  required
                  value={editForm.birthDate}
                  onChange={(e) => setEditForm({ ...editForm, birthDate: e.target.value })}
                />
              </div>
              <div>
                <Label>Jenis Kelamin *</Label>
                <Select
                  value={editForm.gender}
                  onChange={(e) => setEditForm({ ...editForm, gender: e.target.value as Gender })}
                >
                  <option value="P">Perempuan (P)</option>
                  <option value="L">Laki-laki (L)</option>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label>Kelas *</Label>
                <Input
                  required
                  value={editForm.className}
                  onChange={(e) => setEditForm({ ...editForm, className: e.target.value })}
                />
              </div>
              <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setEditingId(null)}>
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
