'use client';

import { Printer, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { ParentRaporResponse } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge, getTriageTone } from '@/components/ui/badge';
import { formatDateId, LEVEL_LABELS } from '@/lib/utils';
import { ZScoreGrowthChart } from '@/components/charts/ZScoreGrowthChart';

export function HealthReportPdf({ data }: { data: ParentRaporResponse }) {
  const { student, screenings, formItems, ttdLogs, dewormingLogs } = data;
  const latest = screenings[0];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-500 p-5 text-white shadow-md">
        <div>
          <h2 className="text-xl font-extrabold">Rapor Kesehatan Digital Siswa</h2>
          <p className="text-sm text-teal-50">
            Cetak atau simpan sebagai PDF resmi untuk arsip orang tua maupun rujukan Puskesmas.
          </p>
        </div>
        <Button
          onClick={handlePrint}
          variant="secondary"
          className="bg-white text-teal-800 hover:bg-teal-50"
        >
          <Printer className="h-4 w-4" />
          Cetak / Unduh PDF
        </Button>
      </div>

      {/* Konten Rapor Printable */}
      <div className="rounded-3xl border border-teal-100 bg-white p-6 shadow-sm sm:p-8">
        {/* Header Surat Rapor */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-teal-600 pb-5">
          <div className="flex items-center gap-3.5">
            <img
              src="/logo-icon.png"
              alt="Logo PANTAS"
              className="h-14 w-14 shrink-0 object-contain"
            />
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-teal-600">
                PANTAS — Pantau Anak Tumbuh Aktif Sehat
              </p>
              <h1 className="text-2xl font-extrabold text-slate-900">RAPOR KESEHATAN SISWA</h1>
            </div>
          </div>
          <div className="text-right text-xs text-slate-500">
            <p className="font-semibold text-slate-700">{student.school.name}</p>
            <p>{LEVEL_LABELS[student.school.level] || student.school.level}</p>
            <p>Dicetak: {formatDateId(new Date().toISOString())}</p>
          </div>
        </div>

        {/* Identitas Siswa */}
        <div className="mt-6 grid grid-cols-2 gap-4 rounded-2xl bg-teal-50/50 p-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">Nama Lengkap</p>
            <p className="font-bold text-slate-900">{student.name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">NIK</p>
            <p className="font-semibold text-slate-800">{student.nik}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Tanggal Lahir / JK</p>
            <p className="font-semibold text-slate-800">
              {formatDateId(student.birthDate)} ({student.gender === 'L' ? 'Laki-laki' : 'Perempuan'})
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Kelas</p>
            <p className="font-semibold text-slate-800">{student.className}</p>
          </div>
        </div>

        {/* Ringkasan Pemeriksaan Terakhir */}
        {latest ? (
          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">
                Hasil Skrining Terakhir ({formatDateId(latest.examinedAt)})
              </h3>
              <div className="flex flex-wrap gap-2">
                <Badge tone={getTriageTone(latest.triageStatus)}>
                  Triase: {latest.triageStatus || 'Hijau (Sehat)'}
                </Badge>
                {latest.anemiaStatus && (
                  <Badge tone={getTriageTone(latest.anemiaStatus)}>
                    Anemia: {latest.anemiaStatus}
                  </Badge>
                )}
              </div>
            </div>

            {latest.needsReferral && (
              <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                <div>
                  <p className="font-bold">Rekomendasi Rujukan Puskesmas</p>
                  <p className="text-sm">
                    {latest.referralNote ||
                      'Mohon segera membawa anak ke Puskesmas terdekat untuk pemeriksaan lebih lanjut.'}
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center">
                <p className="text-xs text-slate-500">Tinggi Badan</p>
                <p className="text-lg font-extrabold text-slate-900">{latest.heightCm} cm</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center">
                <p className="text-xs text-slate-500">Berat Badan</p>
                <p className="text-lg font-extrabold text-slate-900">{latest.weightKg} kg</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-teal-50/60 p-3 text-center">
                <p className="text-xs text-slate-500">Z-Score TB/U</p>
                <p className="text-lg font-extrabold text-teal-700">{latest.zScoreTbU ?? '-'}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-indigo-50/60 p-3 text-center">
                <p className="text-xs text-slate-500">Z-Score IMT/U</p>
                <p className="text-lg font-extrabold text-indigo-700">{latest.zScoreImtU ?? '-'}</p>
              </div>
              <div className="col-span-2 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-center sm:col-span-1">
                <p className="text-xs text-slate-500">Status Gizi</p>
                <p className="text-sm font-bold text-emerald-800">{latest.nutritionStatus}</p>
              </div>
            </div>

            {/* Nilai Dinamis */}
            {latest.dynamicValues && Object.keys(latest.dynamicValues).length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-bold text-slate-800">Detail Pemeriksaan Fisik</h4>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {Object.entries(latest.dynamicValues).map(([key, val]) => {
                    const meta = formItems.find((i) => i.fieldKey === key);
                    return (
                      <div key={key} className="rounded-xl border border-slate-100 p-3 text-sm">
                        <p className="text-xs text-slate-500">{meta?.fieldName || key}</p>
                        <p className="font-semibold text-slate-900">
                          {String(val ?? '-')} {meta?.unit ? meta.unit : ''}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
            Belum ada catatan skrining kesehatan untuk siswa ini.
          </div>
        )}

        {/* Grafik Pertumbuhan Z-Score */}
        <div className="mt-8">
          <h3 className="mb-3 text-base font-bold text-slate-900">
            Grafik Tren Pertumbuhan (Z-Score WHO)
          </h3>
          <ZScoreGrowthChart screenings={screenings} />
        </div>

        {/* Riwayat TTD & Obat Cacing */}
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {student.gender === 'P' && ['SMP', 'SMA_SMK'].includes(student.school.level) && (
            <div className="rounded-2xl border border-teal-100 p-4">
              <h4 className="mb-3 text-sm font-bold text-slate-900">
                Riwayat Tablet Tambah Darah (TTD)
              </h4>
              {ttdLogs.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada catatan konsumsi TTD.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {ttdLogs.slice(0, 8).map((log) => (
                    <li
                      key={log.id}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                    >
                      <span className="font-medium text-slate-700">{formatDateId(log.date)}</span>
                      <div className="flex items-center gap-2">
                        <Badge tone={log.source === 'ORANG_TUA' ? 'blue' : 'teal'}>
                          {log.source === 'ORANG_TUA' ? 'Orang Tua' : 'Sekolah'}
                        </Badge>
                        <Badge tone={log.status === 'SUDAH_MINUM' ? 'green' : 'amber'}>
                          {log.status.replace('_', ' ')}
                        </Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {student.school.level === 'TK_PAUD' && (
            <div className="rounded-2xl border border-teal-100 p-4">
              <h4 className="mb-3 text-sm font-bold text-slate-900">
                Riwayat Obat Cacing (Februari & Agustus)
              </h4>
              {dewormingLogs.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada catatan obat cacing.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {dewormingLogs.map((log) => (
                    <li
                      key={log.id}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                    >
                      <span className="font-medium text-slate-700">
                        {log.schedule.period} {log.schedule.year}
                      </span>
                      <Badge tone={log.status === 'SUDAH' ? 'green' : 'amber'}>
                        <CheckCircle2 className="mr-1 h-3 w-3" />
                        {log.status}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
