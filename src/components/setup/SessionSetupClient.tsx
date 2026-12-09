'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  BookOpen,
  Check,
  Headphones,
  Layers,
  LayoutGrid,
  Loader2,
  Play,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import type { ModuleDifficultyCounts } from '@/lib/bank/selector';
import {
  CATEGORY_LABELS,
  type DifficultyLevel,
  type ListeningPartFilter,
  type ModuleMetadata,
  type SourceMode,
  type ToeflCategory,
} from '@/lib/types/toefl';

interface SessionSetupClientProps {
  modules: ModuleMetadata[];
  breakdowns: Record<ToeflCategory, Record<number, ModuleDifficultyCounts>>;
  listeningPartCounts: Record<ListeningPartFilter, ModuleDifficultyCounts>;
  categoryCounts: Record<ToeflCategory, number>;
  hasGeminiKey: boolean;
  geminiModel: string;
  initialCategory?: string;
  initialModules?: string;
}

const QUESTION_PRESETS = [5, 10, 15, 20, 30];

const LISTENING_PART_OPTIONS: Array<{
  value: ListeningPartFilter;
  title: string;
  desc: string;
}> = [
  { value: 'all', title: 'Semua Part (A, B, C)', desc: 'Urutan TOEFL ITP lengkap' },
  { value: 'A', title: 'Part A: Short Conversations', desc: 'Dialog singkat 2 baris' },
  { value: 'B', title: 'Part B: Longer Conversations', desc: 'Percakapan panjang (4 soal/audio)' },
  { value: 'C', title: 'Part C: Talks & Lectures', desc: 'Kuliah singkat (4 soal/audio)' },
];

const DIFFICULTY_OPTIONS: Array<{
  value: DifficultyLevel | 'campuran';
  label: string;
  desc: string;
}> = [
  { value: 'campuran', label: 'Campuran', desc: 'Gabungan semua tingkat kesulitan' },
  { value: 'dasar', label: 'Dasar (Pemanasan)', desc: 'Latihan pengenalan konsep & pola inti' },
  { value: 'menengah', label: 'Menengah', desc: 'Latihan konteks kalimat & strategi cepat' },
  { value: 'simulasi', label: 'Simulasi TOEFL', desc: 'Format standar TOEFL ITP / EPT kampus' },
];

function parseInitialCategory(raw?: string): ToeflCategory {
  if (raw === 'reading') return 'reading';
  if (raw === 'listening') return 'listening';
  return 'structure';
}

function parseInitialModules(raw: string | undefined, category: ToeflCategory, modules: ModuleMetadata[]): number[] {
  const validIds = new Set(
    modules.filter((m) => m.supportedCategories.includes(category)).map((m) => m.moduleId)
  );
  if (raw) {
    const parsed = raw
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && validIds.has(n));
    if (parsed.length > 0) return [...new Set(parsed)];
  }
  return [...validIds];
}

export function SessionSetupClient({
  modules,
  breakdowns,
  listeningPartCounts,
  categoryCounts,
  hasGeminiKey,
  geminiModel,
  initialCategory,
  initialModules,
}: SessionSetupClientProps) {
  const router = useRouter();

  const defaultCat = parseInitialCategory(initialCategory);
  const [category, setCategory] = useState<ToeflCategory>(defaultCat);
  const [selectedModules, setSelectedModules] = useState<number[]>(() =>
    parseInitialModules(initialModules, defaultCat, modules)
  );
  const [listeningPart, setListeningPart] = useState<ListeningPartFilter>('all');
  const [difficulty, setDifficulty] = useState<DifficultyLevel | 'campuran'>('campuran');
  const [questionCount, setQuestionCount] = useState<number>(defaultCat === 'reading' ? 10 : 15);
  const [sourceMode, setSourceMode] = useState<SourceMode>('local');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const relevantModules = useMemo(
    () => modules.filter((m) => m.supportedCategories.includes(category)),
    [modules, category]
  );

  const categoryBreakdown = breakdowns[category];
  const totalBankQuestions =
    categoryCounts.listening + categoryCounts.structure + categoryCounts.reading;

  const handleCategoryChange = (nextCat: ToeflCategory) => {
    setCategory(nextCat);
    setErrorMsg(null);
    const nextIds = modules
      .filter((m) => m.supportedCategories.includes(nextCat))
      .map((m) => m.moduleId);
    setSelectedModules(nextIds);
    if (nextCat === 'reading' && questionCount > 30) {
      setQuestionCount(10);
    } else if (nextCat === 'listening' && questionCount > 20) {
      setQuestionCount(15);
    }
  };

  const toggleModule = (moduleId: number) => {
    setErrorMsg(null);
    setSelectedModules((prev) =>
      prev.includes(moduleId) ? prev.filter((id) => id !== moduleId) : [...prev, moduleId].sort((a, b) => a - b)
    );
  };

  const selectAllRelevant = () => {
    setErrorMsg(null);
    setSelectedModules(relevantModules.map((m) => m.moduleId));
  };

  const clearModules = () => {
    setSelectedModules([]);
  };

  const { exactAvailable, totalInSelected } = useMemo(() => {
    if (selectedModules.length === 0) {
      return { exactAvailable: 0, totalInSelected: 0 };
    }
    if (category === 'listening') {
      const partStats = listeningPartCounts[listeningPart];
      return {
        exactAvailable: difficulty === 'campuran' ? partStats.total : partStats[difficulty],
        totalInSelected: partStats.total,
      };
    }

    let exact = 0;
    let total = 0;
    for (const modId of selectedModules) {
      const counts = categoryBreakdown[modId];
      if (!counts) continue;
      total += counts.total;
      exact += difficulty === 'campuran' ? counts.total : counts[difficulty];
    }
    return { exactAvailable: exact, totalInSelected: total };
  }, [selectedModules, category, listeningPartCounts, listeningPart, categoryBreakdown, difficulty]);

  const scopeSummaryLabel = useMemo(() => {
    if (selectedModules.length === 0) return 'Belum ada modul dipilih';
    if (selectedModules.length === 1) {
      const m = modules.find((item) => item.moduleId === selectedModules[0]);
      return `1 Modul: ${m?.title ?? `Modul ${selectedModules[0]}`}`;
    }
    if (selectedModules.length === relevantModules.length) {
      return `Seluruh Modul Aktif (${selectedModules.length} modul digabungkan)`;
    }
    return `${selectedModules.length} Modul Digabungkan (Modul ${selectedModules.join(', ')})`;
  }, [selectedModules, relevantModules.length, modules]);

  const handleStart = async () => {
    if (selectedModules.length === 0) {
      setErrorMsg('Pilih minimal satu modul sebelum memulai latihan.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const endpoint = sourceMode === 'local' ? '/api/session' : '/api/generate';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          moduleIds: selectedModules,
          difficulty,
          questionCount,
          sourceMode,
          ...(category === 'listening' ? { listeningPart } : {}),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || 'Gagal menyiapkan sesi latihan.');
        setIsSubmitting(false);
        return;
      }

      router.push(`/practice?sessionId=${encodeURIComponent(data.sessionId)}`);
    } catch {
      setErrorMsg('Terjadi kesalahan jaringan saat memulai sesi latihan.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Konfigurasi Sesi Latihan TOEFL
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Pilih Kategori, Modul &amp; Tingkat Kesulitan
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Gabungkan satu atau beberapa modul sesuai target belajar Anda. Identitas modul sumber tetap
          ditampilkan pada setiap soal untuk memudahkan evaluasi kelemahan.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left column: Controls */}
        <div className="space-y-6 lg:col-span-8">
          {/* 1. Category */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-bold text-slate-900">1. Kategori Latihan TOEFL</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => handleCategoryChange('structure')}
                className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all ${
                  category === 'structure'
                    ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <LayoutGrid className="h-5 w-5 text-blue-700" />
                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                    {categoryCounts.structure} Soal
                  </span>
                </div>
                <span className="mt-2.5 text-sm font-bold text-slate-900">
                  Structure &amp; Written Exp.
                </span>
                <span className="mt-0.5 text-xs text-slate-500">
                  Modul 1–7 • Incomplete &amp; Error ID
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleCategoryChange('reading')}
                className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all ${
                  category === 'reading'
                    ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-600/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <BookOpen className="h-5 w-5 text-emerald-700" />
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                    {categoryCounts.reading} Soal
                  </span>
                </div>
                <span className="mt-2.5 text-sm font-bold text-slate-900">
                  Reading Comprehension
                </span>
                <span className="mt-0.5 text-xs text-slate-500">
                  Modul 8 • 6 Bacaan Lengkap
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleCategoryChange('listening')}
                className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all ${
                  category === 'listening'
                    ? 'border-amber-600 bg-amber-50/80 ring-2 ring-amber-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <Headphones className="h-5 w-5 text-amber-700" />
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                    {categoryCounts.listening} Soal
                  </span>
                </div>
                <span className="mt-2.5 text-sm font-bold text-slate-900">
                  Listening Comprehension
                </span>
                <span className="mt-0.5 text-xs text-slate-500">
                  Modul 8 • Part A, B &amp; C (TTS Gratis)
                </span>
              </button>
            </div>
          </section>

          {/* 2. Module Scope */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">2. Cakupan Modul Pembelajaran</h2>
                <p className="text-xs text-slate-500">
                  Pilih 1 modul untuk fokus materi tertentu, beberapa modul, atau semua modul sekaligus.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={selectAllRelevant}
                  className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                >
                  Pilih Semua ({relevantModules.length})
                </button>
                <button
                  type="button"
                  onClick={clearModules}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {relevantModules.map((mod) => {
                const isSelected = selectedModules.includes(mod.moduleId);
                const stats = categoryBreakdown[mod.moduleId] ?? {
                  total: 0,
                  dasar: 0,
                  menengah: 0,
                  simulasi: 0,
                };
                return (
                  <button
                    key={mod.moduleId}
                    type="button"
                    onClick={() => toggleModule(mod.moduleId)}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                        isSelected
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-700">
                          <Layers className="h-3 w-3" />
                          Modul {mod.moduleId}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          {stats.total} soal
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm font-semibold text-slate-900">
                        {mod.title.replace(/^Modul \d+:\s*/, '')}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Dasar: {stats.dasar} &bull; Menengah: {stats.menengah} &bull; Simulasi:{' '}
                        {stats.simulasi}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Difficulty & Question Count */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-bold text-slate-900">
              3. Tingkat Kesulitan &amp; Jumlah Soal
            </h2>

            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {DIFFICULTY_OPTIONS.map((opt) => {
                const active = difficulty === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDifficulty(opt.value)}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      active
                        ? 'border-blue-600 bg-blue-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <span className="block text-sm font-bold text-slate-900">{opt.label}</span>
                    <span className="block text-xs text-slate-500">{opt.desc}</span>
                  </button>
                );
              })}
            </div>

            {category === 'listening' && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <span className="block text-sm font-semibold text-slate-900">
                  Fokus Part Listening TOEFL
                </span>
                <p className="text-xs text-slate-500">
                  Pilih campuran standar atau latih bagian tertentu secara khusus.
                </p>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {LISTENING_PART_OPTIONS.map((opt) => {
                    const active = listeningPart === opt.value;
                    const count = listeningPartCounts[opt.value]?.total ?? 0;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setListeningPart(opt.value)}
                        className={`rounded-xl border p-3 text-left transition-all ${
                          active
                            ? 'border-amber-600 bg-amber-50/70'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">{opt.title}</span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                            {count} soal
                          </span>
                        </div>
                        <span className="mt-0.5 block text-[11px] text-slate-500">{opt.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="block text-sm font-semibold text-slate-900">Jumlah Soal</span>
                  <span className="block text-xs text-slate-500">
                    {category === 'reading'
                      ? 'Soal dikelompokkan per teks bacaan (10 soal = 1 teks penuh).'
                      : category === 'listening'
                        ? 'Soal Listening dipilih berurutan sesuai grup audio Part A/B/C.'
                        : 'Soal dibagi merata lintas modul yang dipilih.'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {QUESTION_PRESETS.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setQuestionCount(num)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                        questionCount === num
                          ? 'bg-blue-700 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={questionCount}
                    aria-label="Jumlah soal kustom"
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        setQuestionCount(Math.max(1, Math.min(50, val)));
                      }
                    }}
                    className="w-16 rounded-lg border border-slate-300 px-2.5 py-1.5 text-center text-xs font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 4. Source Mode */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">4. Sumber Soal</h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  hasGeminiKey
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                {hasGeminiKey
                  ? `Gemini API Aktif (${geminiModel})`
                  : 'GEMINI_API_KEY belum diisi — Fallback Bank Lokal Aktif'}
              </span>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {(
                [
                  {
                    id: 'local',
                    title: 'Bank Soal Lokal',
                    desc: `Menggunakan ${totalBankQuestions} soal Structure, Reading, & Listening tervalidasi di workspace.`,
                    badge: 'Lokal',
                  },
                  {
                    id: 'hybrid',
                    title: 'Otomatis (AI + Fallback)',
                    desc: 'Membuat soal baru via Gemini API jika key tersedia, otomatis fallback ke Bank Lokal bila gagal/kosong.',
                    badge: 'Direkomendasikan',
                  },
                  {
                    id: 'ai',
                    title: 'Generate Baru (Gemini)',
                    desc: `Menghasilkan paket soal baru orisinal memakai model ${geminiModel} dengan validator ketat + fallback aman.`,
                    badge: hasGeminiKey ? 'AI Aktif' : 'Fallback Siap',
                  },
                ] as const
              ).map((mode) => {
                const active = sourceMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setSourceMode(mode.id)}
                    className={`rounded-xl border p-3.5 text-left transition-all ${
                      active
                        ? 'border-blue-600 bg-blue-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{mode.title}</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        <Sparkles className="h-2.5 w-2.5" />
                        {mode.badge}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{mode.desc}</p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right column: Summary & Start */}
        <aside className="lg:col-span-4">
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-bold text-slate-900">Ringkasan Sesi</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Kategori</dt>
                <dd className="font-semibold text-slate-900">{CATEGORY_LABELS[category]}</dd>
              </div>
              <div className="border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Cakupan Modul</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">{scopeSummaryLabel}</dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Tingkat Kesulitan</dt>
                <dd className="font-semibold capitalize text-slate-900">{difficulty}</dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Target Jumlah</dt>
                <dd className="font-semibold text-slate-900">{questionCount} Soal</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Ketersediaan Bank Lokal</dt>
                <dd className="text-right font-semibold text-blue-700">
                  {exactAvailable} soal cocok
                  {exactAvailable < totalInSelected && (
                    <span className="block text-[11px] font-normal text-slate-500">
                      (total {totalInSelected} di modul terpilih)
                    </span>
                  )}
                </dd>
              </div>
            </dl>

            {exactAvailable > 0 && exactAvailable < questionCount && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                Jumlah soal persis pada level ini ({exactAvailable}) lebih sedikit dari target (
                {questionCount}). Sistem akan melengkapi otomatis dari level lain di modul yang
                dipilih.
              </div>
            )}

            {errorMsg && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleStart}
              disabled={isSubmitting || selectedModules.length === 0}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {sourceMode === 'local'
                    ? 'Menyiapkan Soal...'
                    : 'Membuat Soal Baru dengan Gemini AI (10–20 dtk)...'}
                </>
              ) : sourceMode === 'local' ? (
                <>
                  <Play className="h-4 w-4" />
                  Mulai Latihan Sekarang
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Kumpulan Soal Baru
                </>
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
