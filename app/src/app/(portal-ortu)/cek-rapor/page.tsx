'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Search, ArrowLeft, ShieldCheck } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';

export default function CekRaporPage() {
  const router = useRouter();
  const [nik, setNik] = useState('');
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string }>('/parent-portal/verify', {
        method: 'POST',
        auth: false,
        body: JSON.stringify({ nik, name, birthDate }),
      });
      router.push(`/rapor/${res.token}`);
    } catch (err) {
      setError((err as Error).message || 'Data siswa tidak ditemukan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-100/60 via-[#f6fbf9] to-amber-50/40 p-4">
      <div className="mb-6 w-full max-w-lg">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Beranda
        </Link>
      </div>

      <Card className="w-full max-w-lg border-teal-100 shadow-xl shadow-teal-900/5">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-24 w-24 items-center justify-center rounded-2xl border border-teal-100/80 bg-white p-2 shadow-sm">
            <img
              src="/logo-pantas.png"
              alt="Logo PANTAS"
              className="h-full w-full object-contain"
            />
          </div>
          <CardTitle className="text-2xl font-extrabold text-teal-950">
            Portal Orang Tua PANTAS
          </CardTitle>
          <CardDescription>
            Masukkan identitas siswa untuk melihat Rapor Kesehatan, Grafik Z-Score, dan Check-in TTD.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleVerify} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
                {error}
              </div>
            )}

            <div>
              <Label htmlFor="nik">NIK Siswa (16 Digit)</Label>
              <Input
                id="nik"
                required
                value={nik}
                onChange={(e) => setNik(e.target.value)}
                placeholder="Contoh: 3201010101120004"
              />
            </div>

            <div>
              <Label htmlFor="name">Nama Lengkap Siswa</Label>
              <Input
                id="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Nadia Azzahra Putri"
              />
            </div>

            <div>
              <Label htmlFor="birthDate">Tanggal Lahir Siswa</Label>
              <Input
                id="birthDate"
                type="date"
                required
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
              />
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              <Search className="h-4 w-4" />
              {loading ? 'Mencari Rapor...' : 'Lihat Rapor Kesehatan'}
            </Button>
          </form>

          <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-teal-50/70 p-3.5 text-xs text-teal-900">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            <div>
              Data rapor dilindungi verifikasi 3 lapis (NIK, Nama, Tanggal Lahir). Contoh data uji:
              <span className="font-semibold"> 3201010101120004 / Nadia Azzahra Putri / 2012-08-17</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
