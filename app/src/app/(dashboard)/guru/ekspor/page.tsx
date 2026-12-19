'use client';

import { useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { apiDownloadFile } from '@/lib/api';
import { downloadTemplateExcel } from '@/lib/excel';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function GuruEksporPage() {
  const [downloading, setDownloading] = useState(false);

  const handleExportScreenings = async () => {
    setDownloading(true);
    try {
      await apiDownloadFile('/screenings/export', `hasil-pemeriksaan-sekolah-${Date.now()}.xlsx`);
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">Ekspor & Unduh Form Excel</h2>
        <p className="text-sm text-slate-500">
          Unduh rekap hasil pemeriksaan kesehatan sekolah Anda atau template form Excel untuk pelaporan.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <FileSpreadsheet className="h-6 w-6" />
            </div>
            <CardTitle>Rekap Hasil Pemeriksaan Sekolah (.xlsx)</CardTitle>
            <CardDescription>
              Berisi seluruh data skrining siswa sekolah Anda lengkap dengan Z-Score WHO, Status
              Gizi, Status Anemia, Triase, dan Catatan Rujukan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleExportScreenings} disabled={downloading} className="w-full">
              <Download className="h-4 w-4" />
              {downloading ? 'Menyiapkan File...' : 'Unduh Hasil Pemeriksaan (Excel)'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <FileSpreadsheet className="h-6 w-6" />
            </div>
            <CardTitle>Template Form Data Siswa & Skrining</CardTitle>
            <CardDescription>
              Gunakan template standar ini untuk menyiapkan daftar siswa atau pencatatan awal
              sebelum kunjungan tim Puskesmas.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            <Button
              variant="outline"
              onClick={() =>
                downloadTemplateExcel(
                  ['NIK', 'Nama Lengkap', 'Tanggal Lahir', 'Jenis Kelamin (L/P)', 'Kelas'],
                  'template-siswa-uks.xlsx'
                )
              }
            >
              <Download className="h-4 w-4" />
              Unduh Template Data Siswa (.xlsx)
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                downloadTemplateExcel(
                  ['NIK', 'Tanggal', 'TB', 'BB', 'Hb', 'Tensi', 'Gigi', 'Mata', 'Keluhan'],
                  'template-form-pemeriksaan.xlsx'
                )
              }
            >
              <Download className="h-4 w-4" />
              Unduh Template Form Pemeriksaan (.xlsx)
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
