import { PracticeClient } from '@/components/practice/PracticeClient';
import {
  computeSessionSummary,
  loadSession,
  toClientSessionPayload,
} from '@/lib/session/session-store';

export const dynamic = 'force-dynamic';

interface PracticePageProps {
  searchParams: Promise<{ sessionId?: string }>;
}

export default async function PracticePage({ searchParams }: PracticePageProps) {
  const params = await searchParams;
  const sessionId = params.sessionId;

  if (!sessionId) {
    return (
      <PracticeClient
        key="empty"
        initialSession={null}
        initialSummary={null}
        initialError={null}
      />
    );
  }

  const stored = await loadSession(sessionId);
  if (!stored) {
    return (
      <PracticeClient
        key={`missing-${sessionId}`}
        sessionId={sessionId}
        initialSession={null}
        initialSummary={null}
        initialError="Sesi latihan tidak ditemukan atau sudah kedaluwarsa."
      />
    );
  }

  const initialSession = toClientSessionPayload(stored);
  const initialSummary = stored.completedAt ? computeSessionSummary(stored) : null;

  return (
    <PracticeClient
      key={sessionId}
      sessionId={sessionId}
      initialSession={initialSession}
      initialSummary={initialSummary}
    />
  );
}
