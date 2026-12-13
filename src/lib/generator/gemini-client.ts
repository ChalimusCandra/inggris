import { GoogleGenAI, type Interactions } from '@google/genai';

export type GeminiFailureCode =
  | 'missing_api_key'
  | 'auth_error'
  | 'rate_limit'
  | 'timeout'
  | 'api_error'
  | 'invalid_output';

export interface GeminiCallRequest {
  systemInstruction: string;
  userPrompt: string;
  jsonSchema: Record<string, unknown>;
  timeoutMs?: number;
}

export type GeminiCallResult =
  | {
      ok: true;
      text: string;
      modelUsed: string;
      switchedFromModel?: string;
    }
  | {
      ok: false;
      code: GeminiFailureCode;
      message: string;
      modelUsed: string;
    };

export type GeminiModelCaller = (req: GeminiCallRequest) => Promise<GeminiCallResult>;

const DEFAULT_ACTIVE_MODEL = 'gemini-4-hydrogen';
const BACKUP_FREE_TIER_MODEL = 'gemini-3.5-flash-lite';
const DEPRECATED_MODEL_PREFIXES = ['gemini-1.', 'gemini-2.0', 'gemini-2.5'];
const DEFAULT_TIMEOUT_MS = 45000;

export function resolveActiveGeminiModel(rawModel?: string): {
  model: string;
  substitutedFrom?: string;
} {
  const trimmed = rawModel?.trim();
  if (!trimmed) {
    return { model: DEFAULT_ACTIVE_MODEL };
  }
  const lower = trimmed.toLowerCase();
  if (DEPRECATED_MODEL_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    return { model: DEFAULT_ACTIVE_MODEL, substitutedFrom: trimmed };
  }
  return { model: trimmed };
}

export function getConfiguredGeminiApiKey(): string | null {
  const raw = process.env.GEMINI_API_KEY?.trim();
  return raw && raw.length > 0 ? raw : null;
}

export function hasConfiguredGeminiKey(): boolean {
  return getConfiguredGeminiApiKey() !== null;
}

export function classifyGeminiError(err: unknown): {
  code: GeminiFailureCode;
  message: string;
} {
  const rawMsg = err instanceof Error ? err.message : String(err);
  const lower = rawMsg.toLowerCase();

  if (
    lower.includes('timeout') ||
    lower.includes('timed out') ||
    lower.includes('aborted') ||
    lower.includes('continuationinterruptederror')
  ) {
    return {
      code: 'timeout',
      message: 'Permintaan ke Gemini API melewati batas waktu (timeout).',
    };
  }
  if (
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('api key not valid') ||
    lower.includes('permission denied') ||
    lower.includes('unauthorized')
  ) {
    return {
      code: 'auth_error',
      message: 'Autentikasi Gemini API ditolak (periksa validitas GEMINI_API_KEY).',
    };
  }
  if (lower.includes('429') || lower.includes('rate limit') || lower.includes('quota')) {
    return {
      code: 'rate_limit',
      message: 'Batas kuota / rate limit Gemini API tercapai sementara.',
    };
  }

  const sanitizedSummary = rawMsg
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);

  return {
    code: 'api_error',
    message: sanitizedSummary
      ? `Layanan Gemini API mengembalikan galat (${sanitizedSummary}).`
      : 'Layanan Gemini API sedang tidak tersedia atau mengembalikan galat.',
  };
}

function extractTextFromInteraction(response: {
  output_text?: string;
  steps?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
}): string {
  if (response.output_text && response.output_text.trim().length > 0) {
    return response.output_text;
  }
  const steps = response.steps ?? [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      const texts = step.content
        .filter((part) => part?.type === 'text' && typeof part.text === 'string')
        .map((part) => part.text as string);
      if (texts.length > 0) {
        return texts.join('\n');
      }
    }
  }
  return '';
}

async function streamStructuredInteraction(
  ai: GoogleGenAI,
  model: string,
  req: GeminiCallRequest,
  timeoutMs: number,
  thinkingLevel?: Interactions.ThinkingLevel
): Promise<string> {
  const stream = await ai.interactions.create(
    {
      model,
      input: req.userPrompt,
      system_instruction: req.systemInstruction,
      store: false,
      stream: true,
      ...(thinkingLevel ? { generation_config: { thinking_level: thinkingLevel } } : {}),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: req.jsonSchema,
      },
    },
    {
      timeout_ms: timeoutMs,
      retries: { strategy: 'none' },
    }
  );

  let deltaText = '';
  let completedBackupText = '';

  for await (const event of stream) {
    if (event.event_type === 'step.delta') {
      if (event.delta?.type === 'text' && event.delta.text) {
        deltaText += event.delta.text;
      }
    } else if (event.event_type === 'interaction.completed') {
      const candidate = extractTextFromInteraction(
        event.interaction as {
          output_text?: string;
          steps?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
        }
      );
      if (candidate) {
        completedBackupText = candidate;
      }
    } else if (event.event_type === 'error') {
      const errDetail = event.error?.message || event.error?.code || 'Stream error from Gemini';
      throw new Error(String(errDetail));
    }
  }

  return deltaText.trim().length > 0 ? deltaText : completedBackupText;
}

function isUnsupportedThinkingError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  const status = (err as { status?: number } | null)?.status;
  const mentionsThinking = msg.includes('thinking');
  const isBadRequest =
    status === 400 ||
    msg.includes('400') ||
    msg.includes('invalid') ||
    msg.includes('not supported') ||
    msg.includes('unsupported');
  return mentionsThinking && isBadRequest;
}

async function runSingleModel(
  ai: GoogleGenAI,
  model: string,
  req: GeminiCallRequest,
  timeoutMs: number
): Promise<GeminiCallResult> {
  const thinkingLevels: Array<Interactions.ThinkingLevel | undefined> = [
    'low',
    'minimal',
    undefined,
  ];

  try {
    let outputText = '';
    for (let i = 0; i < thinkingLevels.length; i++) {
      try {
        outputText = await streamStructuredInteraction(ai, model, req, timeoutMs, thinkingLevels[i]);
        break;
      } catch (err) {
        const hasNextFallback = i < thinkingLevels.length - 1;
        if (hasNextFallback && isUnsupportedThinkingError(err)) {
          continue;
        }
        throw err;
      }
    }

    if (!outputText.trim()) {
      return {
        ok: false,
        code: 'invalid_output',
        message: 'Gemini API mengembalikan respons kosong.',
        modelUsed: model,
      };
    }

    return {
      ok: true,
      text: outputText,
      modelUsed: model,
    };
  } catch (err) {
    const classified = classifyGeminiError(err);
    return {
      ok: false,
      code: classified.code,
      message: classified.message,
      modelUsed: model,
    };
  }
}

export async function callGeminiStructured(
  req: GeminiCallRequest
): Promise<GeminiCallResult> {
  const apiKey = getConfiguredGeminiApiKey();
  const { model } = resolveActiveGeminiModel(process.env.GEMINI_MODEL);

  if (!apiKey) {
    return {
      ok: false,
      code: 'missing_api_key',
      message: 'GEMINI_API_KEY belum diisi pada .env.local.',
      modelUsed: model,
    };
  }

  const ai = new GoogleGenAI({ apiKey });
  const timeoutMs = req.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const primaryResult = await runSingleModel(ai, model, req, timeoutMs);
  if (primaryResult.ok) {
    return primaryResult;
  }

  const shouldTryBackupModel =
    (primaryResult.code === 'rate_limit' ||
      primaryResult.code === 'timeout' ||
      primaryResult.code === 'api_error') &&
    model.toLowerCase() !== BACKUP_FREE_TIER_MODEL;

  if (shouldTryBackupModel) {
    const backupResult = await runSingleModel(ai, BACKUP_FREE_TIER_MODEL, req, timeoutMs);
    if (backupResult.ok) {
      return {
        ...backupResult,
        switchedFromModel: model,
      };
    }
    if (backupResult.code !== 'rate_limit') {
      return backupResult;
    }
  }

  return primaryResult;
}
