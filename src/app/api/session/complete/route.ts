import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  computeSessionSummary,
  loadSession,
  saveSession,
  toClientSessionPayload,
} from '@/lib/session/session-store';
import { recordCompletedSession } from '@/lib/storage/progress-repo';

const CompleteSchema = z.object({
  sessionId: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = CompleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Parameter sessionId tidak valid.' }, { status: 400 });
    }

    const session = await loadSession(parsed.data.sessionId);
    if (!session) {
      return NextResponse.json({ error: 'Sesi latihan tidak ditemukan.' }, { status: 404 });
    }

    if (!session.completedAt) {
      session.completedAt = new Date().toISOString();
      await saveSession(session);
    }

    await recordCompletedSession(session);

    return NextResponse.json({
      session: toClientSessionPayload(session),
      summary: computeSessionSummary(session),
      resultUrl: `/results/${encodeURIComponent(session.sessionId)}`,
    });
  } catch {
    return NextResponse.json({ error: 'Gagal menyelesaikan sesi latihan.' }, { status: 500 });
  }
}
