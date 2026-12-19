'use client';

import { useEffect, useState } from 'react';
import { Plus, Save, CheckCircle2, Clock } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { Student, TtdActivity, TtdStatus } from '@/types';
import { formatDateId } from '@/lib/utils';
import { TtdPhotoUploader } from '@/components/upload/TtdPhotoUploader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

export default function GuruTtdPage() {
  const [activities, setActivities] = useState<TtdActivity[]>([]);
  const [femaleStudents, setFemaleStudents] = useState<Student[]>([]);
  const [selectedActivityId, setSelectedActivityId] = useState<string>('');
  const [checklist, setChecklist] = useState<Record<string, TtdStatus>>({});
  const [uploading, setUploading] = useState(false);
  const [savingChecklist, setSavingChecklist] = useState(false);

  const now = new Date();
  const [newForm, setNewForm] = useState({
    activityDate: now.toISOString().slice(0, 10),
    weekNumber: Math.min(5, Math.ceil(now.getDate() / 7)),
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    notes: '',
  });

  const loadData = async () => {
    const [acts, sts] = await Promise.all([
      apiFetch<TtdActivity[]>('/ttd/activities'),
      apiFetch<Student[]>('/students?gender=P'),
    ]);
    setActivities(acts);
    setFemaleStudents(sts);
    if (!selectedActivityId && acts.length > 0) {
      setSelectedActivityId(acts[0].id);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedActivity = activities.find((a) => a.id === selectedActivityId) || null;

  useEffect(() => {
    if (!selectedActivity) return;
    const map: Record<string, TtdStatus> = {};
    for (const st of femaleStudents) {
      const existing = selectedActivity.studentLogs.find((l) => l.studentId === st.id);
      map[st.id] = existing?.status || 'BELUM';
    }
    setChecklist(map);
  }, [selectedActivity, femaleStudents]);

  const handleCreateActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await apiFetch<TtdActivity>('/ttd/activities', {
        method: 'POST',
        body: JSON.stringify(newForm),
      });
      await loadData();
      setSelectedActivityId(created.id);
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleUploadPhotos = async (files: File[]) => {
    if (!selectedActivity) return;
    setUploading(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('photos', f));
      const res = await apiFetch<{ message: string }>(`/ttd/activities/${selectedActivity.id}/photos`, {
        method: 'POST',
        body: fd,
      });
      alert(res.message);
      await loadData();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    if (!selectedActivity) return;
    await apiFetch(`/ttd/activities/${selectedActivity.id}/photos/${photoId}`, {
      method: 'DELETE',
    });
    await loadData();
  };

  const handleSaveChecklist = async () => {
    if (!selectedActivity) return;
    setSavingChecklist(true);
    try {
      const logs = Object.entries(checklist).map(([studentId, status]) => ({
        studentId,
        status,
      }));
      await apiFetch(`/ttd/activities/${selectedActivity.id}/checklist`, {
        method: 'POST',
        body: JSON.stringify({ logs }),
      });
      alert('Checklist konsumsi TTD siswi berhasil disimpan!');
      await loadData();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setSavingChecklist(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">
          Pemantauan Tablet Tambah Darah (TTD) Mingguan
        </h2>
        <p className="text-sm text-slate-500">
          Catat checklist siswi remaja putri dan unggah minimal 3 foto dokumentasi minum TTD bersama.
        </p>
      </div>

      {/* Buat Sesi TTD Mingguan Baru */}
      <Card>
        <CardHeader>
          <CardTitle>Buat Laporan TTD Minggu Ini</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateActivity} className="grid grid-cols-1 gap-4 sm:grid-cols-5">
            <div>
              <Label>Tanggal Kegiatan</Label>
              <Input
                type="date"
                required
                value={newForm.activityDate}
                onChange={(e) => setNewForm({ ...newForm, activityDate: e.target.value })}
              />
            </div>
            <div>
              <Label>Minggu Ke-</Label>
              <Input
                type="number"
                min={1}
                max={5}
                value={newForm.weekNumber}
                onChange={(e) => setNewForm({ ...newForm, weekNumber: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label>Bulan</Label>
              <Input
                type="number"
                min={1}
                max={12}
                value={newForm.month}
                onChange={(e) => setNewForm({ ...newForm, month: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label>Catatan</Label>
              <Input
                value={newForm.notes}
                onChange={(e) => setNewForm({ ...newForm, notes: e.target.value })}
                placeholder="Jumat Sehat..."
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full">
                <Plus className="h-4 w-4" />
                Buat Sesi
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Pilih Sesi & Detail */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Daftar Sesi TTD</CardTitle>
            <CardDescription>Pilih sesi untuk unggah foto & checklist</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {activities.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada sesi TTD. Buat sesi baru di atas.</p>
            ) : (
              activities.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setSelectedActivityId(a.id)}
                  className={`w-full rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                    a.id === selectedActivityId
                      ? 'border-teal-500 bg-teal-50/70 shadow-xs'
                      : 'border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">
                      Minggu {a.weekNumber} ({a.month}/{a.year})
                    </span>
                    <Badge tone={a.isSubmitted ? 'green' : 'amber'}>
                      {a.isSubmitted ? (
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Terkirim
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {a.photos.length}/3 Foto
                        </span>
                      )}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{formatDateId(a.activityDate)}</p>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          {selectedActivity ? (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>
                    Upload Dokumentasi Foto — Minggu {selectedActivity.weekNumber}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <TtdPhotoUploader
                    existingPhotos={selectedActivity.photos}
                    onUpload={handleUploadPhotos}
                    onDelete={handleDeletePhoto}
                    uploading={uploading}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Checklist Siswi Rematri ({femaleStudents.length})</CardTitle>
                    <CardDescription>Tandai status minum TTD tiap siswi</CardDescription>
                  </div>
                  <Button size="sm" onClick={handleSaveChecklist} disabled={savingChecklist}>
                    <Save className="h-4 w-4" />
                    {savingChecklist ? 'Menyimpan...' : 'Simpan Checklist'}
                  </Button>
                </CardHeader>
                <CardContent>
                  {femaleStudents.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Belum ada siswi perempuan terdaftar di sekolah ini.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {femaleStudents.map((st) => (
                        <div
                          key={st.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-3"
                        >
                          <div>
                            <p className="text-sm font-bold text-slate-900">{st.name}</p>
                            <p className="text-xs text-slate-500">Kelas {st.className}</p>
                          </div>
                          <Select
                            value={checklist[st.id] || 'BELUM'}
                            onChange={(e) =>
                              setChecklist((prev) => ({
                                ...prev,
                                [st.id]: e.target.value as TtdStatus,
                              }))
                            }
                            className="w-44"
                          >
                            <option value="SUDAH_MINUM">Sudah Minum</option>
                            <option value="BELUM">Belum Minum</option>
                            <option value="TIDAK_HADIR">Tidak Hadir</option>
                          </Select>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          ) : (
            <Card>
              <CardContent className="p-8 text-center text-sm text-slate-500">
                Pilih atau buat sesi TTD mingguan terlebih dahulu.
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
