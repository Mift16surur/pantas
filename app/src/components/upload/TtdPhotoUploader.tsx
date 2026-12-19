'use client';

import { useState, useRef } from 'react';
import { Camera, UploadCloud, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { TtdPhoto } from '@/types';

async function compressImageFile(file: File, maxWidth = 1280, quality = 0.78): Promise<File> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const compressed = new File([blob], file.name.replace(/\.\w+$/, '.jpg'), {
            type: 'image/jpeg',
          });
          resolve(compressed);
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

interface TtdPhotoUploaderProps {
  existingPhotos: TtdPhoto[];
  onUpload: (files: File[]) => Promise<void>;
  onDelete: (photoId: string) => Promise<void>;
  uploading?: boolean;
}

export function TtdPhotoUploader({
  existingPhotos,
  onUpload,
  onDelete,
  uploading = false,
}: TtdPhotoUploaderProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [compressing, setCompressing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const totalCount = existingPhotos.length;
  const isComplete = totalCount >= 3;

  const handleSelectFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    if (fileList.length === 0) return;

    setCompressing(true);
    try {
      const compressed = await Promise.all(fileList.map((f) => compressImageFile(f)));
      setSelectedFiles((prev) => [...prev, ...compressed]);
      setPreviews((prev) => [...prev, ...compressed.map((f) => URL.createObjectURL(f))]);
    } finally {
      setCompressing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleUploadClick = async () => {
    if (selectedFiles.length === 0) return;
    await onUpload(selectedFiles);
    previews.forEach((p) => URL.revokeObjectURL(p));
    setSelectedFiles([]);
    setPreviews([]);
  };

  const removePending = (idx: number) => {
    URL.revokeObjectURL(previews[idx]);
    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-4">
      {/* Status Banner */}
      <div
        className={`flex items-center justify-between rounded-2xl border p-4 ${
          isComplete
            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
            : 'border-amber-200 bg-amber-50 text-amber-900'
        }`}
      >
        <div className="flex items-center gap-3">
          {isComplete ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <AlertCircle className="h-5 w-5 text-amber-600" />
          )}
          <div>
            <p className="text-sm font-bold">
              {isComplete
                ? `Dokumentasi Lengkap (${totalCount} foto) — Laporan Terkirim!`
                : `Dokumentasi Foto TTD (${totalCount}/3 foto minimal)`}
            </p>
            <p className="text-xs opacity-80">
              {isComplete
                ? 'Syarat minimal 3 foto kegiatan minum TTD bersama telah terpenuhi.'
                : `Unggah minimal ${3 - totalCount} foto lagi agar laporan mingguan berstatus terkirim.`}
            </p>
          </div>
        </div>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold shadow-xs">
          {totalCount} / 3
        </span>
      </div>

      {/* Foto yang sudah terunggah */}
      {existingPhotos.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-600">Foto Terunggah</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {existingPhotos.map((photo) => (
              <div
                key={photo.id}
                className="group relative overflow-hidden rounded-xl border border-teal-100 bg-slate-50"
              >
                <img
                  src={photo.photoUrl}
                  alt="Dokumentasi TTD"
                  className="h-32 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => onDelete(photo.id)}
                  className="absolute right-2 top-2 rounded-lg bg-rose-600/90 p-1.5 text-white opacity-90 transition hover:bg-rose-700"
                  title="Hapus foto"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Area Pilih Foto */}
      <div className="rounded-2xl border-2 border-dashed border-teal-200 bg-teal-50/30 p-5 text-center">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleSelectFiles}
          className="hidden"
        />
        <Camera className="mx-auto mb-2 h-8 w-8 text-teal-500" />
        <p className="text-sm font-semibold text-slate-800">
          Pilih Foto Kegiatan Minum TTD Bersama
        </p>
        <p className="mb-3 text-xs text-slate-500">
          Foto otomatis dikompresi agar hemat kuota & cepat diunggah (JPG/PNG/WEBP).
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={compressing}
          onClick={() => inputRef.current?.click()}
        >
          <UploadCloud className="h-4 w-4" />
          {compressing ? 'Mengompresi foto...' : 'Pilih Foto dari Perangkat'}
        </Button>
      </div>

      {/* Preview foto siap unggah */}
      {previews.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-teal-100 bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-teal-800">
              Siap Diunggah ({previews.length} foto terkompresi)
            </p>
            <Button size="sm" onClick={handleUploadClick} disabled={uploading}>
              <UploadCloud className="h-4 w-4" />
              {uploading ? 'Mengunggah...' : 'Unggah Sekarang'}
            </Button>
          </div>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {previews.map((src, idx) => (
              <div key={src} className="relative overflow-hidden rounded-xl border border-slate-200">
                <img src={src} alt="Preview" className="h-24 w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removePending(idx)}
                  className="absolute right-1.5 top-1.5 rounded-md bg-slate-900/70 p-1 text-white"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
