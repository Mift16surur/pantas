'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  Camera,
  CheckCircle2,
  AlertCircle,
  Building2,
  ExternalLink,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import type { PuskesmasProfile } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';

export default function AdminPuskesmasPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [notif, setNotif] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);

  const showNotif = (type: 'success' | 'error', message: string) => {
    setNotif({ type, message });
    setTimeout(() => {
      setNotif((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const [form, setForm] = useState<PuskesmasProfile>({
    id: 'default',
    puskesmasName: '',
    tagline: '',
    address: '',
    phone: '',
    leaderName: '',
    leaderTitle: '',
    leaderPhotoUrl: null,
    welcomeMessage: '',
    vision: '',
    missionsJson: [''],
  });

  useEffect(() => {
    apiFetch<PuskesmasProfile>('/puskesmas/profile', { auth: false })
      .then((data) => {
        setForm({
          ...data,
          tagline: data.tagline || '',
          address: data.address || '',
          phone: data.phone || '',
          missionsJson: Array.isArray(data.missionsJson) && data.missionsJson.length > 0
            ? data.missionsJson
            : [''],
        });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotif(null);
    try {
      const cleanedMissions = form.missionsJson.map((m) => m.trim()).filter(Boolean);
      const res = await apiFetch<{ message: string; profile: PuskesmasProfile }>('/puskesmas/profile', {
        method: 'PUT',
        body: JSON.stringify({
          puskesmasName: form.puskesmasName,
          tagline: form.tagline || null,
          address: form.address || null,
          phone: form.phone || null,
          leaderName: form.leaderName,
          leaderTitle: form.leaderTitle,
          leaderPhotoUrl: form.leaderPhotoUrl || null,
          welcomeMessage: form.welcomeMessage,
          vision: form.vision,
          missionsJson: cleanedMissions,
        }),
      });
      setForm({
        ...res.profile,
        tagline: res.profile.tagline || '',
        address: res.profile.address || '',
        phone: res.profile.phone || '',
        missionsJson: Array.isArray(res.profile.missionsJson) ? res.profile.missionsJson : [''],
      });
      showNotif('success', res.message || 'Profil Puskesmas berhasil disimpan!');
    } catch (err) {
      showNotif('error', (err as Error).message || 'Gagal menyimpan profil Puskesmas.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setNotif(null);
    try {
      const fd = new FormData();
      fd.append('photo', file);
      const res = await apiFetch<{ message: string; photoUrl: string }>('/puskesmas/profile/photo', {
        method: 'POST',
        body: fd,
      });
      setForm((prev) => ({ ...prev, leaderPhotoUrl: res.photoUrl }));
      showNotif('success', res.message || 'Foto pimpinan berhasil diunggah!');
    } catch (err) {
      showNotif('error', (err as Error).message || 'Gagal mengunggah foto pimpinan.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const updateMission = (idx: number, val: string) => {
    setForm((prev) => ({
      ...prev,
      missionsJson: prev.missionsJson.map((m, i) => (i === idx ? val : m)),
    }));
  };

  const addMission = () => {
    setForm((prev) => ({ ...prev, missionsJson: [...prev.missionsJson, ''] }));
  };

  const removeMission = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      missionsJson: prev.missionsJson.filter((_, i) => i !== idx),
    }));
  };

  if (loading) {
    return <p className="text-sm font-semibold text-teal-700">Memuat profil Puskesmas...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            Profil Puskesmas, Sambutan &amp; Visi-Misi
          </h2>
          <p className="text-sm text-slate-500">
            Konten di bawah ini tampil secara langsung pada halaman Beranda publik PANTAS.
          </p>
        </div>
        <Link
          href="/"
          target="_blank"
          className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-white px-4 py-2 text-xs font-bold text-teal-800 shadow-xs transition hover:bg-teal-50"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Lihat Halaman Beranda
        </Link>
      </div>

      {notif && (
        <div
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold ${
            notif.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {notif.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{notif.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotif(null)}
            className="rounded-lg p-1 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Identitas Puskesmas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-teal-600" />
              Identitas Puskesmas
            </CardTitle>
            <CardDescription>Informasi instansi penyelenggara program UKS PANTAS.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <Label>Nama Puskesmas *</Label>
              <Input
                required
                value={form.puskesmasName}
                onChange={(e) => setForm({ ...form, puskesmasName: e.target.value })}
                placeholder="Contoh: UPTD Puskesmas Sukamaju"
              />
            </div>
            <div>
              <Label>Motto / Tagline Puskesmas</Label>
              <Input
                value={form.tagline || ''}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                placeholder="Melayani Sepenuh Hati untuk Generasi Sehat"
              />
            </div>
            <div>
              <Label>Alamat Puskesmas</Label>
              <Input
                value={form.address || ''}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Jl. Kesehatan Raya No. 1"
              />
            </div>
            <div>
              <Label>Nomor Telepon / Kontak</Label>
              <Input
                value={form.phone || ''}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="(021) 555-0199"
              />
            </div>
          </CardContent>
        </Card>

        {/* Sambutan Kepala Puskesmas / Bidan / Perawat */}
        <Card>
          <CardHeader>
            <CardTitle>Sambutan Pimpinan / PJ UKS</CardTitle>
            <CardDescription>
              Dapat diisi oleh Kepala Puskesmas, Bidan Koordinator, atau Perawat PJ UKS.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-teal-100 bg-teal-50/40 p-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-white bg-gradient-to-br from-emerald-600 to-teal-500 text-xl font-extrabold text-white shadow-md">
                {form.leaderPhotoUrl ? (
                  <img
                    src={form.leaderPhotoUrl}
                    alt={form.leaderName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  form.leaderName.trim().charAt(0).toUpperCase() || 'P'
                )}
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-bold text-slate-900">Foto Pimpinan / PJ UKS</p>
                <p className="text-xs text-slate-500">
                  Format JPG/PNG/WEBP, disarankan foto formal ukuran persegi.
                </p>
                <input
                  ref={photoRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleUploadPhoto}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingPhoto}
                  onClick={() => photoRef.current?.click()}
                >
                  <Camera className="h-4 w-4" />
                  {uploadingPhoto ? 'Mengunggah...' : 'Unggah / Ganti Foto'}
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Label>Nama Lengkap &amp; Gelar *</Label>
                <Input
                  required
                  value={form.leaderName}
                  onChange={(e) => setForm({ ...form, leaderName: e.target.value })}
                  placeholder="dr. Ratna Dewi Kusuma, M.K.M"
                />
              </div>
              <div>
                <Label>Jabatan *</Label>
                <Input
                  required
                  value={form.leaderTitle}
                  onChange={(e) => setForm({ ...form, leaderTitle: e.target.value })}
                  placeholder="Kepala UPTD Puskesmas / Bidan PJ UKS"
                />
              </div>
            </div>

            <div>
              <Label>Kata Sambutan *</Label>
              <Textarea
                required
                rows={4}
                value={form.welcomeMessage}
                onChange={(e) => setForm({ ...form, welcomeMessage: e.target.value })}
                placeholder="Tulis kata sambutan singkat..."
              />
            </div>
          </CardContent>
        </Card>

        {/* Visi & Misi */}
        <Card>
          <CardHeader>
            <CardTitle>Visi &amp; Misi Program Kesehatan Anak Sekolah</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Visi *</Label>
              <Textarea
                required
                rows={2}
                value={form.vision}
                onChange={(e) => setForm({ ...form, vision: e.target.value })}
                placeholder="Tulis visi Puskesmas / program UKS..."
              />
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <Label className="mb-0">Daftar Misi *</Label>
                <Button type="button" variant="secondary" size="sm" onClick={addMission}>
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Poin Misi
                </Button>
              </div>
              {form.missionsJson.map((mission, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-xs font-extrabold text-teal-800">
                    {idx + 1}
                  </span>
                  <Input
                    required
                    value={mission}
                    onChange={(e) => updateMission(idx, e.target.value)}
                    placeholder={`Poin misi ke-${idx + 1}...`}
                  />
                  {form.missionsJson.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeMission(idx)}
                      className="text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center justify-end gap-3">
          {notif && (
            <div
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold ${
                notif.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              {notif.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <AlertCircle className="h-4 w-4 text-rose-600" />
              )}
              {notif.message}
            </div>
          )}
          <Button type="submit" size="lg" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Menyimpan...' : 'Simpan Profil Puskesmas'}
          </Button>
        </div>
      </form>

      {/* Floating Toast Notification */}
      {notif && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex max-w-md items-center gap-3 rounded-2xl border px-4 py-3.5 shadow-2xl transition-all ${
            notif.type === 'success'
              ? 'border-emerald-300 bg-emerald-600 text-white'
              : 'border-rose-300 bg-rose-600 text-white'
          }`}
        >
          {notif.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0" />
          )}
          <p className="text-sm font-bold">{notif.message}</p>
          <button
            type="button"
            onClick={() => setNotif(null)}
            className="ml-1 rounded-lg p-1 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
