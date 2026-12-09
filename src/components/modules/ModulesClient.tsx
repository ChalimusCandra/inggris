'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  FileText,
  Headphones,
  Layers,
  PlayCircle,
  Search,
  Sparkles,
} from 'lucide-react';
import type { ModuleMetadata, ToeflCategory } from '@/lib/types/toefl';

type FilterCategory = 'all' | ToeflCategory;

const CATEGORY_LABELS: Record<FilterCategory, string> = {
  all: 'Semua Modul',
  structure: 'Structure & Written Expression',
  reading: 'Reading Comprehension',
  listening: 'Listening Comprehension',
};

function CategoryBadge({ category }: { category: ToeflCategory }) {
  const styles: Record<ToeflCategory, string> = {
    structure: 'bg-blue-50 text-blue-700 border-blue-200',
    reading: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    listening: 'bg-amber-50 text-amber-800 border-amber-200',
  };
  const labels: Record<ToeflCategory, string> = {
    structure: 'Structure & Written Exp.',
    reading: 'Reading',
    listening: 'Listening',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[category]}`}
    >
      {labels[category]}
    </span>
  );
}

export function ModulesClient({ modules }: { modules: ModuleMetadata[] }) {
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<number[]>([1]);

  const filteredModules = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return modules.filter((mod) => {
      const matchesCat =
        selectedCategory === 'all' || mod.supportedCategories.includes(selectedCategory);
      if (!matchesCat) return false;
      if (!query) return true;

      const haystack = [
        mod.title,
        mod.subtitle,
        mod.summary,
        ...mod.keyTopics,
        ...mod.cheatSheetSections.flatMap((s) => [s.title, s.formula ?? '', ...s.points]),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [modules, selectedCategory, searchQuery]);

  const toggleExpand = (moduleId: number) => {
    setExpandedIds((prev) =>
      prev.includes(moduleId) ? prev.filter((id) => id !== moduleId) : [...prev, moduleId]
    );
  };

  const expandAll = () => setExpandedIds(filteredModules.map((m) => m.moduleId));
  const collapseAll = () => setExpandedIds([]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              <BookOpen className="h-3.5 w-3.5" />
              Referensi Materi &amp; Cheat Sheet (Modul 1–8)
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              Pustaka Materi TOEFL Terstruktur
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Ringkasan aturan, rumus cepat, tabel pengecualian, dan strategi yang diekstrak langsung
              dari file sumber di folder <code className="rounded bg-slate-100 px-1">modul/</code>.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={expandAll}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Buka Semua
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Tutup Semua
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {(['all', 'structure', 'reading', 'listening'] as FilterCategory[]).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-blue-700 text-white shadow-sm'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari aturan, rumus, atau topik..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Module Cards */}
      {filteredModules.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Tidak ada modul yang cocok dengan filter atau kata kunci pencarian tersebut.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredModules.map((mod) => {
            const isExpanded = expandedIds.includes(mod.moduleId);
            return (
              <article
                key={mod.moduleId}
                id={`modul-${mod.moduleId}`}
                className="scroll-mt-20 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
                          <Layers className="h-3 w-3" />
                          Modul {mod.moduleId}
                        </span>
                        {mod.supportedCategories.map((cat) => (
                          <CategoryBadge key={cat} category={cat} />
                        ))}
                        <span className="text-xs font-medium text-slate-500">
                          {mod.embeddedExerciseCount} soal sumber
                        </span>
                      </div>

                      <h2 className="text-lg font-bold text-slate-900 sm:text-xl">{mod.title}</h2>
                      <p className="text-sm font-medium text-slate-600">{mod.subtitle}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        href={`/setup?modules=${mod.moduleId}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800"
                      >
                        <PlayCircle className="h-4 w-4" />
                        Latih Modul
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleExpand(mod.moduleId)}
                        aria-expanded={isExpanded}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <span>{isExpanded ? 'Tutup' : 'Cheat Sheet'}</span>
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{mod.summary}</p>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                      <Sparkles className="h-3.5 w-3.5" />
                      Bobot Ujian:
                    </span>
                    <span>{mod.examWeightNote}</span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {mod.keyTopics.map((topic) => (
                      <span
                        key={topic}
                        className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/70 p-5 sm:p-6">
                    <div className="space-y-5">
                      {mod.cheatSheetSections.map((section) => (
                        <div
                          key={section.title}
                          className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
                        >
                          <h3 className="text-base font-bold text-slate-900">{section.title}</h3>

                          {section.formula && (
                            <div className="mt-2 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-900 sm:text-sm">
                              Rumus Kunci: {section.formula}
                            </div>
                          )}

                          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                            {section.points.map((point, idx) => (
                              <li key={idx} className="leading-relaxed">
                                {point}
                              </li>
                            ))}
                          </ul>

                          {section.examples && section.examples.length > 0 && (
                            <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
                              <span className="block text-xs font-bold uppercase tracking-wider text-emerald-800">
                                Contoh Penerapan
                              </span>
                              <ul className="mt-1 space-y-1 text-xs text-emerald-950 sm:text-sm">
                                {section.examples.map((ex, idx) => (
                                  <li key={idx} className="font-mono text-xs sm:text-[13px]">
                                    {ex}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {section.table && (
                            <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
                              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                                <caption className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-semibold text-slate-600">
                                  {section.table.caption}
                                </caption>
                                <thead>
                                  <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-800">
                                    {section.table.headers.map((header) => (
                                      <th key={header} className="px-3 py-2 font-semibold">
                                        {header}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {section.table.rows.map((row, rIdx) => (
                                    <tr key={rIdx} className="hover:bg-slate-50/70">
                                      {row.map((cell, cIdx) => (
                                        <td key={cIdx} className="px-3 py-2 text-slate-700">
                                          {cell}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      ))}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
                        <div className="flex flex-wrap items-center gap-2">
                          <FileText className="h-3.5 w-3.5" />
                          <span>Sumber asli:</span>
                          {mod.sourceFiles.map((file) => (
                            <code
                              key={file}
                              className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[11px] text-slate-700"
                            >
                              {file}
                            </code>
                          ))}
                        </div>
                        {mod.supportedCategories.includes('listening') && (
                          <span className="inline-flex items-center gap-1 text-amber-700">
                            <Headphones className="h-3.5 w-3.5" />
                            Mendukung mode Listening Part A/B/C
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
