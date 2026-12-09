'use client';

import { useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import type { ModuleMetadata } from '@/lib/types/toefl';

interface CheatSheetDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  modules: ModuleMetadata[];
  activeModuleId: number;
}

export function CheatSheetDrawer({
  isOpen,
  onClose,
  modules,
  activeModuleId,
}: CheatSheetDrawerProps) {
  const [selectedTab, setSelectedTab] = useState<number>(activeModuleId);

  if (!isOpen) return null;

  const activeMod =
    modules.find((m) => m.moduleId === selectedTab) ??
    modules.find((m) => m.moduleId === activeModuleId) ??
    modules[0];

  if (!activeMod) return null;

  return (
    <div className="rounded-2xl border border-blue-200 bg-white p-4 shadow-md sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-blue-700" />
          <h3 className="text-sm font-bold text-slate-900 sm:text-base">
            Cheat Sheet Ringkas Materi
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          <X className="h-3.5 w-3.5" />
          Tutup
        </button>
      </div>

      {modules.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {modules.map((m) => (
            <button
              key={m.moduleId}
              type="button"
              onClick={() => setSelectedTab(m.moduleId)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                activeMod.moduleId === m.moduleId
                  ? 'bg-blue-700 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Modul {m.moduleId}
            </button>
          ))}
        </div>
      )}

      <div className="mt-3 max-h-80 space-y-3 overflow-y-auto pr-1">
        <p className="text-xs font-bold text-blue-800">{activeMod.title}</p>
        {activeMod.cheatSheetSections.map((sec) => (
          <div
            key={sec.title}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs sm:text-sm"
          >
            <h4 className="font-bold text-slate-900">{sec.title}</h4>
            {sec.formula && (
              <p className="mt-1 rounded bg-blue-100/70 px-2 py-1 text-xs font-semibold text-blue-900">
                {sec.formula}
              </p>
            )}
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
              {sec.points.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
