'use client';

import { BookMarked, CheckCircle2, Info, XCircle } from 'lucide-react';
import type { OptionKey, QuestionExplanation } from '@/lib/types/toefl';

interface ExplanationBoxProps {
  chosen: OptionKey;
  correct: OptionKey;
  explanation: QuestionExplanation;
  optionsCompletedByApp?: boolean;
}

const LETTERS: OptionKey[] = ['A', 'B', 'C', 'D'];

export function ExplanationBox({
  chosen,
  correct,
  explanation,
  optionsCompletedByApp,
}: ExplanationBoxProps) {
  const isCorrect = chosen === correct;
  const chosenWrongReason = !isCorrect ? explanation.whyWrong[chosen] : undefined;
  const otherDistractors = LETTERS.filter(
    (l) => l !== correct && l !== chosen && Boolean(explanation.whyWrong[l])
  );

  return (
    <div
      className={`mt-5 space-y-3 rounded-xl border p-4 sm:p-5 ${
        isCorrect
          ? 'border-emerald-200 bg-emerald-50/70'
          : 'border-red-200 bg-red-50/60'
      }`}
    >
      {/* Status Title */}
      <div className="flex items-start gap-2.5">
        {isCorrect ? (
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        ) : (
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
        )}
        <div>
          <p
            className={`text-sm font-bold sm:text-base ${
              isCorrect ? 'text-emerald-900' : 'text-red-900'
            }`}
          >
            {isCorrect
              ? `Tepat Sekali! Jawaban Anda (${chosen}) Benar.`
              : `Kurang Tepat. Anda memilih (${chosen}), sedangkan jawaban yang benar adalah (${correct}).`}
          </p>
        </div>
      </div>

      {/* Why chosen is wrong */}
      {!isCorrect && chosenWrongReason && (
        <div className="rounded-lg border border-red-200 bg-white p-3 text-sm text-slate-800">
          <span className="block text-xs font-bold uppercase tracking-wide text-red-700">
            Mengapa Pilihan ({chosen}) Salah?
          </span>
          <p className="mt-1 leading-relaxed">{chosenWrongReason}</p>
        </div>
      )}

      {/* Why correct is right */}
      <div className="rounded-lg border border-emerald-200 bg-white p-3 text-sm text-slate-800">
        <span className="block text-xs font-bold uppercase tracking-wide text-emerald-700">
          Alasan Jawaban Benar ({correct})
        </span>
        <p className="mt-1 leading-relaxed">{explanation.correctReason}</p>
      </div>

      {/* Grammar / Strategy Rule */}
      <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-sm text-slate-800">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-800">
          <BookMarked className="h-3.5 w-3.5" />
          Konsep &amp; Aturan yang Diuji
        </span>
        <p className="mt-1 leading-relaxed">{explanation.rule}</p>
      </div>

      {/* Corrected full sentence */}
      {explanation.correction && (
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-800">
          <span className="block text-xs font-bold uppercase tracking-wide text-slate-600">
            Kalimat Lengkap yang Tepat
          </span>
          <p className="mt-1 font-medium text-slate-900">{explanation.correction}</p>
        </div>
      )}

      {/* Distractor Analysis */}
      {otherDistractors.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white/90 p-3 text-xs text-slate-700 sm:text-sm">
          <span className="block text-xs font-bold uppercase tracking-wide text-slate-600">
            Analisis Pilihan Lainnya
          </span>
          <ul className="mt-1.5 space-y-1">
            {otherDistractors.map((letter) => (
              <li key={letter} className="leading-relaxed">
                <strong className="text-slate-900">Opsi ({letter}):</strong>{' '}
                {explanation.whyWrong[letter]}
              </li>
            ))}
          </ul>
        </div>
      )}

      {optionsCompletedByApp && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Catatan sumber: Pada file PDF asli, soal ini hanya menyertakan kunci jawaban dan
            pembahasan tanpa pilihan A–D. Tiga opsi pengecoh dilengkapi oleh aplikasi agar selaras
            dengan bacaan.
          </span>
        </div>
      )}
    </div>
  );
}
