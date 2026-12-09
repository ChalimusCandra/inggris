'use client';

import { Sparkles } from 'lucide-react';
import type {
  ClientQuestion,
  OptionKey,
  SessionAnswerRecord,
} from '@/lib/types/toefl';
import { ExplanationBox } from './ExplanationBox';
import { OptionList } from './OptionList';
import { WrittenExpText } from './WrittenExpText';

interface QuestionCardProps {
  question: ClientQuestion;
  questionIndex: number;
  totalQuestions: number;
  answer?: SessionAnswerRecord;
  isEvaluating?: boolean;
  onSelectAnswer: (questionId: string, letter: OptionKey) => void;
}

const SUBTYPE_LABELS: Record<ClientQuestion['subType'], string> = {
  incomplete_sentence: 'Structure (Incomplete Sentence)',
  written_expression: 'Written Expression (Pilih yang SALAH)',
  warmup_drill: 'Pemanasan Dasar Modul',
  listening_part_a: 'Listening Part A',
  listening_part_b: 'Listening Part B',
  listening_part_c: 'Listening Part C',
  reading_comprehension: 'Reading Comprehension',
};

const DIFFICULTY_LABELS: Record<ClientQuestion['difficulty'], string> = {
  dasar: 'Dasar',
  menengah: 'Menengah',
  simulasi: 'Simulasi TOEFL',
};

export function QuestionCard({
  question,
  questionIndex,
  totalQuestions,
  answer,
  isEvaluating,
  onSelectAnswer,
}: QuestionCardProps) {
  const isReading = question.category === 'reading';
  const isListening = question.category === 'listening';
  const isWrittenExp = question.subType === 'written_expression';

  return (
    <article
      className={`rounded-2xl border bg-white p-5 shadow-sm transition-colors sm:p-6 ${
        answer
          ? answer.isCorrect
            ? 'border-emerald-300 border-l-4 border-l-emerald-600'
            : 'border-red-300 border-l-4 border-l-red-600'
          : 'border-slate-200'
      }`}
    >
      {/* Metadata Badges (preserving source module identity!) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-md bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
            Soal {questionIndex + 1} / {totalQuestions}
          </span>
          <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
            {question.moduleName}
          </span>
          <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            {SUBTYPE_LABELS[question.subType]}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
            {question.topicTag}
          </span>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
            {DIFFICULTY_LABELS[question.difficulty]}
          </span>
          {question.source === 'ai_generated' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-bold text-violet-800">
              <Sparkles className="h-3 w-3" />
              AI Gemini
            </span>
          )}
        </div>
      </div>

      {/* Question Prompt */}
      <div className="my-5">
        {isWrittenExp ? (
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500">
              Klik kata/frasa bergaris bawah [A]–[D] yang salah, atau pilih melalui tombol di bawah:
            </p>
            <WrittenExpText
              prompt={question.prompt}
              chosen={answer?.chosen}
              correct={question.correct}
              disabled={isEvaluating}
              onSelect={(letter) => onSelectAnswer(question.id, letter)}
            />
          </div>
        ) : (
          <p className="text-base font-medium leading-relaxed text-slate-900 sm:text-lg">
            {question.prompt}
          </p>
        )}
      </div>

      {/* Options */}
      <OptionList
        options={question.options}
        chosen={answer?.chosen}
        correct={question.correct}
        disabled={isEvaluating}
        singleColumn={isReading || isListening}
        onSelect={(letter) => onSelectAnswer(question.id, letter)}
      />

      {/* Instant Explanation */}
      {answer && question.correct && question.explanation && (
        <ExplanationBox
          chosen={answer.chosen}
          correct={question.correct}
          explanation={question.explanation}
          optionsCompletedByApp={question.optionsCompletedByApp}
        />
      )}
    </article>
  );
}
