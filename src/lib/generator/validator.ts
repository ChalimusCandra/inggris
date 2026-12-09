import crypto from 'node:crypto';
import { z } from 'zod';
import { MODULES_DATA } from '@/data/modules';
import {
  BaseQuestionSchema,
  DifficultyLevelSchema,
  ListeningBundleSchema,
  OptionKeySchema,
  QuestionExplanationSchema,
  ReadingPassageBundleSchema,
} from '@/lib/bank/schema';
import type {
  BaseQuestion,
  DifficultyLevel,
  ListeningBundle,
  ListeningPartFilter,
  OptionKey,
  ReadingPassageBundle,
  ToeflCategory,
} from '@/lib/types/toefl';

export interface ValidatedGenerationResult {
  ok: true;
  questions: BaseQuestion[];
  readingPassages: ReadingPassageBundle[];
  listeningBundles: ListeningBundle[];
}

export interface InvalidGenerationResult {
  ok: false;
  reason: string;
}

export type ValidationOutcome = ValidatedGenerationResult | InvalidGenerationResult;

const RawOptionsSchema = z.object({
  A: z.string().min(1),
  B: z.string().min(1),
  C: z.string().min(1),
  D: z.string().min(1),
});

const RawStructureItemSchema = z.object({
  subType: z.enum(['incomplete_sentence', 'written_expression']),
  moduleId: z.number().int().min(1).max(7),
  topicTag: z.string().min(2),
  difficulty: DifficultyLevelSchema,
  prompt: z.string().min(8),
  options: RawOptionsSchema,
  correct: OptionKeySchema,
  explanation: QuestionExplanationSchema,
});

const RawStructurePayloadSchema = z.object({
  questions: z.array(RawStructureItemSchema).min(1),
});

const RawReadingItemSchema = z.object({
  topicTag: z.string().min(2),
  difficulty: DifficultyLevelSchema,
  evidenceQuote: z.string().min(4).optional(),
  prompt: z.string().min(5),
  options: RawOptionsSchema,
  correct: OptionKeySchema,
  explanation: QuestionExplanationSchema,
});

const RawReadingPayloadSchema = z.object({
  title: z.string().min(3),
  moduleId: z.number().int().min(1).max(8).optional(),
  topicTag: z.string().min(2),
  difficulty: DifficultyLevelSchema,
  paragraphs: z.array(z.string().min(20)).min(2),
  questions: z.array(RawReadingItemSchema).min(1),
});

const RawListeningQuestionSchema = z.object({
  topicTag: z.string().min(2),
  difficulty: DifficultyLevelSchema,
  evidenceQuote: z.string().min(4).optional(),
  prompt: z.string().min(5),
  options: RawOptionsSchema,
  correct: OptionKeySchema,
  explanation: QuestionExplanationSchema,
});

const RawListeningPayloadSchema = z.object({
  bundles: z
    .array(
      z.object({
        part: z.enum(['A', 'B', 'C']),
        title: z.string().min(3),
        moduleId: z.number().int().min(1).max(8).optional(),
        topicTag: z.string().min(2),
        difficulty: DifficultyLevelSchema,
        keyEvidenceText: z.string().optional(),
        turns: z
          .array(
            z.object({
              speaker: z.string().min(1),
              voiceRole: z.enum(['male_1', 'female_1', 'male_2', 'narrator']),
              text: z.string().min(3),
            })
          )
          .min(2),
        questions: z.array(RawListeningQuestionSchema).min(1),
      })
    )
    .min(1),
});

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
}

function normalizeText(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function extractJsonPayload(rawText: string): unknown {
  const trimmed = rawText.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Respons Gemini bukan JSON valid.');
  }
}

function getModuleTitle(moduleId: number): string {
  const mod = MODULES_DATA.find((m) => m.moduleId === moduleId);
  return mod?.title ?? `Modul ${moduleId}`;
}

function hasDistinctOptions(options: Record<OptionKey, string>): boolean {
  const vals = (['A', 'B', 'C', 'D'] as OptionKey[]).map((k) =>
    options[k].trim().toLowerCase()
  );
  return new Set(vals).size === 4;
}

function validateWrittenExpressionAlignment(
  prompt: string,
  options: Record<OptionKey, string>
): string | null {
  const matches = [...prompt.matchAll(/\[\[([A-D])\|([^\]]+)\]\]/g)];
  if (matches.map((m) => m[1]).join(',') !== 'A,B,C,D') {
    return 'Segmen [[A|...]] sampai [[D|...]] tidak lengkap atau tidak berurutan.';
  }

  for (const match of matches) {
    const key = match[1] as OptionKey;
    const segment = match[2].trim().toLowerCase();
    const optText = options[key].trim().toLowerCase();
    if (!optText || (segment !== optText && !optText.includes(segment) && !segment.includes(optText))) {
      return `Opsi ${key} ("${options[key]}") tidak cocok dengan segmen [[${key}|${match[2]}]].`;
    }
  }
  return null;
}

function isDuplicatePrompt(prompt: string, seenNormalized: Set<string>): boolean {
  const norm = normalizeText(prompt);
  if (!norm || seenNormalized.has(norm)) return true;
  seenNormalized.add(norm);
  return false;
}

export function formatParagraphsToNumberedLines(
  paragraphs: string[],
  maxLineChars = 68
): string[] {
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/);
    let current = '';

    for (const word of words) {
      if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= maxLineChars) {
        current += ` ${word}`;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) {
      lines.push(current);
    }
  }

  return lines;
}

function checkQuoteInCorpus(quote: string | undefined, corpus: string): string | undefined {
  if (!quote) return undefined;
  const trimmed = quote.trim();
  if (trimmed.length < 6) return undefined;
  if (corpus.toLowerCase().includes(trimmed.toLowerCase())) {
    return trimmed;
  }
  // Check normalized overlap of meaningful words
  const words = normalizeText(trimmed)
    .split(' ')
    .filter((w) => w.length >= 4);
  if (words.length >= 3) {
    const normCorpus = normalizeText(corpus);
    const hits = words.filter((w) => normCorpus.includes(w)).length;
    if (hits / words.length >= 0.7) {
      return trimmed;
    }
  }
  return undefined;
}

export function validateStructureOutput(
  rawText: string,
  allowedModuleIds: number[],
  requestedDifficulty: DifficultyLevel | 'campuran',
  avoidPrompts: string[] = []
): ValidationOutcome {
  let parsedJson: unknown;
  try {
    parsedJson = extractJsonPayload(rawText);
  } catch (err) {
    return { ok: false, reason: (err as Error).message };
  }

  const parsed = RawStructurePayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return {
      ok: false,
      reason: `Skema Structure AI tidak valid: ${parsed.error.issues[0]?.message ?? 'unknown'}`,
    };
  }

  const allowedSet = new Set(allowedModuleIds.filter((id) => id >= 1 && id <= 7));
  const seenPrompts = new Set(avoidPrompts.map(normalizeText).filter(Boolean));
  const validatedQuestions: BaseQuestion[] = [];
  const itemErrors: string[] = [];

  for (let idx = 0; idx < parsed.data.questions.length; idx++) {
    const item = parsed.data.questions[idx];
    if (allowedSet.size > 0 && !allowedSet.has(item.moduleId)) {
      itemErrors.push(`Soal AI ke-${idx + 1} memakai moduleId ${item.moduleId} di luar modul terpilih.`);
      continue;
    }
    if (!hasDistinctOptions(item.options)) {
      itemErrors.push(`Soal AI ke-${idx + 1} memiliki opsi A–D yang kembar.`);
      continue;
    }
    if (isDuplicatePrompt(item.prompt, seenPrompts)) {
      itemErrors.push(`Soal AI ke-${idx + 1} mengulang prompt yang sudah ada.`);
      continue;
    }
    if (item.subType === 'written_expression') {
      const weErr = validateWrittenExpressionAlignment(item.prompt, item.options);
      if (weErr) {
        itemErrors.push(`Written Expression ke-${idx + 1}: ${weErr}`);
        continue;
      }
    } else if (!item.prompt.includes('____')) {
      itemErrors.push(`Incomplete Sentence ke-${idx + 1} belum memiliki tanda rumpang ______.`);
      continue;
    }

    const normalized: BaseQuestion = {
      id: makeId(`ai_str_${idx + 1}`),
      category: 'structure',
      subType: item.subType,
      moduleId: item.moduleId,
      moduleName: getModuleTitle(item.moduleId),
      topicTag: item.topicTag.trim(),
      difficulty:
        requestedDifficulty === 'campuran' ? item.difficulty : requestedDifficulty,
      source: 'ai_generated',
      prompt: item.prompt.trim(),
      options: {
        A: item.options.A.trim(),
        B: item.options.B.trim(),
        C: item.options.C.trim(),
        D: item.options.D.trim(),
      },
      correct: item.correct,
      explanation: {
        rule: item.explanation.rule.trim(),
        correctReason: item.explanation.correctReason.trim(),
        whyWrong: item.explanation.whyWrong,
        correction: item.explanation.correction?.trim() || undefined,
      },
    };

    const strictCheck = BaseQuestionSchema.safeParse(normalized);
    if (!strictCheck.success) {
      itemErrors.push(
        `Validasi ketat gagal pada soal ke-${idx + 1}: ${
          strictCheck.error.issues[0]?.message ?? 'invalid'
        }`
      );
      continue;
    }
    validatedQuestions.push(normalized);
  }

  const totalGenerated = parsed.data.questions.length;
  const minAcceptable = totalGenerated >= 4 ? totalGenerated - 1 : totalGenerated;
  if (validatedQuestions.length === 0 || validatedQuestions.length < minAcceptable) {
    return {
      ok: false,
      reason: itemErrors[0] ?? 'Seluruh soal Structure AI gagal validasi.',
    };
  }

  return {
    ok: true,
    questions: validatedQuestions,
    readingPassages: [],
    listeningBundles: [],
  };
}

export function validateReadingOutput(
  rawText: string,
  requestedDifficulty: DifficultyLevel | 'campuran'
): ValidationOutcome {
  let parsedJson: unknown;
  try {
    parsedJson = extractJsonPayload(rawText);
  } catch (err) {
    return { ok: false, reason: (err as Error).message };
  }

  const parsed = RawReadingPayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return {
      ok: false,
      reason: `Skema Reading AI tidak valid: ${parsed.error.issues[0]?.message ?? 'unknown'}`,
    };
  }

  const rawBundle = parsed.data;
  const fullCorpus = rawBundle.paragraphs.join(' ');
  const wordCount = fullCorpus.trim().split(/\s+/).length;
  if (wordCount < 110) {
    return {
      ok: false,
      reason: `Bacaan Reading AI terlalu pendek (${wordCount} kata, minimal 110 kata).`,
    };
  }

  const passageId = makeId('ai_read_p');
  // Scope question-level dedup to the current passage so standard stems ("What is the main topic...") across different passages are never rejected
  const seenPromptsInPassage = new Set<string>();
  const validatedQuestions: BaseQuestion[] = [];

  for (let idx = 0; idx < rawBundle.questions.length; idx++) {
    const q = rawBundle.questions[idx];
    if (!hasDistinctOptions(q.options)) {
      return { ok: false, reason: `Soal Reading ke-${idx + 1} memiliki opsi kembar.` };
    }
    if (isDuplicatePrompt(q.prompt, seenPromptsInPassage)) {
      return { ok: false, reason: `Soal Reading ke-${idx + 1} duplikat di bacaan yang sama.` };
    }

    const safeEvidence = checkQuoteInCorpus(q.evidenceQuote, fullCorpus);

    const normalizedQ: BaseQuestion = {
      id: makeId(`ai_read_q_${idx + 1}`),
      category: 'reading',
      subType: 'reading_comprehension',
      moduleId: 8,
      moduleName: getModuleTitle(8),
      topicTag: q.topicTag.trim(),
      difficulty: requestedDifficulty === 'campuran' ? q.difficulty : requestedDifficulty,
      source: 'ai_generated',
      readingPassageId: passageId,
      evidenceQuote: safeEvidence,
      prompt: q.prompt.trim(),
      options: {
        A: q.options.A.trim(),
        B: q.options.B.trim(),
        C: q.options.C.trim(),
        D: q.options.D.trim(),
      },
      correct: q.correct,
      explanation: {
        rule: q.explanation.rule.trim(),
        correctReason: q.explanation.correctReason.trim(),
        whyWrong: q.explanation.whyWrong,
      },
    };
    validatedQuestions.push(normalizedQ);
  }

  const bundle: ReadingPassageBundle = {
    passageId,
    title: rawBundle.title.trim(),
    moduleId: 8,
    moduleName: getModuleTitle(8),
    topicTag: rawBundle.topicTag.trim(),
    difficulty:
      requestedDifficulty === 'campuran' ? rawBundle.difficulty : requestedDifficulty,
    source: 'ai_generated',
    paragraphs: rawBundle.paragraphs.map((p) => p.trim()),
    numberedLines: formatParagraphsToNumberedLines(rawBundle.paragraphs),
    questions: validatedQuestions,
  };

  const strictCheck = ReadingPassageBundleSchema.safeParse(bundle);
  if (!strictCheck.success) {
    return {
      ok: false,
      reason: `Validasi paket Reading gagal: ${
        strictCheck.error.issues[0]?.message ?? 'invalid'
      }`,
    };
  }

  return {
    ok: true,
    questions: validatedQuestions,
    readingPassages: [bundle],
    listeningBundles: [],
  };
}

export function validateListeningOutput(
  rawText: string,
  requestedDifficulty: DifficultyLevel | 'campuran',
  partFilter: ListeningPartFilter = 'all'
): ValidationOutcome {
  let parsedJson: unknown;
  try {
    parsedJson = extractJsonPayload(rawText);
  } catch (err) {
    return { ok: false, reason: (err as Error).message };
  }

  const parsed = RawListeningPayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return {
      ok: false,
      reason: `Skema Listening AI tidak valid: ${parsed.error.issues[0]?.message ?? 'unknown'}`,
    };
  }

  // Deduplicate by (spoken script + prompt) so Part A dialogs asking "What does the woman mean?" with different scripts remain valid
  const seenAudioQuestions = new Set<string>();
  const validatedBundles: ListeningBundle[] = [];
  const allQuestions: BaseQuestion[] = [];

  for (let bIdx = 0; bIdx < parsed.data.bundles.length; bIdx++) {
    const rawBundle = parsed.data.bundles[bIdx];
    if (partFilter !== 'all' && rawBundle.part !== partFilter) {
      return {
        ok: false,
        reason: `Bundle Listening ke-${bIdx + 1} menghasilkan Part ${rawBundle.part}, bukan Part ${partFilter}.`,
      };
    }

    const audioGroupId = makeId(`ai_list_${rawBundle.part.toLowerCase()}_${bIdx + 1}`);
    const turnCorpus = rawBundle.turns.map((t) => t.text).join(' ');
    const subType =
      rawBundle.part === 'A'
        ? 'listening_part_a'
        : rawBundle.part === 'B'
          ? 'listening_part_b'
          : 'listening_part_c';

    const bundleQuestions: BaseQuestion[] = [];
    for (let qIdx = 0; qIdx < rawBundle.questions.length; qIdx++) {
      const q = rawBundle.questions[qIdx];
      if (!hasDistinctOptions(q.options)) {
        return {
          ok: false,
          reason: `Soal Listening bundle ${bIdx + 1} #${qIdx + 1} memiliki opsi kembar.`,
        };
      }
      const compositeKey = `${normalizeText(turnCorpus)}::${normalizeText(q.prompt)}`;
      if (seenAudioQuestions.has(compositeKey)) {
        return {
          ok: false,
          reason: `Soal Listening bundle ${bIdx + 1} #${qIdx + 1} duplikat.`,
        };
      }
      seenAudioQuestions.add(compositeKey);

      bundleQuestions.push({
        id: makeId(`ai_lq_${bIdx + 1}_${qIdx + 1}`),
        category: 'listening',
        subType,
        moduleId: 8,
        moduleName: getModuleTitle(8),
        topicTag: q.topicTag.trim(),
        difficulty: requestedDifficulty === 'campuran' ? q.difficulty : requestedDifficulty,
        source: 'ai_generated',
        listeningGroupId: audioGroupId,
        evidenceQuote: checkQuoteInCorpus(q.evidenceQuote, turnCorpus),
        prompt: q.prompt.trim(),
        options: {
          A: q.options.A.trim(),
          B: q.options.B.trim(),
          C: q.options.C.trim(),
          D: q.options.D.trim(),
        },
        correct: q.correct,
        explanation: {
          rule: q.explanation.rule.trim(),
          correctReason: q.explanation.correctReason.trim(),
          whyWrong: q.explanation.whyWrong,
        },
      });
    }

    const bundle: ListeningBundle = {
      audioGroupId,
      part: rawBundle.part,
      title: rawBundle.title.trim(),
      moduleId: 8,
      moduleName: getModuleTitle(8),
      topicTag: rawBundle.topicTag.trim(),
      difficulty:
        requestedDifficulty === 'campuran' ? rawBundle.difficulty : requestedDifficulty,
      source: 'ai_generated',
      turns: rawBundle.turns.map((t) => ({
        speaker: t.speaker.trim(),
        voiceRole: t.voiceRole,
        text: t.text.trim(),
      })),
      keyEvidenceText: checkQuoteInCorpus(rawBundle.keyEvidenceText, turnCorpus),
      questions: bundleQuestions,
    };

    const strictCheck = ListeningBundleSchema.safeParse(bundle);
    if (!strictCheck.success) {
      return {
        ok: false,
        reason: `Validasi bundle Listening gagal: ${
          strictCheck.error.issues[0]?.message ?? 'invalid'
        }`,
      };
    }

    validatedBundles.push(bundle);
    allQuestions.push(...bundleQuestions);
  }

  return {
    ok: true,
    questions: allQuestions,
    readingPassages: [],
    listeningBundles: validatedBundles,
  };
}

export function validateGeneratedOutputByCategory(
  category: ToeflCategory,
  rawText: string,
  options: {
    moduleIds: number[];
    difficulty: DifficultyLevel | 'campuran';
    listeningPart?: ListeningPartFilter;
    avoidPrompts?: string[];
  }
): ValidationOutcome {
  if (category === 'structure') {
    return validateStructureOutput(
      rawText,
      options.moduleIds,
      options.difficulty,
      options.avoidPrompts
    );
  }
  if (category === 'reading') {
    return validateReadingOutput(rawText, options.difficulty);
  }
  return validateListeningOutput(
    rawText,
    options.difficulty,
    options.listeningPart ?? 'all'
  );
}
