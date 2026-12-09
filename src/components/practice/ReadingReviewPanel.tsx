'use client';

import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import type { ClientReadingPassage } from '@/lib/types/toefl';
import { ReadingPane } from './ReadingPane';

interface ReadingReviewPanelProps {
  passage: ClientReadingPassage;
  evidenceQuote?: string;
}

export function ReadingReviewPanel({ passage, evidenceQuote }: ReadingReviewPanelProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 px-4 py-3">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900 hover:underline"
      >
        <BookOpen className="h-3.5 w-3.5" />
        {expanded ? 'Sembunyikan Teks Bacaan' : `Buka Teks Bacaan (${passage.title})`}
        {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {expanded && (
        <div className="mt-3">
          <ReadingPane passage={passage} evidenceQuote={evidenceQuote} />
        </div>
      )}
    </div>
  );
}
