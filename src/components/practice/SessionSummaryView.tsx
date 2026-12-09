'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Loader2,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  type ClientSessionPayload,
  type SessionSummaryData,
} from '@/lib/types/toefl';
import { ListeningReviewPanel } from './ListeningReviewPanel';
import { QuestionCard } from './QuestionCard';
import { ReadingReviewPanel } from './ReadingReviewPanel';

interface SessionSummaryViewProps {
  session: ClientSessionPayload;
  summary: SessionSummaryData;
  onStartNewSet: () => Promise<void>;
  onGenerateAiSet: () => Promise<void>;
  onRetryWrong: (wrongQuestionIds: string[]) => Promise<void>;
  isStartingAction: boolean;
}

export function SessionSummaryView({
  session,
  summary,
  onStartNewSet,
  onGenerateAiSet,
  onRetryWrong,
  isStartingAction,
}: SessionSummaryViewProps) {
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('all');

  const wrongQuestionIds = session.questions
    .filter((q) => {
      const ans = session.answers[q.id];
      return ans && !ans.isCorrect;
    })
    .map((q) => q.id);

  const displayedQuestions = session.questions.filter((q) => {
    if (reviewFilter === 'all') return true;
    const ans = session.answers[q.id];
    return !ans || !ans.isCorrect;
  });

  return (
    <div className="space-y-6">
      {/* Score Overview */}
      <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 via-blue-950 to-blue-900 p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-blue-100">
              <Award className="h-3.5 w-3.5" />
              Ringkasan Hasil Latihan
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Akurasi Sesi: {summary.accuracyPct}%
            </h1>
            <p className="mt-1 text-sm text-blue-100/90">
              Kategori <span className="font-semibold">{CATEGORY_LABELS[summary.category]}</span>{' '}
              &bull; {summary.answeredCount} dari {summary.totalQuestions} soal dijawab.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={isStartingAction}
              onClick={onGenerateAiSet}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-900 shadow-sm hover:bg-blue-50 disabled:opacity-60 sm:text-sm"
            >
              {isStartingAction ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 text-violet-700" />
              )}
              Generate Kumpulan Soal Baru
            </button>

            <button
              type="button"
              disabled={isStartingAction}
              onClick={onStartNewSet}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20 disabled:opacity-60 sm:text-sm"
            >
              <RefreshCw className="h-4 w-4" />
              Latih Paket Lain
            </button>

            {wrongQuestionIds.length > 0 && (
              <button
                type="button"
                disabled={isStartingAction}
                onClick={() => onRetryWrong(wrongQuestionIds)}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-400/20 px-4 py-2.5 text-xs font-bold text-amber-100 hover:bg-amber-400/30 disabled:opacity-60 sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                Ulangi Soal Salah ({wrongQuestionIds.length})
              </button>
            )}

            <Link
              href="/setup"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20 sm:text-sm"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Setup Baru
            </Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/15 pt-5 sm:grid-cols-4">
          <div className="rounded-xl bg-white/10 px-4 py-3">
            <span className="block text-xs text-blue-200">Total Soal</span>
            <span className="mt-0.5 block text-xl font-bold">{summary.totalQuestions}</span>
          </div>
          <div className="rounded-xl bg-emerald-500/20 px-4 py-3">
            <span className="flex items-center gap-1 text-xs text-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" /> Benar
            </span>
            <span className="mt-0.5 block text-xl font-bold">{summary.correctCount}</span>
          </div>
          <div className="rounded-xl bg-red-500/20 px-4 py-3">
            <span className="flex items-center gap-1 text-xs text-red-200">
              <XCircle className="h-3.5 w-3.5" /> Salah
            </span>
            <span className="mt-0.5 block text-xl font-bold">{summary.wrongCount}</span>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-3">
            <span className="block text-xs text-blue-200">Akurasi</span>
            <span className="mt-0.5 block text-xl font-bold">{summary.accuracyPct}%</span>
          </div>
        </div>
      </section>

      {/* Breakdown per Modul & Weak Topics */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-base font-bold text-slate-900">Hasil Berdasarkan Modul</h2>
          <div className="mt-4 space-y-3">
            {summary.moduleBreakdown.map((mod) => (
              <div
                key={mod.moduleId}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">{mod.moduleName}</span>
                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                    {mod.accuracyPct}%
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${mod.accuracyPct}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                  <span>
                    Benar: <strong className="text-emerald-700">{mod.correct}</strong> &bull; Salah:{' '}
                    <strong className="text-red-700">{mod.wrong}</strong> dari {mod.total} soal
                  </span>
                  <Link
                    href={`/modules#modul-${mod.moduleId}`}
                    className="font-semibold text-blue-700 hover:underline"
                  >
                    Buka Materi
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <h2 className="text-base font-bold text-slate-900">
              Materi yang Perlu Dipelajari Kembali
            </h2>
          </div>

          {summary.weakTopics.length === 0 ? (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              Luar biasa! Tidak ada topik yang dijawab salah pada sesi ini.
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {summary.weakTopics.map((topic) => (
                <div
                  key={`${topic.moduleId}-${topic.topicTag}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 px-3.5 py-2.5"
                >
                  <div>
                    <span className="block text-xs font-bold text-amber-900">
                      Modul {topic.moduleId} &bull; {topic.topicTag}
                    </span>
                    <span className="block text-xs text-amber-800">
                      Salah {topic.wrong} dari {topic.total} soal ({topic.accuracyPct}% akurat)
                    </span>
                  </div>
                  <Link
                    href={`/modules#modul-${topic.moduleId}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Pelajari
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Review List */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">Review Soal &amp; Pembahasan</h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setReviewFilter('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                reviewFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Semua ({session.questions.length})
            </button>
            <button
              type="button"
              onClick={() => setReviewFilter('wrong')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                reviewFilter === 'wrong'
                  ? 'bg-red-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Salah / Belum Dijawab (
              {session.questions.filter((q) => !session.answers[q.id]?.isCorrect).length})
            </button>
          </div>
        </div>

        {displayedQuestions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Semua soal pada sesi ini sudah dijawab dengan benar!
          </div>
        ) : (
          <div className="space-y-4">
            {displayedQuestions.map((q) => {
              const origIndex = session.questions.findIndex((item) => item.id === q.id);
              const ans = session.answers[q.id];
              const listeningBundle = (session.listeningBundles ?? []).find(
                (b) => b.audioGroupId === q.listeningGroupId
              );
              const readingPassage = (session.readingPassages ?? []).find(
                (p) => p.passageId === q.readingPassageId
              );
              return (
                <div key={q.id} className="space-y-2">
                  {!ans && (
                    <div className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                      Soal #{origIndex + 1} belum dijawab sebelum sesi diakhiri. Jawaban benar: (
                      {q.correct})
                    </div>
                  )}
                  <QuestionCard
                    question={q}
                    questionIndex={origIndex}
                    totalQuestions={session.questions.length}
                    answer={
                      ans ??
                      (q.correct
                        ? {
                            questionId: q.id,
                            moduleId: q.moduleId,
                            topicTag: q.topicTag,
                            chosen: q.correct,
                            correct: q.correct,
                            isCorrect: true,
                          }
                        : undefined)
                    }
                    onSelectAnswer={() => {}}
                  />
                  {readingPassage && (
                    <ReadingReviewPanel
                      passage={readingPassage}
                      evidenceQuote={q.evidenceQuote}
                    />
                  )}
                  {listeningBundle && (
                    <ListeningReviewPanel
                      bundle={listeningBundle}
                      evidenceQuote={q.evidenceQuote}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
