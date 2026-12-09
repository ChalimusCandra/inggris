'use client';

import { BookOpen, Type } from 'lucide-react';
import { EvidenceHighlightedText } from '@/components/common/EvidenceHighlightedText';
import { updateStudyPrefs, useStudyPrefs } from '@/lib/prefs/study-prefs';
import type { ClientReadingPassage } from '@/lib/types/toefl';

interface ReadingPaneProps {
  passage: ClientReadingPassage;
  evidenceQuote?: string;
}

export function ReadingPane({ passage, evidenceQuote }: ReadingPaneProps) {
  const prefs = useStudyPrefs();
  const isLarge = prefs.readingFont === 'large';
  const hasNumberedLines = Boolean(passage.numberedLines && passage.numberedLines.length > 0);

  return (
    <section className="reading-surface rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <BookOpen className="h-3.5 w-3.5" />
            Teks Bacaan Reading
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                updateStudyPrefs({ readingFont: isLarge ? 'normal' : 'large' })
              }
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
            >
              <Type className="h-3 w-3" />
              {isLarge ? 'Font Besar' : 'Font Normal'}
            </button>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
              {hasNumberedLines
                ? `${passage.numberedLines!.length} baris bernomor`
                : `${passage.paragraphs.length} paragraf`}
            </span>
          </div>
        </div>
        <h2 className="mt-1 text-base font-bold text-slate-900 sm:text-lg">{passage.title}</h2>
      </div>

      <div className="max-h-[68vh] overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
        {hasNumberedLines ? (
          <div
            className={`space-y-1.5 font-serif text-slate-800 ${
              isLarge ? 'text-[17px] leading-[1.85] sm:text-[18px]' : 'text-[14px] leading-relaxed sm:text-[15px]'
            }`}
          >
            {passage.numberedLines!.map((lineText, index) => {
              const lineNum = index + 1;
              const isMajor = lineNum === 1 || lineNum % 5 === 0;
              return (
                <div key={lineNum} className="flex items-baseline gap-3">
                  <span
                    className={`w-7 shrink-0 select-none text-right font-mono text-[11px] ${
                      isMajor ? 'font-bold text-blue-700' : 'text-slate-400'
                    }`}
                  >
                    {lineNum}
                  </span>
                  <span className="flex-1">
                    <EvidenceHighlightedText text={lineText} quote={evidenceQuote} />
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            className={`space-y-4 font-serif text-slate-800 ${
              isLarge ? 'text-[17px] leading-[1.85] sm:text-[18px]' : 'text-[15px] leading-relaxed sm:text-base'
            }`}
          >
            {passage.paragraphs.map((para, idx) => (
              <p key={idx}>
                <EvidenceHighlightedText text={para} quote={evidenceQuote} />
              </p>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
