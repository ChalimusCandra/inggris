'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';

interface ProgressBackupControlsProps {
  hasSessions: boolean;
  updatedAt: string;
}

export function ProgressBackupControls({
  hasSessions,
  updatedAt,
}: ProgressBackupControlsProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [isBusy, setIsBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsBusy(true);
    setStatusMsg(null);
    try {
      const text = await file.text();
      const parsedJson = JSON.parse(text);

      const res = await fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: importMode,
          data: parsedJson,
        }),
      });
      const result = await res.json();

      if (!res.ok) {
        setStatusMsg({
          type: 'err',
          text: result.error || 'Gagal mengimpor file JSON progres.',
        });
        return;
      }

      setStatusMsg({
        type: 'ok',
        text: `Berhasil mengimpor ${result.importedCount} sesi (${
          importMode === 'merge' ? 'digabungkan' : 'menggantikan data lama'
        }).`,
      });
      router.refresh();
    } catch {
      setStatusMsg({
        type: 'err',
        text: 'File bukan JSON yang valid atau struktur backup rusak.',
      });
    } finally {
      setIsBusy(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleResetAll = async () => {
    setIsBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/progress', { method: 'DELETE' });
      const result = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: 'err', text: result.error || 'Gagal mereset progres.' });
        return;
      }
      setConfirmReset(false);
      setStatusMsg({ type: 'ok', text: 'Seluruh riwayat progres berhasil direset.' });
      router.refresh();
    } catch {
      setStatusMsg({ type: 'err', text: 'Terjadi kesalahan jaringan saat mereset progres.' });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Backup &amp; Kelola Data Progres Lokal (<code className="text-xs">storage/progress.json</code>)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Seluruh riwayat sesi dan analitik kelemahan disimpan di komputer lokal. Pembaruan
            terakhir: {updatedAt.slice(0, 16).replace('T', ' ')} UTC.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/api/progress?download=1"
            download
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5 text-blue-700" />
            Export JSON
          </a>

          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
            <select
              aria-label="Mode import JSON"
              value={importMode}
              onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
              className="rounded-lg bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 focus:outline-none"
            >
              <option value="merge">Gabungkan</option>
              <option value="replace">Timpa Lama</option>
            </select>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={isBusy}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {isBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              Import JSON
            </button>
          </div>

          {hasSessions &&
            (confirmReset ? (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5">
                <span className="text-xs font-semibold text-red-800">Hapus semua?</span>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleResetAll}
                  className="rounded-md bg-red-700 px-2.5 py-1 text-xs font-bold text-white hover:bg-red-800"
                >
                  Ya
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Reset Progres
              </button>
            ))}
        </div>
      </div>

      {statusMsg && (
        <div
          className={`mt-3 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            statusMsg.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {statusMsg.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}
    </section>
  );
}
