import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  hasConfiguredGeminiKey,
  resolveActiveGeminiModel,
} from '@/lib/generator/gemini-client';
import { generateOrFallbackSessionContent } from '@/lib/generator/hybrid-service';
import { createAndSaveSession } from '@/lib/session/session-store';

const GenerateRequestSchema = z.object({
  category: z.enum(['listening', 'structure', 'reading']),
  moduleIds: z.array(z.number().int().min(1).max(8)).min(1),
  difficulty: z.enum(['dasar', 'menengah', 'simulasi', 'campuran']).default('campuran'),
  questionCount: z.number().int().min(1).max(50).default(10),
  sourceMode: z.enum(['local', 'ai', 'hybrid']).default('hybrid'),
  listeningPart: z.enum(['all', 'A', 'B', 'C']).optional(),
  excludeQuestionIds: z.array(z.string()).optional(),
  avoidPrompts: z.array(z.string()).optional(),
  avoidTopics: z.array(z.string()).optional(),
});

export async function GET() {
  const { model, substitutedFrom } = resolveActiveGeminiModel(process.env.GEMINI_MODEL);
  return NextResponse.json({
    configured: hasConfiguredGeminiKey(),
    model,
    ...(substitutedFrom ? { substitutedFrom } : {}),
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = GenerateRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Parameter generator tidak valid.', details: parsed.error.flatten() },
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
    } = parsed.data;

    const config = {
      category,
      moduleIds,
      difficulty,
      questionCount,
      sourceMode,
      ...(category === 'listening' ? { listeningPart: listeningPart ?? 'all' } : {}),
    };

    const generated = await generateOrFallbackSessionContent(config, {
      excludeQuestionIds,
      avoidPrompts,
      avoidTopics,
    });

    if (generated.questions.length === 0) {
      return NextResponse.json(
        { error: 'Tidak ada soal yang berhasil disiapkan untuk konfigurasi ini.' },
        { status: 404 }
      );
    }

    const sessionPayload = await createAndSaveSession({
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

    return NextResponse.json(
      {
        ...sessionPayload,
        fallbackReason: generated.fallbackReason,
        sourceModeUsed: generated.sourceModeUsed,
        modelUsed: generated.modelUsed,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: 'Gagal menghasilkan kumpulan soal.' }, { status: 500 });
  }
}
