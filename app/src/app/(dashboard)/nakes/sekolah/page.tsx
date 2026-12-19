'use client';

import { useEffect, useState } from 'react';
import { Plus, Upload, Trash2, Download, Pencil, X, Eye } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { downloadTemplateExcel } from '@/lib/excel';
import type { School, SchoolLevel } from '@/types';
import { LEVEL_LABELS } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

export default function NakesSekolahPage() {
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);

  const [form, setForm] = useState({
    npsn: '',
    name: '',
    level: 'SMP' as SchoolLevel,
    address: '',
    village: '',
    ttdDay: 'JUMAT',
    guruName: '',
    guruEmail: '',
    guruPassword: '',
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    npsn: '',
    name: '',
    level: 'SMP' as SchoolLevel,
    address: '',
    village: '',
    ttdDay: '',
    guruName: '',
    guruEmail: '',
    guruPassword: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [viewingSchool, setViewingSchool] = useState<School | null>(null);

  const loadSchools = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<School[]>('/schools');
      setSchools(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSchools();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/schools', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm({
        npsn: '',
        name: '',
        level: 'SMP',
        address: '',
        village: '',
        ttdDay: 'JUMAT',
        guruName: '',
        guruEmail: '',
        guruPassword: '',
      });
      await loadSchools();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleOpenEdit = (s: School) => {
    setEditingId(s.id);
    setEditForm({
      npsn: s.npsn || '',
      name: s.name,
      level: s.level,
      address: s.address || '',
      village: s.village || '',
      ttdDay: s.ttdDay || '',
      guruName: s.user?.name || '',
      guruEmail: s.user?.email || '',
      guruPassword: '',
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setSavingEdit(true);
    try {
      await apiFetch(`/schools/${editingId}`, {
        method: 'PUT',
        body: JSON.stringify(editForm),
      });
      setEditingId(null);
      await loadSchools();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus sekolah ${name}? Semua data siswa terkait juga akan terhapus.`)) return;
    try {
      await apiFetch(`/schools/${id}`, { method: 'DELETE' });
      await loadSchools();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch<{ message: string; errors: string[] }>('/schools/import', {
        method: 'POST',
        body: fd,
      });
      alert(
        res.errors?.length
          ? `${res.message}\nCatatan: ${res.errors.slice(0, 3).join(', ')}`
          : res.message
      );
      await loadSchools();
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
          <h2 className="text-xl font-extrabold text-slate-900">Manajemen Data Sekolah</h2>
          <p className="text-sm text-slate-500">
            Kelola sekolah binaan (TK/PAUD, SD, SMP, SMA/SMK), akun Guru UKS, dan impor Excel.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadTemplateExcel(
                ['NPSN', 'Nama Sekolah', 'Jenjang', 'Alamat', 'Desa', 'Hari TTD'],
                'template-impor-sekolah.xlsx'
              )
            }
          >
            <Download className="h-4 w-4" />
            Template Excel
          </Button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700">
            <Upload className="h-4 w-4" />
            {importing ? 'Mengimpor...' : 'Impor Excel Sekolah'}
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleImportExcel}
              disabled={importing}
            />
          </label>
        </div>
      </div>

      {/* Form Tambah Sekolah */}
      <Card>
        <CardHeader>
          <CardTitle>Tambah Sekolah Baru</CardTitle>
          <CardDescription>
            Anda dapat sekaligus membuat akun Guru UKS (1 akun per sekolah).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <Label>NPSN</Label>
              <Input
                value={form.npsn}
                onChange={(e) => setForm({ ...form, npsn: e.target.value })}
                placeholder="2010xxxx"
              />
            </div>
            <div>
              <Label>Nama Sekolah *</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Contoh: SMPN 1 Harapan"
              />
            </div>
            <div>
              <Label>Jenjang *</Label>
              <Select
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value as SchoolLevel })}
              >
                <option value="TK_PAUD">TK / PAUD</option>
                <option value="SD">SD / MI</option>
                <option value="SMP">SMP / MTs</option>
                <option value="SMA_SMK">SMA / SMK / MA</option>
              </Select>
            </div>
            <div>
              <Label>Desa / Kelurahan</Label>
              <Input
                value={form.village}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                placeholder="Desa Sukamaju"
              />
            </div>
            <div>
              <Label>Alamat</Label>
              <Input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Jl. Pendidikan No. 1"
              />
            </div>
            <div>
              <Label>Hari Minum TTD (SMP/SMA)</Label>
              <Input
                value={form.ttdDay}
                onChange={(e) => setForm({ ...form, ttdDay: e.target.value })}
                placeholder="JUMAT"
              />
            </div>
            <div>
              <Label>Nama Guru UKS (Opsional)</Label>
              <Input
                value={form.guruName}
                onChange={(e) => setForm({ ...form, guruName: e.target.value })}
                placeholder="Ibu Dewi"
              />
            </div>
            <div>
              <Label>Email Akun Guru UKS (Opsional)</Label>
              <Input
                type="email"
                value={form.guruEmail}
                onChange={(e) => setForm({ ...form, guruEmail: e.target.value })}
                placeholder="guru@sekolah.sch.id"
              />
            </div>
            <div>
              <Label>Password Guru UKS (Opsional)</Label>
              <Input
                type="password"
                value={form.guruPassword}
                onChange={(e) => setForm({ ...form, guruPassword: e.target.value })}
                placeholder="Min. 6 karakter"
              />
            </div>
            <div className="md:col-span-3">
              <Button type="submit">
                <Plus className="h-4 w-4" />
                Simpan Sekolah
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Tabel Daftar Sekolah */}
      <Card>
        <CardHeader>
          <CardTitle>Daftar Sekolah ({schools.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-500">Memuat...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-teal-100 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-4">Nama Sekolah</th>
                    <th className="py-3 pr-4">NPSN</th>
                    <th className="py-3 pr-4">Jenjang</th>
                    <th className="py-3 pr-4">Desa</th>
                    <th className="py-3 pr-4">Nama Guru UKS</th>
                    <th className="py-3 pr-4">Akun Guru</th>
                    <th className="py-3 pr-4">Siswa</th>
                    <th className="py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {schools.map((s) => (
                    <tr key={s.id} className="hover:bg-teal-50/30">
                      <td className="py-3 pr-4 font-bold text-slate-900">{s.name}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                        {s.npsn || '-'}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge tone="teal">{LEVEL_LABELS[s.level]}</Badge>
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{s.village || '-'}</td>
                      <td className="py-3 pr-4 text-xs font-semibold text-slate-800">
                        {s.user?.name || <span className="font-normal text-slate-400">-</span>}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600">
                        {s.user?.email || (
                          <span className="text-slate-400">Belum ada akun</span>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-bold text-teal-800">
                        {s._count?.students ?? 0}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setViewingSchool(s)}
                            className="text-sky-700 hover:bg-sky-50"
                            title="Lihat detail sekolah"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenEdit(s)}
                            className="text-teal-700 hover:bg-teal-50"
                            title="Edit sekolah"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(s.id, s.name)}
                            className="text-rose-600 hover:bg-rose-50"
                            title="Hapus sekolah"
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
          )}
        </CardContent>
      </Card>

      {/* Modal Detail (View) Sekolah */}
      {viewingSchool && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-teal-100 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <Badge tone="teal">{LEVEL_LABELS[viewingSchool.level]}</Badge>
                <h3 className="mt-2 text-lg font-extrabold text-slate-900">
                  {viewingSchool.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingSchool(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">NPSN</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                  {viewingSchool.npsn || '-'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Desa / Kelurahan</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {viewingSchool.village || '-'}
                </p>
              </div>
              <div className="col-span-2 rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Alamat Lengkap</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {viewingSchool.address || '-'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Hari Minum TTD</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {viewingSchool.ttdDay || '-'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Jumlah Siswa Terdaftar</p>
                <p className="mt-0.5 text-sm font-bold text-teal-800">
                  {viewingSchool._count?.students ?? 0} siswa
                </p>
              </div>
              <div className="rounded-xl border border-teal-100 bg-teal-50/40 p-3">
                <p className="text-slate-500">Nama Guru UKS</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {viewingSchool.user?.name || '-'}
                </p>
              </div>
              <div className="rounded-xl border border-teal-100 bg-teal-50/40 p-3">
                <p className="text-slate-500">Akun Guru UKS (Email)</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {viewingSchool.user?.email || 'Belum ada akun'}
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
              <Button variant="outline" onClick={() => setViewingSchool(null)}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Sekolah */}
      {editingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-teal-100 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Edit Data Sekolah</h3>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Nama Sekolah *</Label>
                <Input
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div>
                <Label>NPSN</Label>
                <Input
                  value={editForm.npsn}
                  onChange={(e) => setEditForm({ ...editForm, npsn: e.target.value })}
                />
              </div>
              <div>
                <Label>Jenjang *</Label>
                <Select
                  value={editForm.level}
                  onChange={(e) =>
                    setEditForm({ ...editForm, level: e.target.value as SchoolLevel })
                  }
                >
                  <option value="TK_PAUD">TK / PAUD</option>
                  <option value="SD">SD / MI</option>
                  <option value="SMP">SMP / MTs</option>
                  <option value="SMA_SMK">SMA / SMK / MA</option>
                </Select>
              </div>
              <div>
                <Label>Desa / Kelurahan</Label>
                <Input
                  value={editForm.village}
                  onChange={(e) => setEditForm({ ...editForm, village: e.target.value })}
                />
              </div>
              <div>
                <Label>Alamat</Label>
                <Input
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                />
              </div>
              <div>
                <Label>Hari Minum TTD (SMP/SMA)</Label>
                <Input
                  value={editForm.ttdDay}
                  onChange={(e) => setEditForm({ ...editForm, ttdDay: e.target.value })}
                />
              </div>
              <div className="border-t border-slate-100 pt-3 sm:col-span-2">
                <p className="text-xs font-bold uppercase tracking-wide text-teal-700">
                  Akun Guru UKS
                </p>
              </div>
              <div>
                <Label>Nama Guru UKS</Label>
                <Input
                  value={editForm.guruName}
                  onChange={(e) => setEditForm({ ...editForm, guruName: e.target.value })}
                />
              </div>
              <div>
                <Label>Email Akun Guru UKS</Label>
                <Input
                  type="email"
                  value={editForm.guruEmail}
                  onChange={(e) => setEditForm({ ...editForm, guruEmail: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Password Baru (Kosongkan jika tidak ingin mengubah)</Label>
                <Input
                  type="password"
                  value={editForm.guruPassword}
                  onChange={(e) => setEditForm({ ...editForm, guruPassword: e.target.value })}
                  placeholder="Min. 6 karakter jika ingin ubah / buat akun baru"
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
