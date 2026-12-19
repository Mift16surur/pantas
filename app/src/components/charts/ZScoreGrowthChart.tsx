'use client';

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from 'recharts';
import type { Screening } from '@/types';

export function ZScoreGrowthChart({ screenings }: { screenings: Screening[] }) {
  const data = [...screenings]
    .sort((a, b) => new Date(a.examinedAt).getTime() - new Date(b.examinedAt).getTime())
    .map((s) => ({
      date: new Date(s.examinedAt).toLocaleDateString('id-ID', {
        month: 'short',
        year: '2-digit',
      }),
      ageLabel: `${s.ageMonths} bln`,
      tbU: s.zScoreTbU ?? null,
      bbU: s.zScoreBbU ?? null,
      imtU: s.zScoreImtU ?? null,
    }));

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-teal-200 bg-teal-50/30 text-sm text-slate-500">
        Belum ada riwayat pengukuran Z-Score untuk ditampilkan.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 20, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2f0ec" />
          <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#475569' }} />
          <YAxis domain={[-4, 4]} tick={{ fontSize: 12, fill: '#475569' }} />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #ccfbf1',
              boxShadow: '0 8px 24px rgba(13, 148, 136, 0.12)',
            }}
          />
          <Legend />
          <ReferenceLine y={0} stroke="#0d9488" strokeDasharray="4 4" label={{ value: 'Median (0)', position: 'right', fontSize: 10, fill: '#0d9488' }} />
          <ReferenceLine y={-2} stroke="#f59e0b" strokeDasharray="3 3" label={{ value: '-2 SD', position: 'right', fontSize: 10, fill: '#d97706' }} />
          <ReferenceLine y={-3} stroke="#e11d48" strokeDasharray="3 3" label={{ value: '-3 SD', position: 'right', fontSize: 10, fill: '#e11d48' }} />
          <ReferenceLine y={2} stroke="#f97316" strokeDasharray="3 3" label={{ value: '+2 SD', position: 'right', fontSize: 10, fill: '#ea580c' }} />
          <Line
            type="monotone"
            dataKey="tbU"
            name="Z-Score TB/U"
            stroke="#0d9488"
            strokeWidth={3}
            dot={{ r: 5 }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="imtU"
            name="Z-Score IMT/U"
            stroke="#6366f1"
            strokeWidth={3}
            dot={{ r: 5 }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="bbU"
            name="Z-Score BB/U"
            stroke="#f59e0b"
            strokeWidth={2.5}
            dot={{ r: 4 }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
