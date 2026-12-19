'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Pill, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { ParentRaporResponse } from '@/types';
import { HealthReportPdf } from '@/components/pdf/HealthReportPdf';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';

export default function RaporDetailPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token;

  const [data, setData] = useState<ParentRaporResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [checkinDate, setCheckinDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [checkinNotes, setCheckinNotes] = useState('');
  const [submittingTtd, setSubmittingTtd] = useState(false);
  const [ttdSuccess, setTtdSuccess] = useState('');

  const loadRapor = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiFetch<ParentRaporResponse>(`/parent-portal/rapor/${token}`, {
        auth: false,
      });
      setData(res);
    } catch (err) {
      setError((err as Error).message || 'Gagal memuat rapor');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRapor();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleTtdCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSubmittingTtd(true);
    setTtdSuccess('');
    try {
      const res = await apiFetch<{ message: string }>(`/parent-portal/rapor/${token}/ttd-checkin`, {
        method: 'POST',
        auth: false,
        body: JSON.stringify({ date: checkinDate, notes: checkinNotes }),
      });
      setTtdSuccess(res.message);
      setCheckinNotes('');
      await loadRapor();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setSubmittingTtd(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6fbf9] p-6">
        <p className="text-sm font-semibold text-teal-700">Memuat Rapor Kesehatan Siswa...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f6fbf9] p-6 text-center">
        <p className="text-base font-bold text-rose-600">{error || 'Rapor tidak ditemukan'}</p>
        <Link href="/cek-rapor">
          <Button>Kembali ke Cek Rapor</Button>
        </Link>
      </div>
    );
  }

  const isRematri =
    data.student.gender === 'P' && ['SMP', 'SMA_SMK'].includes(data.student.school.level);

  return (
    <div className="min-h-screen bg-[#f6fbf9] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="no-print flex items-center justify-between">
          <Link
            href="/cek-rapor"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Cek Siswa Lain
          </Link>
        </div>

        <HealthReportPdf data={data} />

        {/* Check-in TTD Mandiri oleh Orang Tua (khusus Rematri SMP/SMA) */}
        {isRematri && (
          <Card className="no-print border-rose-100 bg-gradient-to-br from-white to-rose-50/40">
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                  <Pill className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle>Check-in Mandiri Tablet Tambah Darah (TTD)</CardTitle>
                  <CardDescription>
                    Laporkan jika ananda telah minum TTD di rumah (misalnya saat hari libur sekolah).
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {ttdSuccess && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  {ttdSuccess}
                </div>
              )}

              <form onSubmit={handleTtdCheckin} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="ttd-date">Tanggal Minum TTD</Label>
                  <Input
                    id="ttd-date"
                    type="date"
                    required
                    value={checkinDate}
                    onChange={(e) => setCheckinDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="ttd-notes">Catatan Orang Tua (Opsional)</Label>
                  <Input
                    id="ttd-notes"
                    value={checkinNotes}
                    onChange={(e) => setCheckinNotes(e.target.value)}
                    placeholder="Contoh: Diminum setelah makan siang"
                  />
                </div>
                <div className="flex items-end">
                  <Button type="submit" className="w-full" disabled={submittingTtd}>
                    {submittingTtd ? 'Menyimpan...' : 'Konfirmasi Sudah Minum TTD'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
