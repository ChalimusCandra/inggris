import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  BaseQuestion,
  ClientListeningBundle,
  ClientQuestion,
  ClientReadingPassage,
  ClientSessionPayload,
  ListeningBundle,
  ModuleBreakdownItem,
  PracticeSessionConfig,
  ReadingPassageBundle,
  SessionAnswerRecord,
  SessionSummaryData,
  TopicBreakdownItem,
} from '@/lib/types/toefl';
import { getModuleById } from '@/data/modules';

export interface StoredSessionData {
  sessionId: string;
  createdAt: string;
  completedAt?: string;
  config: PracticeSessionConfig;
  usedFallback: boolean;
  notice?: string;
  questions: BaseQuestion[];
  readingPassages: ReadingPassageBundle[];
  listeningBundles?: ListeningBundle[];
  answers: Record<string, SessionAnswerRecord>;
}

const SESSIONS_DIR = path.join(process.cwd(), 'storage', 'sessions');

async function ensureSessionsDir(): Promise<void> {
  await fs.mkdir(SESSIONS_DIR, { recursive: true });
}

function getSessionFilePath(sessionId: string): string {
  const safeId = sessionId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId) {
    throw new Error('Invalid sessionId');
  }
  return path.join(SESSIONS_DIR, `${safeId}.json`);
}

export async function createAndSaveSession(params: {
  config: PracticeSessionConfig;
  questions: BaseQuestion[];
  readingPassages: ReadingPassageBundle[];
  listeningBundles: ListeningBundle[];
  usedFallback: boolean;
  notice?: string;
}): Promise<ClientSessionPayload> {
  const sessionId = `ses_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
  const stored: StoredSessionData = {
    sessionId,
    createdAt: new Date().toISOString(),
    config: {
      ...params.config,
      questionCount: params.questions.length,
    },
    usedFallback: params.usedFallback,
    notice: params.notice,
    questions: params.questions,
    readingPassages: params.readingPassages,
    listeningBundles: params.listeningBundles,
    answers: {},
  };

  await saveSession(stored);
  return toClientSessionPayload(stored);
}

export async function saveSession(session: StoredSessionData): Promise<void> {
  await ensureSessionsDir();
  const targetPath = getSessionFilePath(session.sessionId);
  const tmpPath = `${targetPath}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(session, null, 2), 'utf8');
  await fs.rename(tmpPath, targetPath);
}

export async function loadSession(sessionId: string): Promise<StoredSessionData | null> {
  try {
    const raw = await fs.readFile(getSessionFilePath(sessionId), 'utf8');
    return JSON.parse(raw) as StoredSessionData;
  } catch {
    return null;
  }
}

export function toClientQuestion(
  q: BaseQuestion,
  reveal: boolean
): ClientQuestion {
  const base: ClientQuestion = {
    id: q.id,
    category: q.category,
    subType: q.subType,
    moduleId: q.moduleId,
    moduleName: q.moduleName,
    topicTag: q.topicTag,
    difficulty: q.difficulty,
    source: q.source,
    sourceFile: q.sourceFile,
    optionsCompletedByApp: q.optionsCompletedByApp,
    readingPassageId: q.readingPassageId,
    listeningGroupId: q.listeningGroupId,
    evidenceQuote: reveal ? q.evidenceQuote : undefined,
    prompt: q.prompt,
    options: q.options,
  };

  if (reveal) {
    base.correct = q.correct;
    base.explanation = q.explanation;
  }

  return base;
}

export function toClientSessionPayload(session: StoredSessionData): ClientSessionPayload {
  const isCompleted = Boolean(session.completedAt);

  const clientPassages: ClientReadingPassage[] = session.readingPassages.map((p) => ({
    passageId: p.passageId,
    title: p.title,
    moduleId: p.moduleId,
    moduleName: p.moduleName,
    topicTag: p.topicTag,
    difficulty: p.difficulty,
    source: p.source,
    sourceFile: p.sourceFile,
    paragraphs: p.paragraphs,
    numberedLines: p.numberedLines,
  }));

  const clientListeningBundles: ClientListeningBundle[] = (session.listeningBundles ?? []).map((b) => {
    const allBundleAnswered =
      b.questions.length > 0 && b.questions.every((q) => Boolean(session.answers[q.id]));
    return {
      audioGroupId: b.audioGroupId,
      part: b.part,
      title: b.title,
      moduleId: b.moduleId,
      moduleName: b.moduleName,
      topicTag: b.topicTag,
      difficulty: b.difficulty,
      source: b.source,
      turns: b.turns,
      keyEvidenceText: isCompleted || allBundleAnswered ? b.keyEvidenceText : undefined,
      questionIds: b.questions.map((q) => q.id),
    };
  });

  const clientQuestions: ClientQuestion[] = session.questions.map((q) => {
    const answered = Boolean(session.answers[q.id]);
    return toClientQuestion(q, isCompleted || answered);
  });

  return {
    sessionId: session.sessionId,
    createdAt: session.createdAt,
    completedAt: session.completedAt,
    config: session.config,
    usedFallback: session.usedFallback,
    notice: session.notice,
    questions: clientQuestions,
    readingPassages: clientPassages,
    listeningBundles: clientListeningBundles,
    answers: session.answers,
  };
}

export function computeSessionSummary(
  session: Pick<StoredSessionData, 'sessionId' | 'config' | 'questions' | 'answers'> | ClientSessionPayload
): SessionSummaryData {
  const totalQuestions = session.questions.length;
  const answerList = Object.values(session.answers);
  const answeredCount = answerList.length;
  const correctCount = answerList.filter((a) => a.isCorrect).length;
  const wrongCount = answerList.filter((a) => !a.isCorrect).length;
  const accuracyPct = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  const modMap = new Map<number, { total: number; correct: number; wrong: number }>();
  const topicMap = new Map<string, { moduleId: number; topicTag: string; total: number; correct: number; wrong: number }>();

  for (const q of session.questions) {
    const ans = session.answers[q.id];
    const modStats = modMap.get(q.moduleId) ?? { total: 0, correct: 0, wrong: 0 };
    modStats.total += 1;
    if (ans) {
      if (ans.isCorrect) modStats.correct += 1;
      else modStats.wrong += 1;
    }
    modMap.set(q.moduleId, modStats);

    const tKey = `${q.moduleId}::${q.topicTag}`;
    const tStats = topicMap.get(tKey) ?? {
      moduleId: q.moduleId,
      topicTag: q.topicTag,
      total: 0,
      correct: 0,
      wrong: 0,
    };
    tStats.total += 1;
    if (ans) {
      if (ans.isCorrect) tStats.correct += 1;
      else tStats.wrong += 1;
    }
    topicMap.set(tKey, tStats);
  }

  const moduleBreakdown: ModuleBreakdownItem[] = [...modMap.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([moduleId, s]) => {
      const modMeta = getModuleById(moduleId);
      const answered = s.correct + s.wrong;
      return {
        moduleId,
        moduleName: modMeta?.title ?? `Modul ${moduleId}`,
        total: s.total,
        correct: s.correct,
        wrong: s.wrong,
        accuracyPct: answered > 0 ? Math.round((s.correct / answered) * 100) : 0,
      };
    });

  const topicBreakdown: TopicBreakdownItem[] = [...topicMap.values()]
    .map((t) => {
      const answered = t.correct + t.wrong;
      return {
        ...t,
        accuracyPct: answered > 0 ? Math.round((t.correct / answered) * 100) : 0,
      };
    })
    .sort((a, b) => a.accuracyPct - b.accuracyPct || b.wrong - a.wrong);

  const weakTopics = topicBreakdown.filter((t) => t.wrong > 0);

  return {
    sessionId: session.sessionId,
    category: session.config.category,
    totalQuestions,
    answeredCount,
    correctCount,
    wrongCount,
    accuracyPct,
    moduleBreakdown,
    topicBreakdown,
    weakTopics,
  };
}
