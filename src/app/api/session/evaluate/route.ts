import { NextResponse } from 'next/server';
import { z } from 'zod';
import { loadSession, saveSession } from '@/lib/session/session-store';

const EvaluateSchema = z.object({
  sessionId: z.string().min(1),
  questionId: z.string().min(1),
  chosen: z.enum(['A', 'B', 'C', 'D']),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = EvaluateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: 'Payload evaluasi tidak valid.' }, { status: 400 });
    }

    const { sessionId, questionId, chosen } = parsed.data;
    const session = await loadSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: 'Sesi latihan tidak ditemukan.' }, { status: 404 });
    }

    const question = session.questions.find((q) => q.id === questionId);
    if (!question) {
      return NextResponse.json({ error: 'Soal tidak ditemukan pada sesi ini.' }, { status: 404 });
    }

    const existing = session.answers[questionId];
    if (existing) {
      return NextResponse.json({
        answerRecord: existing,
        correct: question.correct,
        explanation: question.explanation,
        evidenceQuote: question.evidenceQuote,
      });
    }

    const isCorrect = chosen === question.correct;
    const answerRecord = {
      questionId: question.id,
      moduleId: question.moduleId,
      topicTag: question.topicTag,
      chosen,
      correct: question.correct,
      isCorrect,
    };

    session.answers[questionId] = answerRecord;
    await saveSession(session);

    return NextResponse.json({
      answerRecord,
      correct: question.correct,
      explanation: question.explanation,
      evidenceQuote: question.evidenceQuote,
    });
  } catch {
    return NextResponse.json({ error: 'Gagal mengevaluasi jawaban.' }, { status: 500 });
  }
}
