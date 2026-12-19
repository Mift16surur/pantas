'use client';

import { useEffect, useState } from 'react';
import { BellRing, Save, Calendar } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { DewormingChecklistItem, DewormingSchedule, DewormingStatus } from '@/types';
import { formatDateId } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

export default function GuruObatCacingPage() {
  const [schedules, setSchedules] = useState<DewormingSchedule[]>([]);
  const [reminder, setReminder] = useState<string | null>(null);
  const [selectedScheduleId, setSelectedScheduleId] = useState('');
  const [items, setItems] = useState<DewormingChecklistItem[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch<{ reminder: string | null; schedules: DewormingSchedule[] }>('/deworming/schedules')
      .then((res) => {
        setReminder(res.reminder);
        setSchedules(res.schedules);
        if (res.schedules.length > 0) {
          setSelectedScheduleId(res.schedules[0].id);
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedScheduleId) return;
    apiFetch<{ checklist: DewormingChecklistItem[] }>(
      `/deworming/schedules/${selectedScheduleId}/checklist`
    )
      .then((res) => setItems(res.checklist))
      .catch(console.error);
  }, [selectedScheduleId]);

  const handleStatusChange = (studentId: string, status: DewormingStatus) => {
    setItems((prev) =>
      prev.map((it) => (it.student.id === studentId ? { ...it, status } : it))
    );
  };

  const handleSave = async () => {
    if (!selectedScheduleId) return;
    setSaving(true);
    try {
      await apiFetch(`/deworming/schedules/${selectedScheduleId}/checklist`, {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((it) => ({
            studentId: it.student.id,
            status: it.status,
            notes: it.notes || null,
          })),
        }),
      });
      alert('Checklist pemberian obat cacing berhasil disimpan!');
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">
          Pemantauan Obat Cacing TK/PAUD (2x Setahun)
        </h2>
        <p className="text-sm text-slate-500">
          Jadwal otomatis periode Februari & Agustus beserta checklist pemberian tiap anak.
        </p>
      </div>

      {reminder && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
          <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="text-sm font-bold">Pengingat Jadwal Obat Cacing</p>
            <p className="text-xs">{reminder}</p>
          </div>
        </div>
      )}

      {/* Pilih Periode */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {schedules.map((sc) => (
          <button
            key={sc.id}
            onClick={() => setSelectedScheduleId(sc.id)}
            className={`flex items-center justify-between rounded-2xl border p-4 text-left transition cursor-pointer ${
              sc.id === selectedScheduleId
                ? 'border-teal-500 bg-teal-50/70 shadow-xs'
                : 'border-teal-100 bg-white hover:bg-teal-50/30'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <p className="font-bold text-slate-900">
                  Periode {sc.period} {sc.year}
                </p>
                <p className="text-xs text-slate-500">
                  Jadwal: {formatDateId(sc.scheduledDate)}
                </p>
              </div>
            </div>
            <Badge tone="teal">{sc._count?.logs ?? 0} tercatat</Badge>
          </button>
        ))}
      </div>

      {/* Checklist Siswa TK/PAUD */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Checklist Pemberian Obat Cacing ({items.length} Siswa)</CardTitle>
            <CardDescription>Khusus siswa jenjang TK / PAUD</CardDescription>
          </div>
          <Button size="sm" onClick={handleSave} disabled={saving || items.length === 0}>
            <Save className="h-4 w-4" />
            {saving ? 'Menyimpan...' : 'Simpan Checklist'}
          </Button>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <p className="text-sm text-slate-500">
              Tidak ada siswa TK/PAUD yang terdaftar pada akun sekolah ini.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((it) => (
                <div
                  key={it.student.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">{it.student.name}</p>
                    <p className="text-xs text-slate-500">
                      Kelas {it.student.className} • NIK {it.student.nik}
                    </p>
                  </div>
                  <Select
                    value={it.status}
                    onChange={(e) =>
                      handleStatusChange(it.student.id, e.target.value as DewormingStatus)
                    }
                    className="w-40"
                  >
                    <option value="SUDAH">Sudah Diberikan</option>
                    <option value="BELUM">Belum</option>
                    <option value="TUNDA">Tunda</option>
                  </Select>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
