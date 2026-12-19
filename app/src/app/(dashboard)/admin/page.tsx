'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  UserCog,
  Users,
  School,
  Stethoscope,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface AdminOverview {
  users: {
    total: number;
    admin: number;
    nakes: number;
    guru: number;
    active: number;
    inactive: number;
  };
  system: {
    schools: number;
    students: number;
    screenings: number;
  };
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<AdminOverview>('/admin/overview')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-sm font-semibold text-teal-700">Memuat ringkasan administrator...</p>;
  }

  if (!data) {
    return <p className="text-sm text-rose-600">Gagal memuat data kontrol administrator.</p>;
  }

  const kpis = [
    { label: 'Total Akun Pengguna', value: data.users.total, icon: UserCog, color: 'bg-teal-50 text-teal-700' },
    { label: 'Akun Aktif', value: data.users.active, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-700' },
    { label: 'Total Sekolah Binaan', value: data.system.schools, icon: School, color: 'bg-sky-50 text-sky-700' },
    { label: 'Total Siswa', value: data.system.students, icon: Users, color: 'bg-indigo-50 text-indigo-700' },
    { label: 'Total Skrining', value: data.system.screenings, icon: Stethoscope, color: 'bg-amber-50 text-amber-700' },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-emerald-800 via-teal-700 to-emerald-600 p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge tone="green" className="mb-2 border-white/20 bg-white/15 text-white">
              Super Administrator
            </Badge>
            <h2 className="text-2xl font-extrabold">Pusat Kontrol Administrator PANTAS</h2>
            <p className="mt-1 text-sm text-emerald-50">
              Kelola seluruh akun pengguna (Admin, Nakes, Guru UKS) dan atur hak akses RBAC secara terpusat.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-full bg-white/15 px-3.5 py-1.5">Admin: {data.users.admin}</span>
            <span className="rounded-full bg-white/15 px-3.5 py-1.5">Nakes: {data.users.nakes}</span>
            <span className="rounded-full bg-white/15 px-3.5 py-1.5">Guru UKS: {data.users.guru}</span>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpis.map((c) => (
          <Card key={c.label}>
            <CardContent className="flex items-center gap-4 p-5">
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${c.color}`}>
                <c.icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">{c.label}</p>
                <p className="text-2xl font-extrabold text-slate-900">{c.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Control Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="transition hover:shadow-md">
          <CardHeader>
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <UserCog className="h-6 w-6" />
            </div>
            <CardTitle>Manajemen Akun Pengguna</CardTitle>
            <CardDescription>
              Buat akun Nakes baru, atur akun Guru UKS per sekolah, nonaktifkan akun, atau reset kata sandi.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:from-emerald-700 hover:to-teal-600"
            >
              Kelola Akun Pengguna
              <ArrowRight className="h-4 w-4" />
            </Link>
          </CardContent>
        </Card>

        <Card className="transition hover:shadow-md">
          <CardHeader>
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <CardTitle>Pengaturan RBAC (Hak Akses Role)</CardTitle>
            <CardDescription>
              Atur izin Lihat, Tambah, Edit, dan Hapus untuk setiap modul bagi role Nakes maupun Guru UKS.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/rbac"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:from-emerald-700 hover:to-teal-600"
            >
              Atur Matriks RBAC
              <ArrowRight className="h-4 w-4" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
