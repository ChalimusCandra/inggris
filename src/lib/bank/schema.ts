import { z } from 'zod';

export const OptionKeySchema = z.enum(['A', 'B', 'C', 'D']);

export const ToeflCategorySchema = z.enum(['listening', 'structure', 'reading']);

export const DifficultyLevelSchema = z.enum(['dasar', 'menengah', 'simulasi']);

export const QuestionSubTypeSchema = z.enum([
  'incomplete_sentence',
  'written_expression',
  'warmup_drill',
  'listening_part_a',
  'listening_part_b',
  'listening_part_c',
  'reading_comprehension',
]);

export const QuestionSourceSchema = z.enum([
  'local_curated',
  'local_udayana',
  'local_modul',
  'ai_generated',
]);

export const QuestionExplanationSchema = z.object({
  rule: z.string().min(10, 'Aturan pembahasan minimal 10 karakter'),
  correctReason: z.string().min(10, 'Alasan jawaban benar minimal 10 karakter'),
  whyWrong: z.object({
    A: z.string().min(5).optional(),
    B: z.string().min(5).optional(),
    C: z.string().min(5).optional(),
    D: z.string().min(5).optional(),
  }),
  correction: z.string().optional(),
});

export const BaseQuestionSchema = z
  .object({
    id: z.string().min(1),
    category: ToeflCategorySchema,
    subType: QuestionSubTypeSchema,
    moduleId: z.number().int().min(1).max(8),
    moduleName: z.string().min(3),
    topicTag: z.string().min(2),
    difficulty: DifficultyLevelSchema,
    source: QuestionSourceSchema,
    sourceFile: z.string().optional(),
    optionsCompletedByApp: z.boolean().optional(),
    readingPassageId: z.string().optional(),
    listeningGroupId: z.string().optional(),
    evidenceQuote: z.string().optional(),
    prompt: z.string().min(5),
    options: z.object({
      A: z.string().min(1),
      B: z.string().min(1),
      C: z.string().min(1),
      D: z.string().min(1),
    }),
    correct: OptionKeySchema,
    explanation: QuestionExplanationSchema,
  })
  .superRefine((q, ctx) => {
    const keys: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
    for (const key of keys) {
      if (key !== q.correct && !q.explanation.whyWrong[key]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Soal ${q.id}: penjelasan whyWrong untuk opsi pengecoh ${key} wajib diisi`,
          path: ['explanation', 'whyWrong', key],
        });
      }
    }

    if (q.subType === 'written_expression') {
      const markerMatches = [...q.prompt.matchAll(/\[\[([A-D])\|([^\]]+)\]\]/g)];
      const foundLabels = markerMatches.map((m) => m[1]);
      if (foundLabels.join(',') !== 'A,B,C,D') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Soal Written Expression ${q.id} harus memiliki segmen [[A|...]] sampai [[D|...]] berurutan`,
          path: ['prompt'],
        });
      }
    }
  });

export const ReadingPassageBundleSchema = z
  .object({
    passageId: z.string().min(1),
    title: z.string().min(3),
    moduleId: z.number().int().min(1).max(8),
    moduleName: z.string().min(3),
    topicTag: z.string().min(2),
    difficulty: DifficultyLevelSchema,
    source: QuestionSourceSchema,
    sourceFile: z.string().optional(),
    paragraphs: z.array(z.string().min(20)).min(1),
    numberedLines: z.array(z.string().min(1)).optional(),
    questions: z.array(BaseQuestionSchema).min(1),
  })
  .superRefine((bundle, ctx) => {
    for (const q of bundle.questions) {
      if (q.category !== 'reading' || q.readingPassageId !== bundle.passageId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Soal ${q.id} tidak terhubung ke readingPassageId ${bundle.passageId}`,
        });
      }
    }
  });

export const ListeningTurnSchema = z.object({
  speaker: z.string().min(1),
  voiceRole: z.enum(['male_1', 'female_1', 'male_2', 'narrator']),
  text: z.string().min(2),
});

export const ListeningBundleSchema = z
  .object({
    audioGroupId: z.string().min(1),
    part: z.enum(['A', 'B', 'C']),
    title: z.string().min(3),
    moduleId: z.number().int().min(1).max(8),
    moduleName: z.string().min(3),
    topicTag: z.string().min(2),
    difficulty: DifficultyLevelSchema,
    source: QuestionSourceSchema,
    turns: z.array(ListeningTurnSchema).min(2),
    keyEvidenceText: z.string().optional(),
    questions: z.array(BaseQuestionSchema).min(1),
  })
  .superRefine((bundle, ctx) => {
    for (const q of bundle.questions) {
      if (q.category !== 'listening' || q.listeningGroupId !== bundle.audioGroupId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Soal ${q.id} tidak terhubung ke listeningGroupId ${bundle.audioGroupId}`,
        });
      }
    }
  });
