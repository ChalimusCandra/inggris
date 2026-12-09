'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import {
  generateAiSessionSet,
  retryWrongSessionQuestions,
  startNewSessionSet,
} from '@/lib/session/session-actions';
import type { ClientSessionPayload, SessionSummaryData } from '@/lib/types/toefl';
import { SessionSummaryView } from '@/components/practice/SessionSummaryView';

interface ResultsPageClientProps {
  session: ClientSessionPayload;
  summary: SessionSummaryData;
  savedInProgress: boolean;
}

export function ResultsPageClient({
  session,
  summary,
  savedInProgress,
}: ResultsPageClientProps) {
  const router = useRouter();
  const [isStartingAction, setIsStartingAction] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAction = async (runner: () => Promise<{ ok: boolean; sessionId?: string; error?: string }>) => {
    if (isStartingAction) return;
    setIsStartingAction(true);
    setErrorMsg(null);
    try {
      const res = await runner();
      if (res.ok && res.sessionId) {
        router.push(`/practice?sessionId=${encodeURIComponent(res.sessionId)}`);
      } else {
        setErrorMsg(res.error ?? 'Gagal memulai sesi baru.');
      }
    } finally {
      setIsStartingAction(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:px-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-blue-700 sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Dashboard
        </Link>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          {savedInProgress && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Tersimpan di Riwayat Progres
            </span>
          )}
          {session.completedAt && (
            <span className="font-mono text-[11px] text-slate-500">
              {session.completedAt.slice(0, 16).replace('T', ' ')} UTC
            </span>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 sm:text-sm">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <SessionSummaryView
        session={session}
        summary={summary}
        onStartNewSet={() => handleAction(() => startNewSessionSet(session))}
        onGenerateAiSet={() => handleAction(() => generateAiSessionSet(session))}
        onRetryWrong={(wrongIds) =>
          handleAction(() => retryWrongSessionQuestions(session, wrongIds))
        }
        isStartingAction={isStartingAction}
      />
    </div>
  );
}
