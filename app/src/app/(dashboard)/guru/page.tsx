'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Users, Stethoscope } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { Screening } from '@/types';
import { formatDateId } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge, getTriageTone } from '@/components/ui/badge';

interface GuruSummary {
  totals: {
    students: number;
    screenings: number;
    referrals: number;
    ttdSubmitted: number;
  };
  referralList: Screening[];
  recentScreenings: Screening[];
}

export default function GuruDashboardPage() {
  const [summary, setSummary] = useState<GuruSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<GuruSummary>('/screenings/dashboard-summary')
      .then(setSummary)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-sm font-semibold text-teal-700">Memuat feedback skrining sekolah...</p>;
  }

  if (!summary) {
    return <p className="text-sm text-rose-600">Gagal memuat data sekolah.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Siswa Terdaftar</p>
              <p className="text-2xl font-extrabold text-slate-900">{summary.totals.students}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Stethoscope className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Total Skrining</p>
              <p className="text-2xl font-extrabold text-slate-900">{summary.totals.screenings}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-700">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Siswa Perlu Rujukan</p>
              <p className="text-2xl font-extrabold text-rose-700">{summary.totals.referrals}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Siswa Perlu Rujukan */}
      <Card className="border-rose-100">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-rose-800">
            <AlertTriangle className="h-5 w-5 text-rose-600" />
            Siswa Memerlukan Tindak Lanjut / Rujukan Puskesmas
          </CardTitle>
          <CardDescription>
            Mohon sampaikan informasi ini kepada orang tua siswa agar segera memeriksakan ke Puskesmas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {summary.referralList.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              Semua siswa dalam kondisi baik, tidak ada rujukan aktif saat ini.
            </div>
          ) : (
            <div className="space-y-3">
              {summary.referralList.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-100 bg-rose-50/40 p-4"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      {s.student?.name}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        (Kelas {s.student?.className})
                      </span>
                    </p>
                    <p className="text-xs text-rose-700">{s.referralNote || 'Perlu pemeriksaan lanjutan'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="red">{s.triageStatus}</Badge>
                    <span className="text-xs text-slate-500">{formatDateId(s.examinedAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Hasil Skrining Terbaru */}
      <Card>
        <CardHeader>
          <CardTitle>Feedback Hasil Skrining Terbaru</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-teal-100 text-xs uppercase text-slate-500">
                  <th className="py-3 pr-4">Tanggal</th>
                  <th className="py-3 pr-4">Nama Siswa</th>
                  <th className="py-3 pr-4">Status Gizi</th>
                  <th className="py-3 pr-4">Anemia</th>
                  <th className="py-3">Triase</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.recentScreenings.map((s) => (
                  <tr key={s.id} className="hover:bg-teal-50/30">
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {formatDateId(s.examinedAt)}
                    </td>
                    <td className="py-3 pr-4 font-bold text-slate-900">
                      {s.student?.name}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        ({s.student?.className})
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-xs font-medium">{s.nutritionStatus}</td>
                    <td className="py-3 pr-4">
                      {s.anemiaStatus ? (
                        <Badge tone={getTriageTone(s.anemiaStatus)}>{s.anemiaStatus}</Badge>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="py-3">
                      <Badge tone={getTriageTone(s.triageStatus)}>{s.triageStatus}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
