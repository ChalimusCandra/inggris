import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';

const OptionKeySchema = z.enum(['A', 'B', 'C', 'D']);
const ToeflCategorySchema = z.enum(['listening', 'structure', 'reading']);
const DifficultyLevelSchema = z.enum(['dasar', 'menengah', 'simulasi']);
const QuestionSubTypeSchema = z.enum([
  'incomplete_sentence',
  'written_expression',
  'warmup_drill',
  'listening_part_a',
  'listening_part_b',
  'listening_part_c',
  'reading_comprehension',
]);
const QuestionSourceSchema = z.enum([
  'local_curated',
  'local_udayana',
  'local_modul',
  'ai_generated',
]);

const BaseQuestionSchema = z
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
    explanation: z.object({
      rule: z.string().min(10),
      correctReason: z.string().min(10),
      whyWrong: z.object({
        A: z.string().min(5).optional(),
        B: z.string().min(5).optional(),
        C: z.string().min(5).optional(),
        D: z.string().min(5).optional(),
      }),
      correction: z.string().optional(),
    }),
  })
  .superRefine((q, ctx) => {
    for (const key of ['A', 'B', 'C', 'D']) {
      if (key !== q.correct && !q.explanation.whyWrong[key]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Question ${q.id} missing whyWrong[${key}]`,
        });
      }
    }
    if (q.subType === 'written_expression') {
      const matches = [...q.prompt.matchAll(/\[\[([A-D])\|([^\]]+)\]\]/g)];
      const letters = matches.map((m) => m[1]).join(',');
      if (letters !== 'A,B,C,D') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Question ${q.id} written_expression markers mismatch: ${letters}`,
        });
      }
      for (const [, letter, phrase] of matches) {
        if (q.options[letter] !== phrase) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Question ${q.id} option[${letter}]="${q.options[letter]}" != marker "${phrase}"`,
          });
        }
      }
    }
  });

const ReadingPassageBundleSchema = z.object({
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
});

const ListeningBundleSchema = z.object({
  audioGroupId: z.string().min(1),
  part: z.enum(['A', 'B', 'C']),
  title: z.string().min(3),
  moduleId: z.number().int().min(1).max(8),
  moduleName: z.string().min(3),
  topicTag: z.string().min(2),
  difficulty: DifficultyLevelSchema,
  source: QuestionSourceSchema,
  turns: z
    .array(
      z.object({
        speaker: z.string().min(1),
        voiceRole: z.enum(['male_1', 'female_1', 'male_2', 'narrator']),
        text: z.string().min(2),
      })
    )
    .min(2),
  keyEvidenceText: z.string().optional(),
  questions: z.array(BaseQuestionSchema).min(1),
});

const bankDir = path.join(process.cwd(), 'src', 'data', 'bank');

function readJson(filename) {
  return JSON.parse(fs.readFileSync(path.join(bankDir, filename), 'utf8'));
}

const seenIds = new Set();
let totalQuestions = 0;

function checkUnique(q) {
  if (seenIds.has(q.id)) {
    throw new Error(`Duplicate question id: ${q.id}`);
  }
  seenIds.add(q.id);
  totalQuestions += 1;
}

for (const file of ['structure-html.json', 'structure-modul.json', 'structure-udayana.json']) {
  const data = z.array(BaseQuestionSchema).parse(readJson(file));
  data.forEach(checkUnique);
  console.log(`PASS ${file}: ${data.length} questions`);
}

const readingBundles = z.array(ReadingPassageBundleSchema).parse(readJson('reading-bank.json'));
let completedCount = 0;
for (const b of readingBundles) {
  for (const q of b.questions) {
    if (q.readingPassageId !== b.passageId) {
      throw new Error(`Reading question ${q.id} mismatch passageId`);
    }
    if (q.optionsCompletedByApp) completedCount += 1;
    checkUnique(q);
  }
}
console.log(
  `PASS reading-bank.json: ${readingBundles.length} passages, ${readingBundles.reduce((s, b) => s + b.questions.length, 0)} questions (optionsCompletedByApp=${completedCount})`
);

const listeningBundles = z.array(ListeningBundleSchema).parse(readJson('listening-bank.json'));
for (const b of listeningBundles) {
  for (const q of b.questions) {
    if (q.listeningGroupId !== b.audioGroupId) {
      throw new Error(`Listening question ${q.id} mismatch audioGroupId`);
    }
    checkUnique(q);
  }
}
console.log(
  `PASS listening-bank.json: ${listeningBundles.length} audio groups, ${listeningBundles.reduce((s, b) => s + b.questions.length, 0)} questions`
);

console.log(`ALL BANK FILES VALIDATED SUCCESSFULLY: ${totalQuestions} unique questions total.`);
