import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Headphones,
  LayoutGrid,
  PlayCircle,
  Sparkles,
  Target,
} from 'lucide-react';
import { ProgressBackupControls } from '@/components/dashboard/ProgressBackupControls';
import { RecentSessionsSection } from '@/components/dashboard/RecentSessionsSection';
import { getBankCountsByCategory, READING_PASSAGE_BUNDLES } from '@/data/bank';
import { MODULES_DATA } from '@/data/modules';
import { buildDashboardAnalytics, readProgressDb } from '@/lib/storage/progress-repo';

export const dynamic = 'force-dynamic';

const CATEGORY_CARDS = [
  {
    id: 'listening' as const,
    title: 'Listening Comprehension',
    subtitle: 'Part A, B, & C • Audio TTS Gratis',
    description:
      'Latihan mendengarkan percakapan singkat, percakapan panjang, dan kuliah singkat dengan pengatur kecepatan dan transkrip tersembunyi.',
    icon: Headphones,
    accent: 'border-amber-200 bg-amber-50/60 text-amber-800',
    badgeSuffix: 'Aktif (TTS Gratis)',
  },
  {
    id: 'structure' as const,
    title: 'Structure & Written Expression',
    subtitle: 'Incomplete Sentences & Error Identification',
    description:
      'Latihan tata bahasa terarah dari Modul 1–7 dengan evaluasi langsung dan pembahasan Bahasa Indonesia per opsi.',
    icon: LayoutGrid,
    accent: 'border-blue-200 bg-blue-50/60 text-blue-800',
    badgeSuffix: 'Aktif Sekarang',
  },
  {
    id: 'reading' as const,
    title: 'Reading Comprehension',
    subtitle: 'Split-View Bacaan & Analisis Teks',
    description:
      'Latihan bacaan akademik TOEFL ITP dengan penomoran baris, strategi Question-First Scanning, dan soal terintegrasi.',
    icon: BookOpen,
    accent: 'border-emerald-200 bg-emerald-50/60 text-emerald-800',
    badgeSuffix: `${READING_PASSAGE_BUNDLES.length} Bacaan • Aktif`,
  },
];

export default async function DashboardPage() {
  const counts = getBankCountsByCategory();
  const totalBankQuestions = counts.listening + counts.structure + counts.reading;

  const progressDb = await readProgressDb();
  const analytics = buildDashboardAnalytics(progressDb);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 via-blue-950 to-blue-900 p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-blue-100">
              <Sparkles className="h-3.5 w-3.5" />
              TOEFL ITP / EPT Studio &bull; Modul Lokal, TTS &amp; AI Ready
            </span>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Personal TOEFL Practice Studio
            </h1>
            <p className="text-sm leading-relaxed text-blue-100/90 sm:text-base">
              Platform persiapan TOEFL ITP / EPT pribadi berbasis 8 modul pembelajaran dan bank soal
              lokal Anda, dilengkapi evaluasi instan, generator soal AI, serta analitik kelemahan.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/modules"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition-colors hover:bg-blue-50"
            >
              <BookOpen className="h-4 w-4 text-blue-700" />
              Baca Materi Modul 1–8
            </Link>
            <Link
              href="/setup"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
            >
              <PlayCircle className="h-4 w-4" />
              Setup Latihan
            </Link>
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/15 pt-5 sm:grid-cols-4">
          <div className="rounded-xl bg-white/10 px-4 py-3">
            <span className="block text-xs text-blue-200">Total Soal Dikerjakan</span>
            <span className="mt-0.5 block text-xl font-bold">
              {analytics.totalQuestionsAnswered} Soal
            </span>
            <span className="text-[11px] text-blue-200/80">
              Bank Lokal: {totalBankQuestions} soal
            </span>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-3">
            <span className="block text-xs text-blue-200">Akurasi Rata-rata Global</span>
            <span className="mt-0.5 block text-xl font-bold">
              {analytics.totalQuestionsAnswered > 0 ? `${analytics.overallAccuracyPct}%` : '—'}
            </span>
            <span className="text-[11px] text-blue-200/80">
              {analytics.totalCorrect} benar &bull; {analytics.totalWrong} salah
            </span>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-3">
            <span className="block text-xs text-blue-200">Total Sesi Selesai</span>
            <span className="mt-0.5 block text-xl font-bold">{analytics.totalSessions} Sesi</span>
            <span className="text-[11px] text-blue-200/80">Tersimpan otomatis</span>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-3">
            <span className="block text-xs text-blue-200">Modul Ternormalisasi</span>
            <span className="mt-0.5 block text-xl font-bold">{MODULES_DATA.length} Modul</span>
            <span className="text-[11px] text-blue-200/80">Structure, Reading, Listening</span>
          </div>
        </div>
      </section>

      {/* Quick Start by Category with Accuracy */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Performa &amp; Akses Cepat Kategori</h2>
          <Link
            href="/setup"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline sm:text-sm"
          >
            Pilih Cakupan Modul
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {CATEGORY_CARDS.map((card) => {
            const Icon = card.icon;
            const catStat = analytics.categoryStats[card.id];
            return (
              <Link
                key={card.id}
                href={`/setup?category=${card.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${card.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                      {counts[card.id]} Soal &bull; {card.badgeSuffix}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900 group-hover:text-blue-700">
                    {card.title}
                  </h3>
                  <p className="text-xs font-medium text-slate-500">{card.subtitle}</p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{card.description}</p>
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      {catStat.sessionsCount > 0
                        ? `${catStat.sessionsCount} sesi (${catStat.correctCount}/${catStat.attempts} benar)`
                        : 'Belum pernah dikerjakan'}
                    </span>
                    <span className="font-bold text-slate-900">
                      {catStat.attempts > 0 ? `${catStat.accuracyPct}%` : '—'}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${catStat.attempts > 0 ? catStat.accuracyPct : 0}%` }}
                    />
                  </div>
                  <span className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-blue-700">
                    Mulai Latihan <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Weak Topics Focus Widget */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Fokus Perbaikan (Materi Sering Salah)
              </h2>
              <p className="text-xs text-slate-500">
                Topik dengan tingkat akurasi terendah lintas seluruh sesi yang telah selesai.
              </p>
            </div>
          </div>
          <Link
            href="/modules"
            className="text-xs font-semibold text-blue-700 hover:underline sm:text-sm"
          >
            Buka Semua Materi
          </Link>
        </div>

        {analytics.weakTopics.length === 0 ? (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-900">
            <Target className="h-5 w-5 shrink-0 text-emerald-700" />
            <span>
              {analytics.totalSessions === 0
                ? 'Belum ada data kesalahan. Selesaikan latihan pertama untuk memetakan materi yang perlu diperkuat.'
                : 'Hebat! Belum ada topik dengan catatan salah pada riwayat latihan Anda.'}
            </span>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {analytics.weakTopics.slice(0, 6).map((topic) => {
              const targetCategory =
                MODULES_DATA.find((m) => m.moduleId === topic.moduleId)?.supportedCategories[0] ??
                'structure';
              return (
                <div
                  key={`${topic.moduleId}-${topic.topicTag}`}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-amber-900">
                        Modul {topic.moduleId}
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-red-700">
                        {topic.accuracyPct}% akurat
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900">{topic.topicTag}</p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Salah {topic.wrongCount} dari {topic.attempts} percobaan
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Link
                      href={`/modules#modul-${topic.moduleId}`}
                      className="flex-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-center text-xs font-semibold text-amber-950 hover:bg-amber-100"
                    >
                      Buka Materi
                    </Link>
                    <Link
                      href={`/setup?category=${targetCategory}&modules=${topic.moduleId}`}
                      className="flex-1 rounded-lg bg-blue-700 px-2.5 py-1.5 text-center text-xs font-bold text-white hover:bg-blue-800"
                    >
                      Latih Modul
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Module Snapshot & Per-Module Accuracy */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Akurasi &amp; Peta 8 Modul Pembelajaran
            </h2>
            <p className="text-xs text-slate-600 sm:text-sm">
              Pantau penguasaan tiap modul dari folder <code className="rounded bg-slate-100 px-1">modul/</code>{' '}
              dan langsung latih modul tertentu.
            </p>
          </div>
          <Link
            href="/modules"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Lihat Semua Cheat Sheet
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES_DATA.map((mod) => {
            const mStat = progressDb.moduleStats[String(mod.moduleId)];
            const hasData = Boolean(mStat && mStat.attempts > 0);
            const targetCat = mod.supportedCategories[0] ?? 'structure';

            return (
              <div
                key={mod.moduleId}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-700">Modul {mod.moduleId}</span>
                    {hasData ? (
                      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                        {mStat.accuracyPct}%
                      </span>
                    ) : (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    )}
                  </div>
                  <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-slate-900">
                    {mod.title.replace(/^Modul \d+:\s*/, '')}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {hasData
                      ? `${mStat.correctCount}/${mStat.attempts} benar (${mStat.wrongCount} salah)`
                      : `${mod.cheatSheetSections.length} cheat sheet • Belum diuji`}
                  </p>
                  {hasData && (
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{ width: `${mStat.accuracyPct}%` }}
                      />
                    </div>
                  )}
                </div>

                <div className="mt-3 flex gap-2 border-t border-slate-200/70 pt-2.5">
                  <Link
                    href={`/modules#modul-${mod.moduleId}`}
                    className="flex-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-center text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Materi
                  </Link>
                  <Link
                    href={`/setup?category=${targetCat}&modules=${mod.moduleId}`}
                    className="flex-1 rounded-md bg-slate-900 px-2 py-1 text-center text-[11px] font-semibold text-white hover:bg-slate-800"
                  >
                    Latih
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Sessions History */}
      <RecentSessionsSection sessions={progressDb.sessions} />

      {/* Local JSON Export / Import / Reset Controls */}
      <ProgressBackupControls
        hasSessions={progressDb.sessions.length > 0}
        updatedAt={progressDb.updatedAt}
      />
    </div>
  );
}
