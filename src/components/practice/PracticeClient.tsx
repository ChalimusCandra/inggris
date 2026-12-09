'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Info,
  Keyboard,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react';
import { MODULES_DATA } from '@/data/modules';
import { updateStudyPrefs, useStudyPrefs } from '@/lib/prefs/study-prefs';
import {
  generateAiSessionSet,
  retryWrongSessionQuestions,
  startNewSessionSet,
} from '@/lib/session/session-actions';
import {
  CATEGORY_LABELS,
  type ClientSessionPayload,
  type OptionKey,
  type SessionSummaryData,
} from '@/lib/types/toefl';
import { CheatSheetDrawer } from './CheatSheetDrawer';
import { ListeningPlayer } from './ListeningPlayer';
import { QuestionCard } from './QuestionCard';
import { ReadingPane } from './ReadingPane';
import { SessionSummaryView } from './SessionSummaryView';

interface PracticeClientProps {
  sessionId?: string;
  initialSession: ClientSessionPayload | null;
  initialSummary: SessionSummaryData | null;
  initialError?: string | null;
}

export function PracticeClient({
  sessionId,
  initialSession,
  initialSummary,
  initialError = null,
}: PracticeClientProps) {
  const router = useRouter();
  const prefs = useStudyPrefs();

  const [session, setSession] = useState<ClientSessionPayload | null>(initialSession);
  const [summary, setSummary] = useState<SessionSummaryData | null>(initialSummary);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [isStartingAction, setIsStartingAction] = useState(false);
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);
  const [mobileReadingTab, setMobileReadingTab] = useState<'passage' | 'question'>('question');
  const [listeningPlayCounts, setListeningPlayCounts] = useState<Record<string, number>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);

  const currentQuestion = session?.questions[currentIndex];
  const currentAnswer = currentQuestion ? session?.answers[currentQuestion.id] : undefined;

  const activeReadingPassage = useMemo(() => {
    if (!session || !currentQuestion || session.config.category !== 'reading') return undefined;
    return session.readingPassages.find((p) => p.passageId === currentQuestion.readingPassageId);
  }, [session, currentQuestion]);

  const activeListeningBundle = useMemo(() => {
    if (!session || !currentQuestion || session.config.category !== 'listening') return undefined;
    return (session.listeningBundles ?? []).find(
      (b) => b.audioGroupId === currentQuestion.listeningGroupId
    );
  }, [session, currentQuestion]);

  const activeListeningQuestionNumbers = useMemo(() => {
    if (!session || !activeListeningBundle) return [];
    return activeListeningBundle.questionIds
      .map((qId) => session.questions.findIndex((q) => q.id === qId) + 1)
      .filter((num) => num > 0);
  }, [session, activeListeningBundle]);

  const handleListeningAudioStarted = (audioGroupId: string) => {
    setListeningPlayCounts((prev) => ({
      ...prev,
      [audioGroupId]: (prev[audioGroupId] ?? 0) + 1,
    }));
  };

  const handleSelectBundleQuestion = (indexInGroup: number) => {
    if (!session || !activeListeningBundle) return;
    const targetQId = activeListeningBundle.questionIds[indexInGroup];
    if (!targetQId) return;
    const globalIdx = session.questions.findIndex((q) => q.id === targetQId);
    if (globalIdx >= 0) {
      setCurrentIndex(globalIdx);
    }
  };

  const sessionModules = useMemo(() => {
    if (!session) return [];
    const ids = new Set(session.questions.map((q) => q.moduleId));
    return MODULES_DATA.filter((m) => ids.has(m.moduleId));
  }, [session]);

  const stats = useMemo(() => {
    if (!session) return { answered: 0, correct: 0, wrong: 0, pct: 0, total: 0 };
    const total = session.questions.length;
    const ansList = Object.values(session.answers);
    const answered = ansList.length;
    const correct = ansList.filter((a) => a.isCorrect).length;
    const wrong = ansList.filter((a) => !a.isCorrect).length;
    const pct = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    return { answered, correct, wrong, pct, total };
  }, [session]);

  const handleSelectAnswer = useCallback(
    async (questionId: string, chosen: OptionKey) => {
      if (!session || isEvaluating || session.answers[questionId]) return;

      setIsEvaluating(true);
      setErrorMsg(null);

      try {
        const res = await fetch('/api/session/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: session.sessionId,
            questionId,
            chosen,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || 'Gagal mengevaluasi jawaban.');
          return;
        }

        setSession((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            answers: {
              ...prev.answers,
              [questionId]: data.answerRecord,
            },
            questions: prev.questions.map((q) =>
              q.id === questionId
                ? {
                    ...q,
                    correct: data.correct,
                    explanation: data.explanation,
                    evidenceQuote: data.evidenceQuote ?? q.evidenceQuote,
                  }
                : q
            ),
          };
        });
      } catch {
        setErrorMsg('Koneksi terputus saat mengevaluasi jawaban.');
      } finally {
        setIsEvaluating(false);
      }
    },
    [session, isEvaluating]
  );

  // Optional keyboard shortcuts: A/B/C/D or 1-4 to select answer, ArrowLeft/ArrowRight/Enter to navigate
  useEffect(() => {
    if (!prefs.keyboardShortcuts || summary || !currentQuestion) return;

    const keyMap: Record<string, OptionKey> = {
      a: 'A',
      '1': 'A',
      b: 'B',
      '2': 'B',
      c: 'C',
      '3': 'C',
      d: 'D',
      '4': 'D',
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const target = ev.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }

      const lower = ev.key.toLowerCase();
      if (lower in keyMap && !currentAnswer && !isEvaluating) {
        ev.preventDefault();
        handleSelectAnswer(currentQuestion.id, keyMap[lower]);
        return;
      }

      if (ev.key === 'ArrowLeft' && currentIndex > 0) {
        ev.preventDefault();
        setCurrentIndex((i) => Math.max(0, i - 1));
        return;
      }

      if (
        (ev.key === 'ArrowRight' || (ev.key === 'Enter' && tag !== 'BUTTON' && tag !== 'A')) &&
        currentIndex < stats.total - 1
      ) {
        ev.preventDefault();
        setCurrentIndex((i) => Math.min(stats.total - 1, i + 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    prefs.keyboardShortcuts,
    summary,
    currentQuestion,
    currentAnswer,
    isEvaluating,
    currentIndex,
    stats.total,
    handleSelectAnswer,
  ]);

  const handleCompleteSession = async () => {
    if (!session || isCompleting) return;
    setIsCompleting(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/session/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: session.sessionId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal menyelesaikan sesi.');
        return;
      }
      setSession(data.session);
      setSummary(data.summary);
      if (data.resultUrl) {
        router.push(data.resultUrl);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch {
      setErrorMsg('Gagal menyimpan penyelesaian sesi.');
    } finally {
      setIsCompleting(false);
    }
  };

  const runNextSessionAction = async (
    runner: () => Promise<{ ok: boolean; sessionId?: string; error?: string }>
  ) => {
    if (isStartingAction) return;
    setIsStartingAction(true);
    setErrorMsg(null);
    try {
      const res = await runner();
      if (res.ok && res.sessionId) {
        router.push(`/practice?sessionId=${encodeURIComponent(res.sessionId)}`);
      } else {
        setErrorMsg(res.error || 'Gagal menyiapkan sesi baru.');
      }
    } finally {
      setIsStartingAction(false);
    }
  };

  const handleStartNewSet = async () => {
    if (!session) return;
    await runNextSessionAction(() => startNewSessionSet(session));
  };

  const handleGenerateNewAiSet = async () => {
    if (!session) return;
    await runNextSessionAction(() => generateAiSessionSet(session));
  };

  const handleRetryWrong = async (wrongIds: string[]) => {
    if (!session || wrongIds.length === 0) return;
    await runNextSessionAction(() => retryWrongSessionQuestions(session, wrongIds));
  };

  if (!sessionId || !session || !currentQuestion) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <AlertCircle className="mx-auto h-10 w-10 text-slate-400" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">
          {errorMsg ?? 'Belum Ada Sesi Latihan Aktif'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Silakan pilih kategori, cakupan modul, dan jumlah soal terlebih dahulu di halaman Setup.
        </p>
        <Link
          href="/setup"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Ke Halaman Setup Latihan
        </Link>
      </div>
    );
  }

  if (summary) {
    return (
      <SessionSummaryView
        session={session}
        summary={summary}
        onStartNewSet={handleStartNewSet}
        onGenerateAiSet={handleGenerateNewAiSet}
        onRetryWrong={handleRetryWrong}
        isStartingAction={isStartingAction}
      />
    );
  }

  const aiCount = session.questions.filter((q) => q.source === 'ai_generated').length;
  const sourceBadgeLabel =
    aiCount > 0 && aiCount === session.questions.length
      ? 'Gemini AI Generated'
      : aiCount > 0
        ? `Hybrid (AI ${aiCount} + Lokal ${session.questions.length - aiCount})`
        : session.usedFallback
          ? 'Bank Lokal (Fallback AI)'
          : 'Bank Soal Lokal';

  const progressPct = Math.round((stats.answered / stats.total) * 100);

  return (
    <div className={`space-y-4 ${activeListeningBundle ? 'pb-16 lg:pb-0' : ''}`}>
      {/* Top Session Control & Stats Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-bold text-white">
              {CATEGORY_LABELS[session.config.category]}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                aiCount > 0
                  ? 'bg-violet-100 text-violet-800'
                  : 'bg-blue-50 text-blue-800'
              }`}
            >
              {sourceBadgeLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              Dijawab: {stats.answered} / {stats.total}
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Benar: {stats.correct}
            </span>
            <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
              Salah: {stats.wrong}
            </span>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800">
              Akurasi: {stats.pct}%
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Question Jump Strip & Controls */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {session.questions.map((q, idx) => {
              const ans = session.answers[q.id];
              const isActive = idx === currentIndex;
              let pillClass =
                'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100';
              if (ans) {
                pillClass = ans.isCorrect
                  ? 'border-emerald-300 bg-emerald-100 text-emerald-900'
                  : 'border-red-300 bg-red-100 text-red-900';
              }
              if (isActive) {
                pillClass += ' ring-2 ring-blue-600 ring-offset-1 font-bold';
              }
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-8 min-w-[32px] rounded-lg border px-2 text-xs font-semibold transition-all ${pillClass}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCheatSheetOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100"
            >
              <BookOpen className="h-3.5 w-3.5" />
              {cheatSheetOpen ? 'Tutup Cheat Sheet' : 'Cheat Sheet'}
            </button>

            <button
              type="button"
              disabled={isCompleting}
              onClick={handleCompleteSession}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {isCompleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Flag className="h-3.5 w-3.5" />
              )}
              Selesaikan Sesi
            </button>
          </div>
        </div>
      </section>

      {/* Optional Notice Banner */}
      {session.notice && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{session.notice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 sm:text-sm">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Cheat Sheet Drawer */}
      {cheatSheetOpen && (
        <CheatSheetDrawer
          key={currentQuestion.moduleId}
          isOpen={cheatSheetOpen}
          onClose={() => setCheatSheetOpen(false)}
          modules={sessionModules}
          activeModuleId={currentQuestion.moduleId}
        />
      )}

      {/* Main Question Workspace */}
      {activeReadingPassage ? (
        <div className="space-y-3">
          {/* Mobile Sticky Tab Switcher for Reading */}
          <div className="sticky top-[62px] z-20 flex gap-2 rounded-xl bg-slate-100/95 p-1 backdrop-blur-sm lg:hidden">
            <button
              type="button"
              onClick={() => setMobileReadingTab('passage')}
              className={`flex-1 rounded-xl border py-2 text-xs font-bold ${
                mobileReadingTab === 'passage'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              Teks Bacaan
            </button>
            <button
              type="button"
              onClick={() => setMobileReadingTab('question')}
              className={`flex-1 rounded-xl border py-2 text-xs font-bold ${
                mobileReadingTab === 'question'
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              Pertanyaan ({currentIndex + 1}/{stats.total})
            </button>
          </div>

          <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
            <div
              className={`lg:col-span-6 lg:sticky lg:top-20 ${
                mobileReadingTab === 'passage' ? 'block' : 'hidden lg:block'
              }`}
            >
              <ReadingPane
                passage={activeReadingPassage}
                evidenceQuote={currentAnswer ? currentQuestion.evidenceQuote : undefined}
              />
            </div>

            <div
              className={`space-y-4 lg:col-span-6 ${
                mobileReadingTab === 'question' ? 'block' : 'hidden lg:block'
              }`}
            >
              <QuestionCard
                question={currentQuestion}
                questionIndex={currentIndex}
                totalQuestions={stats.total}
                answer={currentAnswer}
                isEvaluating={isEvaluating}
                onSelectAnswer={handleSelectAnswer}
              />
            </div>
          </div>
        </div>
      ) : activeListeningBundle ? (
        activeListeningBundle.questionIds.length > 1 ? (
          <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5 lg:sticky lg:top-20">
              <ListeningPlayer
                key={activeListeningBundle.audioGroupId}
                bundle={activeListeningBundle}
                questionNumbers={activeListeningQuestionNumbers}
                activeQuestionId={currentQuestion.id}
                activeEvidenceQuote={currentAnswer ? currentQuestion.evidenceQuote : undefined}
                isCurrentQuestionAnswered={Boolean(currentAnswer)}
                isSessionCompleted={Boolean(session.completedAt)}
                playCount={listeningPlayCounts[activeListeningBundle.audioGroupId] ?? 0}
                onAudioStarted={handleListeningAudioStarted}
                onSelectQuestionNumber={handleSelectBundleQuestion}
              />
            </div>

            <div className="lg:col-span-7">
              <QuestionCard
                question={currentQuestion}
                questionIndex={currentIndex}
                totalQuestions={stats.total}
                answer={currentAnswer}
                isEvaluating={isEvaluating}
                onSelectAnswer={handleSelectAnswer}
              />
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-4xl space-y-4">
            <ListeningPlayer
              key={activeListeningBundle.audioGroupId}
              bundle={activeListeningBundle}
              questionNumbers={activeListeningQuestionNumbers}
              activeQuestionId={currentQuestion.id}
              activeEvidenceQuote={currentAnswer ? currentQuestion.evidenceQuote : undefined}
              isCurrentQuestionAnswered={Boolean(currentAnswer)}
              isSessionCompleted={Boolean(session.completedAt)}
              playCount={listeningPlayCounts[activeListeningBundle.audioGroupId] ?? 0}
              onAudioStarted={handleListeningAudioStarted}
              onSelectQuestionNumber={handleSelectBundleQuestion}
            />
            <QuestionCard
              question={currentQuestion}
              questionIndex={currentIndex}
              totalQuestions={stats.total}
              answer={currentAnswer}
              isEvaluating={isEvaluating}
              onSelectAnswer={handleSelectAnswer}
            />
          </div>
        )
      ) : (
        <div className="mx-auto max-w-4xl">
          <QuestionCard
            question={currentQuestion}
            questionIndex={currentIndex}
            totalQuestions={stats.total}
            answer={currentAnswer}
            isEvaluating={isEvaluating}
            onSelectAnswer={handleSelectAnswer}
          />
        </div>
      )}

      {/* Prev / Next Navigation Footer */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
        >
          <ChevronLeft className="h-4 w-4" />
          Sebelumnya
        </button>

        <span className="text-xs font-semibold text-slate-500 sm:text-sm">
          Soal {currentIndex + 1} dari {stats.total}
        </span>

        {currentIndex < stats.total - 1 ? (
          <button
            type="button"
            onClick={() => setCurrentIndex((i) => Math.min(stats.total - 1, i + 1))}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 sm:text-sm"
          >
            Berikutnya
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            disabled={isCompleting}
            onClick={handleCompleteSession}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 sm:text-sm"
          >
            <CheckCircle2 className="h-4 w-4" />
            Lihat Hasil Sesi
          </button>
        )}
      </div>

      {/* Unobtrusive Keyboard Shortcut Bar */}
      <div className="hidden items-center justify-between gap-2 px-1 text-[11px] text-slate-500 sm:flex">
        <span className="inline-flex items-center gap-1.5">
          <Keyboard className="h-3.5 w-3.5" />
          {prefs.keyboardShortcuts
            ? 'Pintasan keyboard aktif: A–D atau 1–4 untuk memilih jawaban • Panah Kiri/Kanan atau Enter untuk berpindah soal'
            : 'Pintasan keyboard dinonaktifkan'}
        </span>
        <button
          type="button"
          onClick={() => updateStudyPrefs({ keyboardShortcuts: !prefs.keyboardShortcuts })}
          className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-semibold text-slate-700 hover:bg-slate-50"
        >
          {prefs.keyboardShortcuts ? 'Matikan Pintasan' : 'Aktifkan Pintasan'}
        </button>
      </div>
    </div>
  );
}
