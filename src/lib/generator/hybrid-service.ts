import { selectLocalSessionContent } from '@/lib/bank/selector';
import {
  callGeminiStructured,
  type GeminiFailureCode,
  type GeminiModelCaller,
} from '@/lib/generator/gemini-client';
import {
  buildListeningPrompt,
  buildReadingPrompt,
  buildStructurePrompt,
  type PromptBuildOptions,
} from '@/lib/generator/prompt-builder';
import { validateGeneratedOutputByCategory } from '@/lib/generator/validator';
import type {
  BaseQuestion,
  ListeningBundle,
  PracticeSessionConfig,
  ReadingPassageBundle,
  SourceMode,
} from '@/lib/types/toefl';

export interface HybridGenerationOptions {
  excludeQuestionIds?: string[];
  avoidPrompts?: string[];
  avoidTopics?: string[];
  timeoutMs?: number;
  modelCaller?: GeminiModelCaller;
}

export interface HybridGenerationResult {
  questions: BaseQuestion[];
  readingPassages: ReadingPassageBundle[];
  listeningBundles: ListeningBundle[];
  usedFallback: boolean;
  fallbackReason?: GeminiFailureCode;
  sourceModeUsed: SourceMode;
  modelUsed?: string;
  notice?: string;
}

const DEFAULT_GENERATION_TIMEOUT_MS = 45000;

function getAiBatchCap(config: PracticeSessionConfig): number {
  if (config.category === 'structure') return Math.min(config.questionCount, 15);
  if (config.category === 'reading') return Math.min(config.questionCount, 10);
  return Math.min(config.questionCount, 10);
}

function buildCategoryPrompt(
  config: PracticeSessionConfig,
  targetCount: number,
  options?: PromptBuildOptions
) {
  if (config.category === 'structure') {
    return buildStructurePrompt(config, targetCount, options);
  }
  if (config.category === 'reading') {
    return buildReadingPrompt(config, targetCount, options);
  }
  return buildListeningPrompt(config, targetCount, options);
}

function formatFallbackNotice(code: GeminiFailureCode | undefined, message: string): string {
  if (code === 'missing_api_key') {
    return 'GEMINI_API_KEY belum terkonfigurasi di .env.local, sehingga sistem otomatis menyajikan soal dari Bank Soal Lokal.';
  }
  return `${message} Sesi otomatis dialihkan ke Bank Soal Lokal sebagai fallback.`;
}

interface SingleBatchOutcome {
  ok: boolean;
  questions: BaseQuestion[];
  readingPassages: ReadingPassageBundle[];
  listeningBundles: ListeningBundle[];
  failureCode?: GeminiFailureCode;
  failureMessage?: string;
  modelUsed?: string;
  switchedFromModel?: string;
}

async function generateSingleBatch(
  config: PracticeSessionConfig,
  targetCount: number,
  basePromptOpts: PromptBuildOptions,
  timeoutMs: number,
  modelCaller: GeminiModelCaller
): Promise<SingleBatchOutcome> {
  let lastFailureCode: GeminiFailureCode | undefined;
  let lastFailureMsg = 'Gagal menghasilkan soal dengan Gemini AI.';
  let lastModelUsed: string | undefined;
  let lastSwitchedFromModel: string | undefined;

  for (let attempt = 1; attempt <= 2; attempt++) {
    const promptOpts: PromptBuildOptions =
      attempt === 1
        ? basePromptOpts
        : {
            ...basePromptOpts,
            retryHint: `Percobaan sebelumnya gagal validasi (${lastFailureMsg}). Pastikan JSON valid dan semua aturan wajib terpenuhi.`,
          };

    const built = buildCategoryPrompt(config, targetCount, promptOpts);
    const apiRes = await modelCaller({
      systemInstruction: built.systemInstruction,
      userPrompt: built.userPrompt,
      jsonSchema: built.jsonSchema,
      timeoutMs,
    });

    lastModelUsed = apiRes.modelUsed;

    if (!apiRes.ok) {
      lastFailureCode = apiRes.code;
      lastFailureMsg = apiRes.message;
      if (
        apiRes.code === 'missing_api_key' ||
        apiRes.code === 'auth_error' ||
        apiRes.code === 'rate_limit' ||
        apiRes.code === 'timeout'
      ) {
        break;
      }
      continue;
    }

    lastSwitchedFromModel = apiRes.switchedFromModel;

    const validation = validateGeneratedOutputByCategory(config.category, apiRes.text, {
      moduleIds: config.moduleIds,
      difficulty: config.difficulty,
      listeningPart: config.listeningPart,
      avoidPrompts: basePromptOpts.avoidPrompts,
    });

    if (!validation.ok) {
      lastFailureCode = 'invalid_output';
      lastFailureMsg = validation.reason;
      continue;
    }

    const sliceCount = Math.min(targetCount, validation.questions.length);
    const trimmedQs = validation.questions.slice(0, sliceCount);
    const keepIds = new Set(trimmedQs.map((q) => q.id));

    return {
      ok: true,
      questions: trimmedQs,
      readingPassages: validation.readingPassages.map((p) => ({
        ...p,
        questions: p.questions.filter((q) => keepIds.has(q.id)),
      })),
      listeningBundles: validation.listeningBundles
        .map((b) => ({
          ...b,
          questions: b.questions.filter((q) => keepIds.has(q.id)),
        }))
        .filter((b) => b.questions.length > 0),
      modelUsed: apiRes.modelUsed,
      switchedFromModel: lastSwitchedFromModel,
    };
  }

  return {
    ok: false,
    questions: [],
    readingPassages: [],
    listeningBundles: [],
    failureCode: lastFailureCode ?? 'api_error',
    failureMessage: lastFailureMsg,
    modelUsed: lastModelUsed,
  };
}

export async function generateOrFallbackSessionContent(
  config: PracticeSessionConfig,
  options: HybridGenerationOptions = {}
): Promise<HybridGenerationResult> {
  const excludeIds = options.excludeQuestionIds ?? [];
  const avoidPrompts = options.avoidPrompts ?? [];
  const timeoutMs = options.timeoutMs ?? DEFAULT_GENERATION_TIMEOUT_MS;
  const modelCaller = options.modelCaller ?? callGeminiStructured;

  if (config.sourceMode === 'local') {
    const local = selectLocalSessionContent(config, excludeIds);
    return {
      questions: local.questions,
      readingPassages: local.readingPassages,
      listeningBundles: local.listeningBundles,
      usedFallback: false,
      sourceModeUsed: 'local',
      notice: local.notice,
    };
  }

  const aiTargetCount = getAiBatchCap(config);
  const basePromptOpts: PromptBuildOptions = {
    avoidPrompts,
    avoidTopics: options.avoidTopics,
  };

  let combinedQuestions: BaseQuestion[] = [];
  let combinedPassages: ReadingPassageBundle[] = [];
  let combinedBundles: ListeningBundle[] = [];
  let lastFailureCode: GeminiFailureCode | undefined;
  let lastFailureMsg = 'Gagal menghasilkan soal dengan Gemini AI.';
  let lastModelUsed: string | undefined;
  let switchedFromModel: string | undefined;

  // For Structure > 6 questions, run 2 smaller parallel batches so latency stays ~10-14s instead of 22s+
  if (config.category === 'structure' && aiTargetCount > 6) {
    const firstHalf = Math.ceil(aiTargetCount / 2);
    const secondHalf = aiTargetCount - firstHalf;

    const batchConfigs: Array<{ target: number; moduleIds: number[] }> = [
      { target: firstHalf, moduleIds: config.moduleIds },
      {
        target: secondHalf,
        moduleIds:
          config.moduleIds.length > 1
            ? [...config.moduleIds.slice(Math.floor(config.moduleIds.length / 2)), ...config.moduleIds.slice(0, Math.floor(config.moduleIds.length / 2))]
            : config.moduleIds,
      },
    ];

    const results = await Promise.all(
      batchConfigs.map((chunk, idx) =>
        generateSingleBatch(
          { ...config, moduleIds: chunk.moduleIds },
          chunk.target,
          {
            ...basePromptOpts,
            avoidTopics:
              idx === 1
                ? [...(basePromptOpts.avoidTopics ?? []), 'Gunakan variasi kalimat & konteks yang berbeda dari batch paralel']
                : basePromptOpts.avoidTopics,
          },
          timeoutMs,
          modelCaller
        )
      )
    );

    const seenPromptSet = new Set(
      avoidPrompts.map((p) => p.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim())
    );

    for (const r of results) {
      if (r.modelUsed) lastModelUsed = r.modelUsed;
      if (r.switchedFromModel) switchedFromModel = r.switchedFromModel;
      if (r.ok) {
        for (const q of r.questions) {
          const norm = q.prompt.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
          if (!seenPromptSet.has(norm)) {
            seenPromptSet.add(norm);
            combinedQuestions.push(q);
          }
        }
      } else {
        lastFailureCode = r.failureCode;
        lastFailureMsg = r.failureMessage ?? lastFailureMsg;
      }
    }
  } else {
    const single = await generateSingleBatch(
      config,
      aiTargetCount,
      basePromptOpts,
      timeoutMs,
      modelCaller
    );
    lastModelUsed = single.modelUsed;
    switchedFromModel = single.switchedFromModel;
    if (single.ok) {
      combinedQuestions = single.questions;
      combinedPassages = single.readingPassages;
      combinedBundles = single.listeningBundles;
    } else {
      lastFailureCode = single.failureCode;
      lastFailureMsg = single.failureMessage ?? lastFailureMsg;
    }
  }

  if (combinedQuestions.length > 0) {
    const finalAiQuestions = combinedQuestions.slice(0, config.questionCount);
    const finalKeepIds = new Set(finalAiQuestions.map((q) => q.id));
    const finalPassages = combinedPassages.map((p) => ({
      ...p,
      questions: p.questions.filter((q) => finalKeepIds.has(q.id)),
    }));
    const finalBundles = combinedBundles
      .map((b) => ({
        ...b,
        questions: b.questions.filter((q) => finalKeepIds.has(q.id)),
      }))
      .filter((b) => b.questions.length > 0);

    const switchNote = switchedFromModel
      ? ` (otomatis dialihkan karena kuota/gangguan pada ${switchedFromModel})`
      : '';

    if (finalAiQuestions.length < config.questionCount) {
      const remaining = config.questionCount - finalAiQuestions.length;
      const complement = selectLocalSessionContent(
        {
          ...config,
          questionCount: remaining,
        },
        [...excludeIds, ...finalAiQuestions.map((q) => q.id)]
      );

      const complementNotice =
        complement.questions.length > 0
          ? `Gemini AI menghasilkan ${finalAiQuestions.length} soal baru (${lastModelUsed ?? 'Gemini'}${switchNote}) dan ${complement.questions.length} soal pelengkap diambil dari Bank Soal Lokal.`
          : `Gemini AI menghasilkan ${finalAiQuestions.length} soal baru (${lastModelUsed ?? 'Gemini'}${switchNote}).`;

      return {
        questions: [...finalAiQuestions, ...complement.questions],
        readingPassages: [...finalPassages, ...complement.readingPassages],
        listeningBundles: [...finalBundles, ...complement.listeningBundles],
        usedFallback: false,
        sourceModeUsed: config.sourceMode,
        modelUsed: lastModelUsed,
        notice: complementNotice,
      };
    }

    return {
      questions: finalAiQuestions,
      readingPassages: finalPassages,
      listeningBundles: finalBundles,
      usedFallback: false,
      sourceModeUsed: config.sourceMode,
      modelUsed: lastModelUsed,
      notice: `Dihasilkan baru oleh Gemini AI (${lastModelUsed ?? 'Gemini'}${switchNote}).`,
    };
  }

  // Fallback to local bank transparently
  const fallbackLocal = selectLocalSessionContent(config, excludeIds);
  const notices = [formatFallbackNotice(lastFailureCode, lastFailureMsg)];
  if (fallbackLocal.notice) {
    notices.push(fallbackLocal.notice);
  }

  return {
    questions: fallbackLocal.questions,
    readingPassages: fallbackLocal.readingPassages,
    listeningBundles: fallbackLocal.listeningBundles,
    usedFallback: true,
    fallbackReason: lastFailureCode ?? 'api_error',
    sourceModeUsed: 'local',
    modelUsed: lastModelUsed,
    notice: notices.join(' '),
  };
}
