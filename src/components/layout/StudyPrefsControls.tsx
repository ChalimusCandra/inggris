'use client';

import { Sun, Type } from 'lucide-react';
import { updateStudyPrefs, useStudyPrefs } from '@/lib/prefs/study-prefs';

export function StudyPrefsControls() {
  const prefs = useStudyPrefs();
  const isWarm = prefs.theme === 'warm';
  const isLarge = prefs.readingFont === 'large';

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => updateStudyPrefs({ theme: isWarm ? 'light' : 'warm' })}
        title="Ubah mode tampilan Light / Soft Warm Reading"
        aria-pressed={isWarm}
        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
          isWarm
            ? 'border-amber-300 bg-amber-100 text-amber-950'
            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
        }`}
      >
        <Sun className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">{isWarm ? 'Warm Reading' : 'Light'}</span>
      </button>

      <button
        type="button"
        onClick={() => updateStudyPrefs({ readingFont: isLarge ? 'normal' : 'large' })}
        title="Ukuran teks bacaan Reading (Normal / Besar)"
        aria-pressed={isLarge}
        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-bold transition-colors ${
          isLarge
            ? 'border-emerald-300 bg-emerald-100 text-emerald-950'
            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
        }`}
      >
        <Type className="h-3.5 w-3.5" />
        <span>{isLarge ? 'A+' : 'A'}</span>
      </button>
    </div>
  );
}
