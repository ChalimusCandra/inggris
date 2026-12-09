import Link from 'next/link';
import { AlertCircle, ArrowLeft, SlidersHorizontal } from 'lucide-react';
import { ResultsPageClient } from '@/components/results/ResultsPageClient';
import {
  computeSessionSummary,
  loadSession,
  toClientSessionPayload,
} from '@/lib/session/session-store';
import {
  getSessionRecordById,
  sessionRecordToClientPayload,
} from '@/lib/storage/progress-repo';
import type { ClientSessionPayload } from '@/lib/types/toefl';

export const dynamic = 'force-dynamic';

interface ResultDetailPageProps {
  params: Promise<{ sessionId: string }>;
}

export default async function ResultDetailPage({ params }: ResultDetailPageProps) {
  const { sessionId } = await params;

  const archivedRecord = await getSessionRecordById(sessionId);
  let clientSession: ClientSessionPayload | null = archivedRecord
    ? sessionRecordToClientPayload(archivedRecord)
    : null;
  const savedInProgress = Boolean(archivedRecord);

  if (!clientSession) {
    const stored = await loadSession(sessionId);
    if (stored) {
      clientSession = toClientSessionPayload({
        ...stored,
        completedAt: stored.completedAt ?? new Date().toISOString(),
      });
    }
  }

  if (!clientSession) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <AlertCircle className="mx-auto h-10 w-10 text-slate-400" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">
          Hasil Sesi Tidak Ditemukan
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Riwayat sesi dengan ID <code className="rounded bg-slate-100 px-1.5 py-0.5">{sessionId}</code>{' '}
          tidak tersedia di <code className="rounded bg-slate-100 px-1.5 py-0.5">storage/progress.json</code>{' '}
          maupun penyimpanan sesi sementara.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Dashboard
          </Link>
          <Link
            href="/setup"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Setup Latihan Baru
          </Link>
        </div>
      </div>
    );
  }

  const summary = computeSessionSummary(clientSession);

  return (
    <ResultsPageClient
      session={clientSession}
      summary={summary}
      savedInProgress={savedInProgress}
    />
  );
}
