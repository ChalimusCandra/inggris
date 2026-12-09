import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { getModuleById, MODULES_DATA } from '@/data/modules';
import {
  DifficultyLevelSchema,
  QuestionSourceSchema,
  QuestionSubTypeSchema,
  ToeflCategorySchema,
} from '@/lib/bank/schema';
import {
  toClientSessionPayload,
  type StoredSessionData,
} from '@/lib/session/session-store';
import type {
  CategoryStat,
  ClientListeningBundle,
  ClientQuestion,
  ClientReadingPassage,
  ClientSessionPayload,
  DashboardAnalytics,
  ModuleStat,
  ProgressDatabase,
  SessionRecord,
  ToeflCategory,
  TopicStat,
} from '@/lib/types/toefl';

export const DEFAULT_PROGRESS_PATH = path.join(process.cwd(), 'storage', 'progress.json');
export const PROGRESS_SCHEMA_VERSION = 1;

const OptionKeySchema = z.enum(['A', 'B', 'C', 'D']);

const SessionAnswerRecordSchema = z.object({
  questionId: z.string().min(1),
  moduleId: z.number().int().min(1).max(8),
  topicTag: z.string().min(1),
  chosen: OptionKeySchema,
  correct: OptionKeySchema,
  isCorrect: z.boolean(),
});

const ArchivedExplanationSchema = z.object({
  rule: z.string(),
  correctReason: z.string(),
  whyWrong: z.record(z.string(), z.string()),
  correction: z.string().optional(),
});

const ClientQuestionSnapshotSchema = z.object({
  id: z.string().min(1),
  category: ToeflCategorySchema,
  subType: QuestionSubTypeSchema,
  moduleId: z.number().int().min(1).max(8),
  moduleName: z.string().min(1),
  topicTag: z.string().min(1),
  difficulty: DifficultyLevelSchema,
  source: QuestionSourceSchema,
  sourceFile: z.string().optional(),
  optionsCompletedByApp: z.boolean().optional(),
  readingPassageId: z.string().optional(),
  listeningGroupId: z.string().optional(),
  evidenceQuote: z.string().optional(),
  prompt: z.string().min(1),
  options: z.object({
    A: z.string(),
    B: z.string(),
    C: z.string(),
    D: z.string(),
  }),
  correct: OptionKeySchema.optional(),
  explanation: ArchivedExplanationSchema.optional(),
});

const ClientReadingPassageSchema = z.object({
  passageId: z.string().min(1),
  title: z.string().min(1),
  moduleId: z.number().int().min(1).max(8),
  moduleName: z.string().min(1),
  topicTag: z.string().min(1),
  difficulty: DifficultyLevelSchema,
  source: QuestionSourceSchema,
  sourceFile: z.string().optional(),
  paragraphs: z.array(z.string()),
  numberedLines: z.array(z.string()).optional(),
});

const ClientListeningBundleSchema = z.object({
  audioGroupId: z.string().min(1),
  part: z.enum(['A', 'B', 'C']),
  title: z.string().min(1),
  moduleId: z.number().int().min(1).max(8),
  moduleName: z.string().min(1),
  topicTag: z.string().min(1),
  difficulty: DifficultyLevelSchema,
  source: QuestionSourceSchema,
  turns: z.array(
    z.object({
      speaker: z.string(),
      voiceRole: z.enum(['male_1', 'female_1', 'male_2', 'narrator']),
      text: z.string(),
    })
  ),
  keyEvidenceText: z.string().optional(),
  questionIds: z.array(z.string()),
});

const SessionRecordSchema = z.object({
  sessionId: z.string().min(1),
  timestamp: z.string().min(1),
  category: ToeflCategorySchema,
  selectedModules: z.array(z.number().int().min(1).max(8)),
  difficulty: z.enum(['dasar', 'menengah', 'simulasi', 'campuran']),
  sourceMode: z.enum(['local', 'ai', 'hybrid']),
  usedFallback: z.boolean().optional(),
  listeningPart: z.enum(['all', 'A', 'B', 'C']).optional(),
  totalQuestions: z.number().int().min(0),
  answeredCount: z.number().int().min(0).optional(),
  correctCount: z.number().int().min(0),
  wrongCount: z.number().int().min(0),
  accuracyPct: z.number().min(0).max(100),
  answers: z.array(SessionAnswerRecordSchema),
  questions: z.array(ClientQuestionSnapshotSchema).optional(),
  readingPassages: z.array(ClientReadingPassageSchema).optional(),
  listeningBundles: z.array(ClientListeningBundleSchema).optional(),
});

export const ProgressDatabaseSchema = z.object({
  schemaVersion: z.number().int().min(1).default(PROGRESS_SCHEMA_VERSION),
  updatedAt: z.string().optional(),
  sessions: z.array(SessionRecordSchema),
  moduleStats: z.record(z.string(), z.unknown()).optional(),
  topicWeaknesses: z.record(z.string(), z.unknown()).optional(),
});

export function createEmptyProgressDb(): ProgressDatabase {
  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    sessions: [],
    moduleStats: {},
    topicWeaknesses: {},
  };
}

export function recomputeAggregates(sessions: SessionRecord[]): {
  moduleStats: Record<string, ModuleStat>;
  topicWeaknesses: Record<string, TopicStat>;
} {
  const modAcc = new Map<
    number,
    { attempts: number; correctCount: number; wrongCount: number }
  >();
  const topicAcc = new Map<
    string,
    { moduleId: number; topicTag: string; attempts: number; wrongCount: number }
  >();

  for (const mod of MODULES_DATA) {
    modAcc.set(mod.moduleId, { attempts: 0, correctCount: 0, wrongCount: 0 });
  }

  for (const session of sessions) {
    for (const ans of session.answers) {
      const m = modAcc.get(ans.moduleId) ?? { attempts: 0, correctCount: 0, wrongCount: 0 };
      m.attempts += 1;
      if (ans.isCorrect) m.correctCount += 1;
      else m.wrongCount += 1;
      modAcc.set(ans.moduleId, m);

      const tKey = `${ans.moduleId}::${ans.topicTag}`;
      const t = topicAcc.get(tKey) ?? {
        moduleId: ans.moduleId,
        topicTag: ans.topicTag,
        attempts: 0,
        wrongCount: 0,
      };
      t.attempts += 1;
      if (!ans.isCorrect) t.wrongCount += 1;
      topicAcc.set(tKey, t);
    }
  }

  const moduleStats: Record<string, ModuleStat> = {};
  for (const [moduleId, stats] of modAcc.entries()) {
    moduleStats[String(moduleId)] = {
      moduleId,
      attempts: stats.attempts,
      correctCount: stats.correctCount,
      wrongCount: stats.wrongCount,
      accuracyPct:
        stats.attempts > 0 ? Math.round((stats.correctCount / stats.attempts) * 100) : 0,
    };
  }

  const topicWeaknesses: Record<string, TopicStat> = {};
  for (const [key, stats] of topicAcc.entries()) {
    const correct = stats.attempts - stats.wrongCount;
    topicWeaknesses[key] = {
      moduleId: stats.moduleId,
      topicTag: stats.topicTag,
      attempts: stats.attempts,
      wrongCount: stats.wrongCount,
      accuracyPct: stats.attempts > 0 ? Math.round((correct / stats.attempts) * 100) : 0,
    };
  }

  return { moduleStats, topicWeaknesses };
}

export async function writeProgressDbAtomic(
  db: ProgressDatabase,
  filePath = DEFAULT_PROGRESS_PATH
): Promise<ProgressDatabase> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const sortedSessions = [...db.sessions].sort((a, b) =>
    b.timestamp.localeCompare(a.timestamp)
  );
  const aggregates = recomputeAggregates(sortedSessions);
  const nextDb: ProgressDatabase = {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    sessions: sortedSessions,
    moduleStats: aggregates.moduleStats,
    topicWeaknesses: aggregates.topicWeaknesses,
  };

  const tmpPath = `${filePath}.${Date.now()}.${crypto.randomBytes(3).toString('hex')}.tmp`;
  try {
    await fs.writeFile(tmpPath, JSON.stringify(nextDb, null, 2), 'utf8');
    await fs.rename(tmpPath, filePath);
  } catch (err) {
    await fs.rm(tmpPath, { force: true }).catch(() => {});
    throw err;
  }

  return nextDb;
}

export async function readProgressDb(
  filePath = DEFAULT_PROGRESS_PATH
): Promise<ProgressDatabase> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsedJson = JSON.parse(raw);
    const parsed = ProgressDatabaseSchema.safeParse(parsedJson);
    if (!parsed.success) {
      throw new Error(
        `Struktur storage/progress.json tidak valid: ${
          parsed.error.issues[0]?.message ?? 'unknown'
        }`
      );
    }
    const sessions = parsed.data.sessions as SessionRecord[];
    const aggregates = recomputeAggregates(sessions);
    return {
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      updatedAt: parsed.data.updatedAt ?? new Date().toISOString(),
      sessions: [...sessions].sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
      moduleStats: aggregates.moduleStats,
      topicWeaknesses: aggregates.topicWeaknesses,
    };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      return await writeProgressDbAtomic(createEmptyProgressDb(), filePath);
    }
    throw err;
  }
}

export function buildSessionRecordFromStored(session: StoredSessionData): SessionRecord {
  const clientPayload = toClientSessionPayload({
    ...session,
    completedAt: session.completedAt ?? new Date().toISOString(),
  });
  const answers = Object.values(session.answers);
  const answeredCount = answers.length;
  const correctCount = answers.filter((a) => a.isCorrect).length;
  const wrongCount = answers.filter((a) => !a.isCorrect).length;
  const accuracyPct =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  return {
    sessionId: session.sessionId,
    timestamp: clientPayload.completedAt ?? new Date().toISOString(),
    category: session.config.category,
    selectedModules: session.config.moduleIds,
    difficulty: session.config.difficulty,
    sourceMode: session.config.sourceMode,
    usedFallback: session.usedFallback,
    listeningPart: session.config.listeningPart,
    totalQuestions: session.questions.length,
    answeredCount,
    correctCount,
    wrongCount,
    accuracyPct,
    answers,
    questions: clientPayload.questions,
    readingPassages: clientPayload.readingPassages,
    listeningBundles: clientPayload.listeningBundles,
  };
}

export async function recordCompletedSession(
  session: StoredSessionData,
  filePath = DEFAULT_PROGRESS_PATH
): Promise<ProgressDatabase> {
  const db = await readProgressDb(filePath);
  const record = buildSessionRecordFromStored(session);

  const existingIdx = db.sessions.findIndex((s) => s.sessionId === record.sessionId);
  const nextSessions = [...db.sessions];
  if (existingIdx >= 0) {
    nextSessions[existingIdx] = record;
  } else {
    nextSessions.unshift(record);
  }

  return await writeProgressDbAtomic(
    {
      ...db,
      sessions: nextSessions,
    },
    filePath
  );
}

export function sessionRecordToClientPayload(record: SessionRecord): ClientSessionPayload | null {
  if (!record.questions || record.questions.length === 0) {
    return null;
  }

  const answerMap = Object.fromEntries(record.answers.map((a) => [a.questionId, a]));

  return {
    sessionId: record.sessionId,
    createdAt: record.timestamp,
    completedAt: record.timestamp,
    config: {
      category: record.category,
      moduleIds: record.selectedModules,
      difficulty: record.difficulty,
      questionCount: record.totalQuestions,
      sourceMode: record.sourceMode,
      ...(record.listeningPart ? { listeningPart: record.listeningPart } : {}),
    },
    usedFallback: Boolean(record.usedFallback),
    questions: record.questions as ClientQuestion[],
    readingPassages: (record.readingPassages ?? []) as ClientReadingPassage[],
    listeningBundles: (record.listeningBundles ?? []) as ClientListeningBundle[],
    answers: answerMap,
  };
}

export async function getSessionRecordById(
  sessionId: string,
  filePath = DEFAULT_PROGRESS_PATH
): Promise<SessionRecord | null> {
  const db = await readProgressDb(filePath);
  return db.sessions.find((s) => s.sessionId === sessionId) ?? null;
}

export async function importProgressDb(
  rawPayload: unknown,
  mode: 'merge' | 'replace' = 'merge',
  filePath = DEFAULT_PROGRESS_PATH
): Promise<{ ok: true; db: ProgressDatabase; importedCount: number } | { ok: false; error: string }> {
  const candidate =
    typeof rawPayload === 'object' &&
    rawPayload !== null &&
    'progress' in rawPayload &&
    typeof (rawPayload as { progress: unknown }).progress === 'object'
      ? (rawPayload as { progress: unknown }).progress
      : rawPayload;

  const parsed = ProgressDatabaseSchema.safeParse(candidate);
  if (!parsed.success) {
    return {
      ok: false,
      error: `Format file backup JSON tidak valid: ${
        parsed.error.issues[0]?.message ?? 'skema tidak sesuai'
      }`,
    };
  }

  const incoming = parsed.data.sessions as SessionRecord[];
  const current = await readProgressDb(filePath);

  let nextSessions: SessionRecord[];
  if (mode === 'replace') {
    const dedup = new Map<string, SessionRecord>();
    for (const s of incoming) dedup.set(s.sessionId, s);
    nextSessions = [...dedup.values()];
  } else {
    const merged = new Map<string, SessionRecord>();
    for (const s of current.sessions) merged.set(s.sessionId, s);
    for (const s of incoming) merged.set(s.sessionId, s);
    nextSessions = [...merged.values()];
  }

  const saved = await writeProgressDbAtomic(
    {
      ...current,
      sessions: nextSessions,
    },
    filePath
  );

  return {
    ok: true,
    db: saved,
    importedCount: incoming.length,
  };
}

export async function deleteSessionFromProgress(
  sessionId: string,
  filePath = DEFAULT_PROGRESS_PATH
): Promise<ProgressDatabase> {
  const db = await readProgressDb(filePath);
  const filtered = db.sessions.filter((s) => s.sessionId !== sessionId);
  return await writeProgressDbAtomic(
    {
      ...db,
      sessions: filtered,
    },
    filePath
  );
}

export async function resetProgressDb(
  filePath = DEFAULT_PROGRESS_PATH
): Promise<ProgressDatabase> {
  return await writeProgressDbAtomic(createEmptyProgressDb(), filePath);
}

export function buildDashboardAnalytics(db: ProgressDatabase): DashboardAnalytics {
  const categories: ToeflCategory[] = ['listening', 'structure', 'reading'];
  const categoryStats = {} as Record<ToeflCategory, CategoryStat>;

  for (const cat of categories) {
    categoryStats[cat] = {
      category: cat,
      sessionsCount: 0,
      attempts: 0,
      correctCount: 0,
      wrongCount: 0,
      accuracyPct: 0,
    };
  }

  let totalQuestionsAnswered = 0;
  let totalCorrect = 0;
  let totalWrong = 0;

  for (const session of db.sessions) {
    const stat = categoryStats[session.category];
    if (stat) {
      const answeredInSession = session.answeredCount ?? session.correctCount + session.wrongCount;
      stat.sessionsCount += 1;
      stat.attempts += answeredInSession;
      stat.correctCount += session.correctCount;
      stat.wrongCount += session.wrongCount;
    }

    const sessionAttempts = session.answeredCount ?? session.correctCount + session.wrongCount;
    totalQuestionsAnswered += sessionAttempts;
    totalCorrect += session.correctCount;
    totalWrong += session.wrongCount;
  }

  for (const cat of categories) {
    const c = categoryStats[cat];
    c.accuracyPct = c.attempts > 0 ? Math.round((c.correctCount / c.attempts) * 100) : 0;
  }

  const overallAccuracyPct =
    totalQuestionsAnswered > 0 ? Math.round((totalCorrect / totalQuestionsAnswered) * 100) : 0;

  const weakTopics = Object.values(db.topicWeaknesses)
    .filter((t) => t.wrongCount > 0)
    .sort((a, b) => a.accuracyPct - b.accuracyPct || b.wrongCount - a.wrongCount)
    .map((t) => ({
      ...t,
      moduleName: getModuleById(t.moduleId)?.title ?? `Modul ${t.moduleId}`,
    }));

  return {
    totalSessions: db.sessions.length,
    totalQuestionsAnswered,
    totalCorrect,
    totalWrong,
    overallAccuracyPct,
    categoryStats,
    weakTopics,
  };
}
