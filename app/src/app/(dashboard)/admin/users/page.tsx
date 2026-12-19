'use client';

import { useEffect, useState } from 'react';
import { Plus, Eye, Pencil, Trash2, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { AuthUser, Role, School } from '@/types';
import { formatDateId } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Administrator',
  NAKES: 'Tenaga Kesehatan',
  GURU_UKS: 'Guru UKS',
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [filterRole, setFilterRole] = useState('');
  const [search, setSearch] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'NAKES' as Role,
    schoolId: '',
  });

  const [viewingUser, setViewingUser] = useState<AuthUser | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'NAKES' as Role,
    schoolId: '',
    isActive: true,
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const loadData = async () => {
    const query = new URLSearchParams();
    if (filterRole) query.set('role', filterRole);
    if (search) query.set('search', search);

    const [u, sc] = await Promise.all([
      apiFetch<AuthUser[]>(`/admin/users?${query.toString()}`),
      apiFetch<School[]>('/schools'),
    ]);
    setUsers(u);
    setSchools(sc);
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterRole]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          schoolId: form.role === 'GURU_UKS' ? form.schoolId || null : null,
        }),
      });
      setForm({ name: '', email: '', password: '', role: 'NAKES', schoolId: '' });
      await loadData();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleOpenEdit = (u: AuthUser) => {
    setEditingId(u.id);
    setEditForm({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      schoolId: u.schoolId || '',
      isActive: u.isActive ?? true,
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setSavingEdit(true);
    try {
      await apiFetch(`/admin/users/${editingId}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: editForm.name,
          email: editForm.email,
          password: editForm.password || undefined,
          role: editForm.role,
          schoolId: editForm.role === 'GURU_UKS' ? editForm.schoolId || null : null,
          isActive: editForm.isActive,
        }),
      });
      setEditingId(null);
      await loadData();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (u: AuthUser) => {
    if (!confirm(`Hapus akun ${u.name} (${u.email})?`)) return;
    try {
      await apiFetch(`/admin/users/${u.id}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">Manajemen Akun Pengguna</h2>
        <p className="text-sm text-slate-500">
          Tambah, ubah peran (Role), aktif/nonaktifkan, atau reset password akun Administrator, Nakes, dan Guru UKS.
        </p>
      </div>

      {/* Form Tambah Akun */}
      <Card>
        <CardHeader>
          <CardTitle>Tambah Akun Baru</CardTitle>
          <CardDescription>Pilih role yang sesuai. Untuk Guru UKS, wajib memilih sekolah binaan.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <Label>Nama Lengkap *</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Contoh: Ns. Budi Santoso"
              />
            </div>
            <div>
              <Label>Alamat Email *</Label>
              <Input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="nama@pantas.id"
              />
            </div>
            <div>
              <Label>Kata Sandi *</Label>
              <Input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimal 6 karakter"
              />
            </div>
            <div>
              <Label>Role / Hak Akses *</Label>
              <Select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
              >
                <option value="NAKES">Tenaga Kesehatan (NAKES)</option>
                <option value="GURU_UKS">Guru UKS (GURU_UKS)</option>
                <option value="ADMIN">Administrator (ADMIN)</option>
              </Select>
            </div>
            {form.role === 'GURU_UKS' && (
              <div className="md:col-span-2">
                <Label>Sekolah Binaan *</Label>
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
            )}
            <div className="md:col-span-3">
              <Button type="submit">
                <Plus className="h-4 w-4" />
                Buat Akun
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Tabel Daftar Akun */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Daftar Akun ({users.length})</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="w-44"
            >
              <option value="">Semua Role</option>
              <option value="ADMIN">Administrator</option>
              <option value="NAKES">Nakes</option>
              <option value="GURU_UKS">Guru UKS</option>
            </Select>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadData()}
              placeholder="Cari nama / email..."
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
                  <th className="py-3 pr-4">Email</th>
                  <th className="py-3 pr-4">Role</th>
                  <th className="py-3 pr-4">Sekolah</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-teal-50/30">
                    <td className="py-3 pr-4 font-bold text-slate-900">{u.name}</td>
                    <td className="py-3 pr-4 text-xs text-slate-600">{u.email}</td>
                    <td className="py-3 pr-4">
                      <Badge
                        tone={u.role === 'ADMIN' ? 'blue' : u.role === 'NAKES' ? 'teal' : 'amber'}
                      >
                        {ROLE_LABELS[u.role]}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-700">{u.school?.name || '-'}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={u.isActive ? 'green' : 'red'}>
                        {u.isActive ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setViewingUser(u)}
                          className="text-sky-700 hover:bg-sky-50"
                          title="Lihat detail akun"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEdit(u)}
                          className="text-teal-700 hover:bg-teal-50"
                          title="Edit akun"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(u)}
                          className="text-rose-600 hover:bg-rose-50"
                          title="Hapus akun"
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

      {/* Modal View Akun */}
      {viewingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl border border-teal-100 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-extrabold text-slate-900">Detail Akun Pengguna</h3>
              <button
                type="button"
                onClick={() => setViewingUser(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2 rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Nama Lengkap</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">{viewingUser.name}</p>
              </div>
              <div className="col-span-2 rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Email</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">{viewingUser.email}</p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Role</p>
                <p className="mt-0.5 text-sm font-bold text-teal-800">
                  {ROLE_LABELS[viewingUser.role]}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Status</p>
                <p className="mt-0.5 text-sm font-bold text-emerald-700">
                  {viewingUser.isActive ? 'Aktif' : 'Nonaktif'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Sekolah</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {viewingUser.school?.name || '-'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-slate-500">Dibuat Pada</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {formatDateId(viewingUser.createdAt)}
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <Button variant="outline" onClick={() => setViewingUser(null)}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Akun */}
      {editingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-lg rounded-2xl border border-teal-100 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-extrabold text-slate-900">Edit Akun Pengguna</h3>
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
                <Label>Nama Lengkap *</Label>
                <Input
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Email *</Label>
                <Input
                  type="email"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                />
              </div>
              <div>
                <Label>Role *</Label>
                <Select
                  value={editForm.role}
                  onChange={(e) => setEditForm({ ...editForm, role: e.target.value as Role })}
                >
                  <option value="ADMIN">Administrator</option>
                  <option value="NAKES">Tenaga Kesehatan</option>
                  <option value="GURU_UKS">Guru UKS</option>
                </Select>
              </div>
              <div>
                <Label>Status Akun *</Label>
                <Select
                  value={editForm.isActive ? 'true' : 'false'}
                  onChange={(e) =>
                    setEditForm({ ...editForm, isActive: e.target.value === 'true' })
                  }
                >
                  <option value="true">Aktif</option>
                  <option value="false">Nonaktif (Blokir Login)</option>
                </Select>
              </div>
              {editForm.role === 'GURU_UKS' && (
                <div className="sm:col-span-2">
                  <Label>Sekolah Binaan *</Label>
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
              )}
              <div className="sm:col-span-2">
                <Label>Reset Password (Kosongkan jika tidak ingin mengubah)</Label>
                <Input
                  type="password"
                  value={editForm.password}
                  onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                  placeholder="Password baru minimal 6 karakter"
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
