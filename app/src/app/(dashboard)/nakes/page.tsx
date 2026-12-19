'use client';

import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { School, Users, Stethoscope, AlertTriangle, Pill } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { Screening } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge, getTriageTone } from '@/components/ui/badge';
import { formatDateId } from '@/lib/utils';

interface DashboardSummary {
  totals: {
    schools: number;
    students: number;
    screenings: number;
    referrals: number;
    ttdActivities: number;
    ttdSubmitted: number;
  };
  nutritionBreakdown: Array<{ name: string; value: number }>;
  triageBreakdown: Array<{ name: string; value: number }>;
  anemiaBreakdown: Array<{ name: string; value: number }>;
  referralList: Screening[];
  recentScreenings: Screening[];
}

const PIE_COLORS = ['#10b981', '#f59e0b', '#e11d48', '#6366f1'];

export default function NakesDashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<DashboardSummary>('/screenings/dashboard-summary')
      .then(setSummary)
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-sm font-semibold text-teal-700">Memuat ringkasan dashboard...</p>;
  }

  if (!summary) {
    return <p className="text-sm text-rose-600">Gagal memuat data ringkasan.</p>;
  }

  const statCards = [
    {
      label: 'Total Sekolah Binaan',
      value: summary.totals.schools,
      icon: School,
      color: 'bg-teal-50 text-teal-700',
    },
    {
      label: 'Total Siswa Terdaftar',
      value: summary.totals.students,
      icon: Users,
      color: 'bg-indigo-50 text-indigo-700',
    },
    {
      label: 'Total Skrining Tercatat',
      value: summary.totals.screenings,
      icon: Stethoscope,
      color: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Perlu Rujukan Puskesmas',
      value: summary.totals.referrals,
      icon: AlertTriangle,
      color: 'bg-rose-50 text-rose-700',
    },
    {
      label: 'Laporan TTD Terkirim (≥3 Foto)',
      value: `${summary.totals.ttdSubmitted}/${summary.totals.ttdActivities}`,
      icon: Pill,
      color: 'bg-amber-50 text-amber-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {statCards.map((c) => (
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

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Distribusi Status Gizi (Z-Score WHO)</CardTitle>
            <CardDescription>Berdasarkan 100 pemeriksaan skrining terakhir</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.nutritionBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2f0ec" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" name="Jumlah Siswa" fill="#0d9488" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Proporsi Status Triase Kesehatan</CardTitle>
            <CardDescription>Klasifikasi otomatis berdasarkan Master Aturan Dinamis</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={summary.triageBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={88}
                  label
                >
                  {summary.triageBreakdown.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Daftar Siswa Perlu Rujukan */}
      <Card>
        <CardHeader>
          <CardTitle>Siswa Membutuhkan Rujukan Puskesmas</CardTitle>
          <CardDescription>
            Prioritas tindak lanjut dari hasil evaluasi aturan Anemia, Tensi, dan Z-Score
          </CardDescription>
        </CardHeader>
        <CardContent>
          {summary.referralList.length === 0 ? (
            <p className="rounded-xl bg-emerald-50/70 p-4 text-sm font-medium text-emerald-800">
              Tidak ada siswa dengan status rujukan saat ini.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-teal-100 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-4">Siswa</th>
                    <th className="py-3 pr-4">Sekolah</th>
                    <th className="py-3 pr-4">Tanggal</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3">Catatan Rujukan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.referralList.map((s) => (
                    <tr key={s.id} className="hover:bg-teal-50/30">
                      <td className="py-3 pr-4 font-bold text-slate-900">
                        {s.student?.name}
                        <p className="text-xs font-normal text-slate-500">Kelas {s.student?.className}</p>
                      </td>
                      <td className="py-3 pr-4 text-slate-700">{s.student?.school?.name}</td>
                      <td className="py-3 pr-4 text-slate-600">{formatDateId(s.examinedAt)}</td>
                      <td className="py-3 pr-4">
                        <Badge tone={getTriageTone(s.triageStatus)}>{s.triageStatus}</Badge>
                      </td>
                      <td className="py-3 text-xs text-rose-700">{s.referralNote || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
