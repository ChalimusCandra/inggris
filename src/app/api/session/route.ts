import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ALL_STRUCTURE_QUESTIONS,
  LISTENING_BUNDLES,
  READING_PASSAGE_BUNDLES,
} from '@/data/bank';
import { generateOrFallbackSessionContent } from '@/lib/generator/hybrid-service';
import {
  createAndSaveSession,
  loadSession,
  toClientSessionPayload,
} from '@/lib/session/session-store';
import {
  getSessionRecordById,
  sessionRecordToClientPayload,
} from '@/lib/storage/progress-repo';
import type {
  BaseQuestion,
  ClientReadingPassage,
  ListeningBundle,
  ReadingPassageBundle,
} from '@/lib/types/toefl';

const CreateSessionSchema = z.object({
  category: z.enum(['listening', 'structure', 'reading']),
  moduleIds: z.array(z.number().int().min(1).max(8)).min(1),
  difficulty: z.enum(['dasar', 'menengah', 'simulasi', 'campuran']),
  questionCount: z.number().int().min(1).max(50),
  sourceMode: z.enum(['local', 'ai', 'hybrid']).default('local'),
  listeningPart: z.enum(['all', 'A', 'B', 'C']).optional(),
  excludeQuestionIds: z.array(z.string()).optional(),
  avoidPrompts: z.array(z.string()).optional(),
  avoidTopics: z.array(z.string()).optional(),
  retryQuestionIds: z.array(z.string()).optional(),
  sourceSessionId: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = CreateSessionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Konfigurasi sesi tidak valid.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      category,
      moduleIds,
      difficulty,
      questionCount,
      sourceMode,
      listeningPart,
      excludeQuestionIds,
      avoidPrompts,
      avoidTopics,
      retryQuestionIds,
      sourceSessionId,
    } = parsed.data;

    const config = {
      category,
      moduleIds,
      difficulty,
      questionCount,
      sourceMode,
      ...(category === 'listening' ? { listeningPart: listeningPart ?? 'all' } : {}),
    };

    if (retryQuestionIds && retryQuestionIds.length > 0) {
      const retrySet = new Set(retryQuestionIds);
      let questions: BaseQuestion[] = [];
      let readingPassages: typeof READING_PASSAGE_BUNDLES = [];
      let listeningBundles: typeof LISTENING_BUNDLES = [];

      const priorSession = sourceSessionId ? await loadSession(sourceSessionId) : null;
      if (priorSession) {
        questions = priorSession.questions.filter((q) => retrySet.has(q.id));
        const usedPassageIds = new Set(questions.map((q) => q.readingPassageId).filter(Boolean));
        const usedAudioGroupIds = new Set(questions.map((q) => q.listeningGroupId).filter(Boolean));
        readingPassages = priorSession.readingPassages
          .filter((b) => usedPassageIds.has(b.passageId))
          .map((b) => ({
            ...b,
            questions: b.questions.filter((q) => retrySet.has(q.id)),
          }));
        listeningBundles = (priorSession.listeningBundles ?? [])
          .filter((b) => usedAudioGroupIds.has(b.audioGroupId))
          .map((b) => ({
            ...b,
            questions: b.questions.filter((q) => retrySet.has(q.id)),
          }));
      } else if (sourceSessionId) {
        const archivedRecord = await getSessionRecordById(sourceSessionId);
        const archivedPayload = archivedRecord
          ? sessionRecordToClientPayload(archivedRecord)
          : null;
        if (archivedPayload) {
          questions = archivedPayload.questions.filter(
            (q): q is BaseQuestion =>
              retrySet.has(q.id) && Boolean(q.correct && q.explanation)
          );
          const usedPassageIds = new Set(questions.map((q) => q.readingPassageId).filter(Boolean));
          const usedAudioGroupIds = new Set(questions.map((q) => q.listeningGroupId).filter(Boolean));
          readingPassages = archivedPayload.readingPassages
            .filter((b: ClientReadingPassage) => usedPassageIds.has(b.passageId))
            .map((b): ReadingPassageBundle => ({
              ...b,
              questions: questions.filter((q) => q.readingPassageId === b.passageId),
            }));
          listeningBundles = archivedPayload.listeningBundles
            .filter((b) => usedAudioGroupIds.has(b.audioGroupId))
            .map((b): ListeningBundle => ({
              ...b,
              questions: questions.filter((q) => q.listeningGroupId === b.audioGroupId),
            }));
        }
      }

      if (questions.length === 0) {
        if (category === 'structure') {
          questions = ALL_STRUCTURE_QUESTIONS.filter((q) => retrySet.has(q.id));
        } else if (category === 'reading') {
          readingPassages = READING_PASSAGE_BUNDLES.map((b) => ({
            ...b,
            questions: b.questions.filter((q) => retrySet.has(q.id)),
          })).filter((b) => b.questions.length > 0);
          questions = readingPassages.flatMap((b) => b.questions);
        } else {
          listeningBundles = LISTENING_BUNDLES.map((b) => ({
            ...b,
            questions: b.questions.filter((q) => retrySet.has(q.id)),
          })).filter((b) => b.questions.length > 0);
          questions = listeningBundles.flatMap((b) => b.questions);
        }
      }

      if (questions.length === 0) {
        return NextResponse.json(
          { error: 'Soal untuk diulangi tidak ditemukan di bank lokal.' },
          { status: 404 }
        );
      }

      const payload = await createAndSaveSession({
        config,
        questions,
        readingPassages,
        listeningBundles,
        usedFallback: false,
        notice: `Mode Ulangi Soal Salah (${questions.length} soal).`,
      });
      return NextResponse.json(payload, { status: 201 });
    }

    const generated = await generateOrFallbackSessionContent(config, {
      excludeQuestionIds,
      avoidPrompts,
      avoidTopics,
    });

    if (generated.questions.length === 0) {
      return NextResponse.json(
        { error: 'Tidak ada soal yang sesuai untuk kombinasi modul dan kategori yang dipilih.' },
        { status: 404 }
      );
    }

    const payload = await createAndSaveSession({
      config: {
        ...config,
        sourceMode: generated.sourceModeUsed,
      },
      questions: generated.questions,
      readingPassages: generated.readingPassages,
      listeningBundles: generated.listeningBundles,
      usedFallback: generated.usedFallback,
      notice: generated.notice,
    });

    return NextResponse.json(payload, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Gagal membuat sesi latihan.' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');
    if (!sessionId) {
      return NextResponse.json({ error: 'Parameter sessionId wajib diisi.' }, { status: 400 });
    }

    const session = await loadSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: 'Sesi latihan tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json(toClientSessionPayload(session));
  } catch {
    return NextResponse.json({ error: 'Gagal memuat sesi latihan.' }, { status: 500 });
  }
}
