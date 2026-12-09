import type { Metadata } from 'next';
import { Navbar } from '@/components/layout/Navbar';
import './globals.css';

export const metadata: Metadata = {
  title: 'TOEFL Practice Studio — Platform Latihan Pribadi',
  description:
    'Platform latihan TOEFL ITP / EPT pribadi berbasis modul pembelajaran dengan pembahasan Bahasa Indonesia, generator soal AI, dan audio Listening.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col overflow-x-clip bg-slate-50 text-slate-900">
        <Navbar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
          Personal TOEFL Practice Platform &bull; Sumber materi di folder{' '}
          <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">modul/</code> dan{' '}
          <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">latihan/</code> bersifat
          read-only.
        </footer>
      </body>
    </html>
  );
}
