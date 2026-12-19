import * as React from 'react';
import { cn } from '@/lib/utils';

type BadgeTone = 'green' | 'amber' | 'red' | 'blue' | 'slate' | 'teal';

const toneMap: Record<BadgeTone, string> = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-rose-50 text-rose-700 border-rose-200',
  blue: 'bg-sky-50 text-sky-700 border-sky-200',
  teal: 'bg-teal-50 text-teal-700 border-teal-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function Badge({
  children,
  tone = 'teal',
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        toneMap[tone] || toneMap.teal,
        className
      )}
    >
      {children}
    </span>
  );
}

export function getTriageTone(status?: string | null): BadgeTone {
  const s = (status || '').toLowerCase();
  if (s.includes('merah') || s.includes('rujuk') || s.includes('berat')) return 'red';
  if (s.includes('kuning') || s.includes('sedang') || s.includes('ringan') || s.includes('pantau')) {
    return 'amber';
  }
  if (s.includes('hijau') || s.includes('sehat') || s.includes('normal')) return 'green';
  return 'slate';
}
