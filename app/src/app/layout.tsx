import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PANTAS — Pantau Anak Tumbuh Aktif Sehat',
  description:
    'Sistem digital pemantauan skrining kesehatan, tumbuh kembang Z-Score WHO, Tablet Tambah Darah (TTD), dan Obat Cacing anak sekolah.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased selection:bg-teal-200 selection:text-teal-950">
        {children}
      </body>
    </html>
  );
}
