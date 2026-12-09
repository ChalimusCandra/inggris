import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  buildDashboardAnalytics,
  deleteSessionFromProgress,
  importProgressDb,
  readProgressDb,
  resetProgressDb,
} from '@/lib/storage/progress-repo';

const ImportRequestSchema = z.object({
  mode: z.enum(['merge', 'replace']).default('merge'),
  data: z.unknown(),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const db = await readProgressDb();

    if (searchParams.get('download') === '1') {
      const dateStr = new Date().toISOString().slice(0, 10);
      const exportPayload = {
        ...db,
        exportedAt: new Date().toISOString(),
      };
      return new NextResponse(JSON.stringify(exportPayload, null, 2), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': `attachment; filename="toefl-progress-backup-${dateStr}.json"`,
        },
      });
    }

    return NextResponse.json({
      progress: db,
      analytics: buildDashboardAnalytics(db),
    });
  } catch {
    return NextResponse.json(
      { error: 'Gagal membaca data progres belajar.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Accept either { mode, data } or a direct ProgressDatabase JSON backup object
    let mode: 'merge' | 'replace' = 'merge';
    let payload: unknown = body;

    if (typeof body === 'object' && body !== null && 'data' in body) {
      const parsedWrapper = ImportRequestSchema.safeParse(body);
      if (!parsedWrapper.success) {
        return NextResponse.json({ error: 'Format permintaan impor tidak valid.' }, { status: 400 });
      }
      mode = parsedWrapper.data.mode;
      payload = parsedWrapper.data.data;
    }

    const result = await importProgressDb(payload, mode);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      importedCount: result.importedCount,
      progress: result.db,
      analytics: buildDashboardAnalytics(result.db),
    });
  } catch {
    return NextResponse.json(
      { error: 'Gagal mengimpor file JSON progres.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    const db = sessionId
      ? await deleteSessionFromProgress(sessionId)
      : await resetProgressDb();

    return NextResponse.json({
      ok: true,
      progress: db,
      analytics: buildDashboardAnalytics(db),
    });
  } catch {
    return NextResponse.json(
      { error: 'Gagal menghapus data progres.' },
      { status: 500 }
    );
  }
}
