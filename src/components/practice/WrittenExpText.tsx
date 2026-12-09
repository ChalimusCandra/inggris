'use client';

import type { OptionKey } from '@/lib/types/toefl';

interface WrittenExpTextProps {
  prompt: string;
  chosen?: OptionKey;
  correct?: OptionKey;
  disabled?: boolean;
  onSelect: (letter: OptionKey) => void;
}

const SEGMENT_REGEX = /(\[\[[A-D]\|[^\]]+\]\])/g;
const PARSE_REGEX = /^\[\[([A-D])\|([^\]]+)\]\]$/;

export function WrittenExpText({
  prompt,
  chosen,
  correct,
  disabled,
  onSelect,
}: WrittenExpTextProps) {
  const parts = prompt.split(SEGMENT_REGEX);
  const isEvaluated = Boolean(chosen && correct);

  return (
    <p className="text-base leading-loose text-slate-900 sm:text-lg sm:leading-loose">
      {parts.map((part, idx) => {
        const match = part.match(PARSE_REGEX);
        if (!match) {
          return <span key={idx}>{part}</span>;
        }

        const letter = match[1] as OptionKey;
        const phrase = match[2];

        let stateClass =
          'border-blue-600 text-slate-900 hover:bg-blue-50 cursor-pointer';
        if (isEvaluated) {
          if (letter === correct) {
            stateClass =
              'border-emerald-600 bg-emerald-100/80 text-emerald-900 rounded px-1 font-semibold';
          } else if (letter === chosen && chosen !== correct) {
            stateClass =
              'border-red-600 bg-red-100/80 text-red-900 rounded px-1 line-through decoration-red-600';
          } else {
            stateClass = 'border-slate-400 text-slate-600';
          }
        }

        return (
          <button
            key={idx}
            type="button"
            disabled={disabled || isEvaluated}
            onClick={() => onSelect(letter)}
            title={`Pilih bagian [${letter}]`}
            className={`mx-0.5 inline-flex items-baseline gap-1 border-b-2 pb-0.5 font-medium transition-colors ${stateClass}`}
          >
            <span className="text-[11px] font-bold text-blue-700">[{letter}]</span>
            <span>{phrase}</span>
          </button>
        );
      })}
    </p>
  );
}
