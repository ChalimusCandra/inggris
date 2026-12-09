'use client';

import { CheckCircle2, XCircle } from 'lucide-react';
import type { OptionKey } from '@/lib/types/toefl';

interface OptionListProps {
  options: Record<OptionKey, string>;
  chosen?: OptionKey;
  correct?: OptionKey;
  disabled?: boolean;
  singleColumn?: boolean;
  onSelect: (letter: OptionKey) => void;
}

const LETTERS: OptionKey[] = ['A', 'B', 'C', 'D'];
const NUMBER_KEY_MAP: Record<OptionKey, string> = {
  A: '1',
  B: '2',
  C: '3',
  D: '4',
};

export function OptionList({
  options,
  chosen,
  correct,
  disabled,
  singleColumn = false,
  onSelect,
}: OptionListProps) {
  const isEvaluated = Boolean(chosen && correct);

  return (
    <div
      className={`grid gap-2.5 ${singleColumn ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}
    >
      {LETTERS.map((letter) => {
        const isCorrectOpt = isEvaluated && letter === correct;
        const isChosenWrong = isEvaluated && letter === chosen && chosen !== correct;

        let cardStyle =
          'border-slate-200 bg-white text-slate-800 hover:border-blue-500 hover:bg-blue-50/50 cursor-pointer';
        let badgeStyle = 'bg-slate-100 text-slate-700';

        if (isEvaluated) {
          if (isCorrectOpt) {
            cardStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-500/30';
            badgeStyle = 'bg-emerald-600 text-white';
          } else if (isChosenWrong) {
            cardStyle = 'border-red-500 bg-red-50 text-red-950 ring-1 ring-red-500/30';
            badgeStyle = 'bg-red-600 text-white';
          } else {
            cardStyle = 'border-slate-200 bg-slate-50/70 text-slate-500 opacity-75';
            badgeStyle = 'bg-slate-200 text-slate-500';
          }
        }

        return (
          <button
            key={letter}
            type="button"
            disabled={disabled || isEvaluated}
            title={`Pilih opsi ${letter} (Pintasan keyboard: ${letter} atau ${NUMBER_KEY_MAP[letter]})`}
            onClick={() => onSelect(letter)}
            className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-all ${cardStyle}`}
          >
            <span className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${badgeStyle}`}
              >
                {letter}
              </span>
              <span className="text-sm font-medium leading-snug sm:text-[15px]">
                {options[letter]}
              </span>
            </span>

            {isCorrectOpt && (
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Benar
              </span>
            )}
            {isChosenWrong && (
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-red-700">
                <XCircle className="h-4 w-4" />
                Pilihan Anda
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
