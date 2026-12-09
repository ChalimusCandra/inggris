import type { ClientSessionPayload } from '@/lib/types/toefl';

interface ActionResponse {
  ok: boolean;
  sessionId?: string;
  error?: string;
}

async function postForSession(endpoint: string, payload: unknown): Promise<ActionResponse> {
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.sessionId) {
      return {
        ok: false,
        error: data.error || 'Gagal menyiapkan sesi latihan baru.',
      };
    }
    return { ok: true, sessionId: data.sessionId };
  } catch {
    return { ok: false, error: 'Koneksi terputus saat menyiapkan sesi latihan.' };
  }
}

export function startNewSessionSet(session: ClientSessionPayload): Promise<ActionResponse> {
  return postForSession('/api/session', {
    ...session.config,
    excludeQuestionIds: session.questions.map((q) => q.id),
    avoidPrompts: session.questions.map((q) => q.prompt),
  });
}

export function generateAiSessionSet(session: ClientSessionPayload): Promise<ActionResponse> {
  const avoidTopics = [
    ...new Set([
      ...session.questions.map((q) => q.topicTag),
      ...(session.readingPassages ?? []).map((p) => p.title),
      ...(session.listeningBundles ?? []).map((b) => b.title),
    ]),
  ];

  return postForSession('/api/generate', {
    ...session.config,
    sourceMode: 'hybrid',
    excludeQuestionIds: session.questions.map((q) => q.id),
    avoidPrompts: session.questions.map((q) => q.prompt),
    avoidTopics,
  });
}

export function retryWrongSessionQuestions(
  session: ClientSessionPayload,
  wrongQuestionIds: string[]
): Promise<ActionResponse> {
  return postForSession('/api/session', {
    ...session.config,
    questionCount: wrongQuestionIds.length,
    retryQuestionIds: wrongQuestionIds,
    sourceSessionId: session.sessionId,
  });
}
