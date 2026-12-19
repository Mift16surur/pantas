'use client';

import { useEffect, useState } from 'react';
import { Save, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { RolePermission } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function AdminRbacPage() {
  const [permissions, setPermissions] = useState<RolePermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    apiFetch<RolePermission[]>('/admin/permissions')
      .then(setPermissions)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const toggle = (
    id: string,
    field: 'canView' | 'canCreate' | 'canEdit' | 'canDelete'
  ) => {
    setSavedMsg('');
    setPermissions((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const nextVal = !p[field];
        // Jika Lihat dimatikan, otomatis matikan Tambah/Edit/Hapus juga
        if (field === 'canView' && !nextVal) {
          return { ...p, canView: false, canCreate: false, canEdit: false, canDelete: false };
        }
        // Jika Tambah/Edit/Hapus dinyalakan, otomatis nyalakan Lihat juga
        if (field !== 'canView' && nextVal) {
          return { ...p, [field]: true, canView: true };
        }
        return { ...p, [field]: nextVal };
      })
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedMsg('');
    try {
      const res = await apiFetch<{ message: string; permissions: RolePermission[] }>(
        '/admin/permissions',
        {
          method: 'PUT',
          body: JSON.stringify({
            permissions: permissions.map((p) => ({
              id: p.id,
              canView: p.canView,
              canCreate: p.canCreate,
              canEdit: p.canEdit,
              canDelete: p.canDelete,
            })),
          }),
        }
      );
      setPermissions(res.permissions);
      setSavedMsg(res.message);
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const nakesPerms = permissions.filter((p) => p.role === 'NAKES');
  const guruPerms = permissions.filter((p) => p.role === 'GURU_UKS');

  const renderTable = (title: string, desc: string, badgeText: string, rows: RolePermission[]) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-teal-600" />
            {title}
          </CardTitle>
          <CardDescription>{desc}</CardDescription>
        </div>
        <Badge tone="teal">{badgeText}</Badge>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-teal-100 text-xs uppercase text-slate-500">
                <th className="py-3 pr-4">Modul / Fitur</th>
                <th className="py-3 text-center">Lihat (View)</th>
                <th className="py-3 text-center">Tambah (Create)</th>
                <th className="py-3 text-center">Edit</th>
                <th className="py-3 text-center">Hapus (Delete)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-teal-50/30">
                  <td className="py-3 pr-4">
                    <p className="font-bold text-slate-900">{p.moduleName}</p>
                    <p className="font-mono text-[11px] text-slate-400">{p.moduleKey}</p>
                  </td>
                  {(['canView', 'canCreate', 'canEdit', 'canDelete'] as const).map((field) => (
                    <td key={field} className="py-3 text-center">
                      <input
                        type="checkbox"
                        checked={p[field]}
                        onChange={() => toggle(p.id, field)}
                        className="h-4 w-4 cursor-pointer rounded accent-emerald-600"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            Pengaturan RBAC (Role-Based Access Control)
          </h2>
          <p className="text-sm text-slate-500">
            Kontrol hak akses setiap peran. Menu yang hak <strong>Lihat (View)</strong>-nya dimatikan
            akan otomatis disembunyikan dari sidebar pengguna tersebut.
          </p>
        </div>
        <Button onClick={handleSave} disabled={saving || loading}>
          <Save className="h-4 w-4" />
          {saving ? 'Menyimpan...' : 'Simpan Pengaturan RBAC'}
        </Button>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {savedMsg}
        </div>
      )}

      {loading ? (
        <p className="text-sm font-semibold text-teal-700">Memuat matriks RBAC...</p>
      ) : (
        <div className="space-y-6">
          {renderTable(
            'Hak Akses Role: Tenaga Kesehatan (NAKES)',
            'Bidan / Perawat Puskesmas yang melakukan skrining & manajemen sekolah binaan.',
            'NAKES',
            nakesPerms
          )}
          {renderTable(
            'Hak Akses Role: Guru UKS (GURU_UKS)',
            'Guru UKS di masing-masing sekolah (data otomatis dibatasi hanya sekolahnya sendiri).',
            'GURU_UKS',
            guruPerms
          )}
        </div>
      )}
    </div>
  );
}
