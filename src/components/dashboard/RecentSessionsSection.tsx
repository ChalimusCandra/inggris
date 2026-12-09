'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Calendar, History, Trash2 } from 'lucide-react';
import { CATEGORY_LABELS, type SessionRecord } from '@/lib/types/toefl';

interface RecentSessionsSectionProps {
  sessions: SessionRecord[];
}

export function RecentSessionsSection({ sessions }: RecentSessionsSectionProps) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDeleteSession = async (sessionId: string) => {
    setDeletingId(sessionId);
    try {
      const res = await fetch(`/api/progress?sessionId=${encodeURIComponent(sessionId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-blue-700" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">Riwayat Sesi Latihan Terbaru</h2>
            <p className="text-xs text-slate-500">
              Klik sesi mana saja untuk membuka review soal, transkrip, dan pembahasan lengkap.
            </p>
          </div>
        </div>
        <Link
          href="/setup"
          className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
        >
          + Latihan Baru
        </Link>
      </div>

      {sessions.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center text-sm text-slate-600">
          Belum ada sesi yang diselesaikan. Selesaikan satu sesi latihan di halaman{' '}
          <Link href="/setup" className="font-semibold text-blue-700 hover:underline">
            Mulai Latihan
          </Link>{' '}
          untuk mulai merekam progres belajar Anda.
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500">
                <th className="py-2.5 pr-3 font-semibold">Tanggal (UTC)</th>
                <th className="py-2.5 px-3 font-semibold">Kategori</th>
                <th className="py-2.5 px-3 font-semibold">Cakupan Modul</th>
                <th className="py-2.5 px-3 font-semibold">Sumber</th>
                <th className="py-2.5 px-3 font-semibold">Skor</th>
                <th className="py-2.5 pl-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sessions.slice(0, 15).map((s) => {
                const answered = s.answeredCount ?? s.correctCount + s.wrongCount;
                const modLabel =
                  s.selectedModules.length >= 7
                    ? 'Semua Modul'
                    : `Modul ${s.selectedModules.join(', ')}`;
                const sourceLabel =
                  s.sourceMode === 'ai' || s.sourceMode === 'hybrid'
                    ? s.usedFallback
                      ? 'Fallback Lokal'
                      : 'Gemini AI'
                    : 'Bank Lokal';

                return (
                  <tr key={s.sessionId} className="hover:bg-slate-50/80">
                    <td className="py-3 pr-3 text-slate-600">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {s.timestamp.slice(0, 16).replace('T', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-900">
                      {CATEGORY_LABELS[s.category]}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{modLabel}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          sourceLabel === 'Gemini AI'
                            ? 'bg-violet-100 text-violet-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {sourceLabel}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-bold text-slate-900">{s.accuracyPct}%</span>{' '}
                      <span className="text-xs text-slate-500">
                        ({s.correctCount}/{answered > 0 ? answered : s.totalQuestions})
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/results/${encodeURIComponent(s.sessionId)}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
                        >
                          Review
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          disabled={deletingId === s.sessionId}
                          aria-label={`Hapus riwayat sesi ${s.sessionId}`}
                          onClick={() => handleDeleteSession(s.sessionId)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
