'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Lock,
  Mail,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
} from 'lucide-react';
import { apiFetch, setStoredAuth } from '@/lib/api';
import type { AuthUser } from '@/types';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';

const PANTAS_ACRONYM = [
  { letter: 'P', text: 'Pemantauan Kesehatan Berkala' },
  { letter: 'A', text: 'Analisis Z-Score WHO Otomatis' },
  { letter: 'N', text: 'Nakes & Guru UKS Terintegrasi' },
  { letter: 'T', text: 'Tablet Tambah Darah & Obat Cacing' },
  { letter: 'A', text: 'Aturan Triase & Rujukan Dinamis' },
  { letter: 'S', text: 'Satu Rapor Digital Orang Tua' },
];

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@pantas.id', pass: 'admin123' },
  { label: 'Nakes', email: 'nakes@pantas.id', pass: 'pantas123' },
  { label: 'Guru SMP', email: 'guru.smp@pantas.id', pass: 'pantas123' },
  { label: 'Guru TK', email: 'guru.tk@pantas.id', pass: 'pantas123' },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedDemo, setSelectedDemo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleQuickFill = (acc: (typeof DEMO_ACCOUNTS)[number]) => {
    setEmail(acc.email);
    setPassword(acc.pass);
    setSelectedDemo(acc.email);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/auth/login', {
        method: 'POST',
        auth: false,
        body: JSON.stringify({ email, password }),
      });
      setStoredAuth(res.token, res.user);
      const target =
        res.user.role === 'ADMIN'
          ? '/admin'
          : res.user.role === 'NAKES'
          ? '/nakes'
          : '/guru';
      router.push(target);
    } catch (err) {
      setError((err as Error).message || 'Gagal login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f1f6f4] p-4 sm:p-6">
      <div className="mb-3 flex w-full max-w-5xl items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Beranda
        </Link>
        <Link
          href="/cek-rapor"
          className="text-sm font-semibold text-teal-700 hover:text-teal-900"
        >
          Portal Orang Tua →
        </Link>
      </div>

      {/* Main Split Card */}
      <div className="grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-3xl bg-white shadow-[0_20px_60px_-15px_rgba(13,148,136,0.22)] lg:grid-cols-2">
        {/* Left Panel - Green Theme */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-950 via-teal-800 to-emerald-600 p-8 text-white sm:p-10">
          {/* Subtle dot pattern */}
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.5) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          />

          <div className="relative z-10 flex flex-col items-center text-center">
            {/* Top Pill */}
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold text-emerald-50 backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              Pantau Anak Tumbuh Aktif Sehat
            </div>

            {/* White Logo Box */}
            <div className="mb-3.5 flex h-20 w-20 items-center justify-center rounded-2xl bg-white p-2.5 shadow-lg">
              <img
                src="/logo-icon.png"
                alt="Logo PANTAS"
                className="h-full w-full object-contain"
              />
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white">PANTAS</h1>

            {/* Glassmorphic Acronym Card */}
            <div className="mt-7 w-full rounded-2xl border border-white/15 bg-white/10 p-5 text-left shadow-inner backdrop-blur-md">
              <ul className="space-y-3">
                {PANTAS_ACRONYM.map((item, idx) => (
                  <li key={`${item.letter}-${idx}`} className="flex items-center gap-3.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-extrabold text-teal-800 shadow-xs">
                      {item.letter}
                    </span>
                    <span className="text-sm font-medium text-emerald-50">
                      — {item.text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="relative z-10 mt-8 text-center text-xs text-emerald-100/80">
            © 2026 PANTAS • Puskesmas &amp; UKS Terpadu
          </p>
        </div>

        {/* Right Panel - Login Form */}
        <div className="flex flex-col justify-center bg-white p-8 sm:p-12">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-7 text-center">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Masuk ke Workspace
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Pantau Tumbuh Kembang &amp; Kesehatan Siswa Lebih Cepat.
              </p>
              <p className="text-xs text-slate-400">
                Catat, Evaluasi, dan Tindak Lanjuti Tanpa Terlewat.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
                  {error}
                </div>
              )}

              <div>
                <Label htmlFor="email" className="text-slate-600">
                  Alamat Email
                </Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nakes@pantas.id"
                    className="h-11 rounded-xl border-slate-200 pl-10"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="password" className="text-slate-600">
                  Kata Sandi
                </Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••"
                    className="h-11 rounded-xl border-slate-200 pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button type="submit" className="mt-2 h-11 w-full text-sm font-bold" disabled={loading}>
                {loading ? 'Memproses...' : 'Masuk Sekarang'}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </Button>
            </form>

            {/* Quick Fill Demo Accounts */}
            <div className="mt-7 border-t border-slate-100 pt-5 text-center">
              <p className="mb-3 text-xs font-medium text-slate-400">Isi Cepat Akun Demo</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {DEMO_ACCOUNTS.map((acc) => {
                  const active = selectedDemo === acc.email;
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => handleQuickFill(acc)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'border-teal-500 bg-teal-50 text-teal-800 shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-800'
                      }`}
                    >
                      {active && <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />}
                      {acc.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 text-[11px] text-slate-400">
                {selectedDemo || 'admin@pantas.id'} • pass:{' '}
                {selectedDemo === 'admin@pantas.id' || !selectedDemo ? 'admin123' : 'pantas123'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
