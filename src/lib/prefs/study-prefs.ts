'use client';

import { useEffect, useSyncExternalStore } from 'react';

export type ReadingTheme = 'light' | 'warm';
export type ReadingFontSize = 'normal' | 'large';

export interface StudyPrefs {
  theme: ReadingTheme;
  readingFont: ReadingFontSize;
  keyboardShortcuts: boolean;
}

const STORAGE_KEY = 'toefl_study_prefs_v1';

const DEFAULT_PREFS: StudyPrefs = {
  theme: 'light',
  readingFont: 'normal',
  keyboardShortcuts: true,
};

let cachedRaw: string | null | undefined = undefined;
let cachedSnapshot: StudyPrefs = DEFAULT_PREFS;
const listeners = new Set<() => void>();

function parsePrefs(raw: string | null): StudyPrefs {
  if (!raw) return DEFAULT_PREFS;
  try {
    const parsed = JSON.parse(raw) as Partial<StudyPrefs>;
    return {
      theme: parsed.theme === 'warm' ? 'warm' : 'light',
      readingFont: parsed.readingFont === 'large' ? 'large' : 'normal',
      keyboardShortcuts:
        typeof parsed.keyboardShortcuts === 'boolean' ? parsed.keyboardShortcuts : true,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function getClientSnapshot(): StudyPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSnapshot = parsePrefs(raw);
  }
  return cachedSnapshot;
}

function getServerSnapshot(): StudyPrefs {
  return DEFAULT_PREFS;
}

function applyPrefsToDocument(prefs: StudyPrefs) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.readingTheme = prefs.theme;
  document.documentElement.dataset.readingFont = prefs.readingFont;
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = (ev: StorageEvent) => {
    if (ev.key === STORAGE_KEY) {
      cachedRaw = undefined;
      callback();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

export function updateStudyPrefs(patch: Partial<StudyPrefs>) {
  if (typeof window === 'undefined') return;
  const next: StudyPrefs = {
    ...getClientSnapshot(),
    ...patch,
  };
  const nextRaw = JSON.stringify(next);
  cachedRaw = nextRaw;
  cachedSnapshot = next;
  window.localStorage.setItem(STORAGE_KEY, nextRaw);
  applyPrefsToDocument(next);
  for (const listener of listeners) {
    listener();
  }
}

export function useStudyPrefs(): StudyPrefs {
  const prefs = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  useEffect(() => {
    applyPrefsToDocument(prefs);
  }, [prefs]);

  return prefs;
}
