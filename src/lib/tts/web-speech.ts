import type { ListeningTurn, VoiceRole } from '@/lib/types/toefl';

export const LISTENING_SPEED_OPTIONS = [0.75, 0.9, 1.0, 1.15, 1.25] as const;
export type ListeningSpeed = (typeof LISTENING_SPEED_OPTIONS)[number];

export type PlaybackStatus = 'idle' | 'playing' | 'paused' | 'ended' | 'error';

export interface RoleVoiceProfile {
  voice: SpeechSynthesisVoice | null;
  voiceLabel: string;
  pitch: number;
  rateFactor: number;
  usesPitchFallback: boolean;
}

export interface TtsEnvironmentSnapshot {
  supported: boolean;
  voicesLoaded: boolean;
  englishVoices: SpeechSynthesisVoice[];
  roleProfiles: Record<VoiceRole, RoleVoiceProfile>;
}

export interface SpeechProgressEvent {
  status: PlaybackStatus;
  turnIndex: number;
  errorMessage?: string;
  allBrowserVoicesFailed?: boolean;
  activeVoiceLabel?: string;
}

interface VoiceAttempt {
  voice: SpeechSynthesisVoice | null;
  lang: string;
  pitch: number;
  rateFactor: number;
  label: string;
}

const FEMALE_NAME_PATTERN =
  /\b(female|zira|jenny|aria|ana|michelle|sonia|libby|emma|ava|hazel|susan|samantha|karen|victoria|moira|tessa|serena|natasha|clara|fiona|kate|catherine|heather|linda)\b/i;

const MALE_NAME_PATTERN =
  /\b(male|david|mark|guy|christopher|eric|roger|ryan|andrew|brian|steffan|george|alex|daniel|fred|rishi|liam|connor|mitchell|thomas|oliver|william|james|richard)\b/i;

// Cache voiceURIs that already failed synthesis-failed in this browser tab so retries skip them cleanly
const sessionFailedVoiceUris = new Set<string>();

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

function scoreEnglishVoiceQuality(voice: SpeechSynthesisVoice): number {
  let score = 0;
  const lang = voice.lang.toLowerCase();
  const name = voice.name.toLowerCase();

  if (lang === 'en-us' || lang === 'en_us') score += 40;
  else if (lang === 'en-gb' || lang === 'en_gb') score += 30;
  else if (lang.startsWith('en')) score += 15;

  // Prefer reliable offline/local OS voices ahead of remote cloud voices that may fail offline or hit network blocks
  if (voice.localService) score += 30;
  if (name.includes('google')) score += 20;
  if (name.includes('microsoft')) score += 15;
  if (name.includes('natural') || name.includes('online')) score += 10;

  return score;
}

export function getSortedEnglishVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  const all = window.speechSynthesis.getVoices();
  return all
    .filter((v) => v.lang.toLowerCase().startsWith('en'))
    .sort((a, b) => scoreEnglishVoiceQuality(b) - scoreEnglishVoiceQuality(a));
}

function findUnusedVoice(
  voices: SpeechSynthesisVoice[],
  predicate: (v: SpeechSynthesisVoice) => boolean,
  excludedUris: Set<string>
): SpeechSynthesisVoice | null {
  return voices.find((v) => !excludedUris.has(v.voiceURI) && predicate(v)) ?? null;
}

export function assignRoleProfiles(
  englishVoices: SpeechSynthesisVoice[]
): Record<VoiceRole, RoleVoiceProfile> {
  const usable = englishVoices.filter((v) => !sessionFailedVoiceUris.has(v.voiceURI));
  const pool = usable.length > 0 ? usable : englishVoices;

  if (pool.length === 0) {
    return {
      female_1: {
        voice: null,
        voiceLabel: 'Default (Pitch Tinggi)',
        pitch: 1.12,
        rateFactor: 1.0,
        usesPitchFallback: true,
      },
      male_1: {
        voice: null,
        voiceLabel: 'Default (Pitch Rendah)',
        pitch: 0.88,
        rateFactor: 0.98,
        usesPitchFallback: true,
      },
      male_2: {
        voice: null,
        voiceLabel: 'Default (Pitch Bariton)',
        pitch: 0.82,
        rateFactor: 0.96,
        usesPitchFallback: true,
      },
      narrator: {
        voice: null,
        voiceLabel: 'Default (Netral)',
        pitch: 1.0,
        rateFactor: 1.02,
        usesPitchFallback: true,
      },
    };
  }

  const used = new Set<string>();

  const femaleVoice =
    findUnusedVoice(pool, (v) => FEMALE_NAME_PATTERN.test(v.name), used) ?? pool[0];
  used.add(femaleVoice.voiceURI);

  const male1Voice =
    findUnusedVoice(pool, (v) => MALE_NAME_PATTERN.test(v.name), used) ??
    findUnusedVoice(pool, () => true, used) ??
    pool[0];
  used.add(male1Voice.voiceURI);

  const male2Voice =
    findUnusedVoice(pool, (v) => MALE_NAME_PATTERN.test(v.name), used) ??
    findUnusedVoice(pool, (v) => v.voiceURI !== femaleVoice.voiceURI, used) ??
    male1Voice;
  used.add(male2Voice.voiceURI);

  const narratorVoice =
    findUnusedVoice(pool, (v) => v.lang.toLowerCase().startsWith('en-us'), used) ??
    findUnusedVoice(pool, () => true, used) ??
    (male1Voice.voiceURI !== femaleVoice.voiceURI ? male1Voice : pool[0]);

  const singleVoiceOnly = pool.length === 1 || femaleVoice.voiceURI === male1Voice.voiceURI;
  const sameMale2 = male2Voice.voiceURI === male1Voice.voiceURI;

  return {
    female_1: {
      voice: femaleVoice,
      voiceLabel: femaleVoice.name,
      pitch: singleVoiceOnly ? 1.14 : 1.0,
      rateFactor: 1.0,
      usesPitchFallback: singleVoiceOnly,
    },
    male_1: {
      voice: male1Voice,
      voiceLabel: male1Voice.name,
      pitch: singleVoiceOnly ? 0.88 : 1.0,
      rateFactor: 0.98,
      usesPitchFallback: singleVoiceOnly,
    },
    male_2: {
      voice: male2Voice,
      voiceLabel: male2Voice.name,
      pitch: singleVoiceOnly || sameMale2 ? 0.84 : 1.0,
      rateFactor: 0.96,
      usesPitchFallback: singleVoiceOnly || sameMale2,
    },
    narrator: {
      voice: narratorVoice,
      voiceLabel: narratorVoice.name,
      pitch: 1.0,
      rateFactor: 1.02,
      usesPitchFallback: singleVoiceOnly,
    },
  };
}

export function splitLongSpeechText(text: string, maxChars = 190): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned || cleaned.length <= maxChars) {
    return cleaned ? [cleaned] : [];
  }

  const sentences = cleaned.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (!current) {
      if (sentence.length <= maxChars) {
        current = sentence;
      } else {
        const words = sentence.split(' ');
        let piece = '';
        for (const w of words) {
          if (!piece) piece = w;
          else if (piece.length + 1 + w.length <= maxChars) piece += ` ${w}`;
          else {
            chunks.push(piece);
            piece = w;
          }
        }
        if (piece) current = piece;
      }
    } else if (current.length + 1 + sentence.length <= maxChars) {
      current += ` ${sentence}`;
    } else {
      chunks.push(current);
      current = sentence;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

export function getEmptyTtsSnapshot(): TtsEnvironmentSnapshot {
  return {
    supported: false,
    voicesLoaded: false,
    englishVoices: [],
    roleProfiles: assignRoleProfiles([]),
  };
}

export function readCurrentTtsSnapshot(markLoaded = true): TtsEnvironmentSnapshot {
  if (!isSpeechSynthesisSupported()) {
    return {
      supported: false,
      voicesLoaded: markLoaded,
      englishVoices: [],
      roleProfiles: assignRoleProfiles([]),
    };
  }
  const englishVoices = getSortedEnglishVoices();
  return {
    supported: true,
    voicesLoaded: markLoaded,
    englishVoices,
    roleProfiles: assignRoleProfiles(englishVoices),
  };
}

export function subscribeEnglishVoices(
  onUpdate: (snapshot: TtsEnvironmentSnapshot) => void
): () => void {
  if (!isSpeechSynthesisSupported()) {
    const t = setTimeout(() => {
      onUpdate({
        supported: false,
        voicesLoaded: true,
        englishVoices: [],
        roleProfiles: assignRoleProfiles([]),
      });
    }, 0);
    return () => clearTimeout(t);
  }

  let disposed = false;
  const emit = () => {
    if (disposed) return;
    onUpdate(readCurrentTtsSnapshot(true));
  };

  const initialTimer = setTimeout(emit, 0);
  const fallbackTimer = setTimeout(emit, 450);

  const synth = window.speechSynthesis;
  if (typeof synth.addEventListener === 'function') {
    synth.addEventListener('voiceschanged', emit);
  } else {
    synth.onvoiceschanged = emit;
  }

  return () => {
    disposed = true;
    clearTimeout(initialTimer);
    clearTimeout(fallbackTimer);
    if (typeof synth.removeEventListener === 'function') {
      synth.removeEventListener('voiceschanged', emit);
    } else if (synth.onvoiceschanged === emit) {
      synth.onvoiceschanged = null;
    }
  };
}

export class ListeningSpeechController {
  private runToken = 0;
  private status: PlaybackStatus = 'idle';
  private turns: ListeningTurn[] = [];
  private currentTurnIndex = 0;
  private singleTurnMode = false;
  private speed: number = 1.0;
  private timerId: ReturnType<typeof setTimeout> | null = null;
  private watchdogTimerId: ReturnType<typeof setTimeout> | null = null;
  private waitingInterTurnPause = false;
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private roleProfiles: Record<VoiceRole, RoleVoiceProfile> = assignRoleProfiles([]);
  private englishVoices: SpeechSynthesisVoice[] = [];
  private disposed = false;
  private onProgress?: (event: SpeechProgressEvent) => void;

  constructor(onProgress?: (event: SpeechProgressEvent) => void) {
    this.onProgress = onProgress;
  }

  setOnProgress(cb?: (event: SpeechProgressEvent) => void) {
    this.onProgress = cb;
  }

  setRoleProfiles(profiles: Record<VoiceRole, RoleVoiceProfile>) {
    this.roleProfiles = profiles;
  }

  setAvailableVoices(voices: SpeechSynthesisVoice[]) {
    this.englishVoices = voices;
  }

  setSpeed(nextSpeed: number) {
    this.speed = nextSpeed;
    if (this.status === 'playing' && !this.disposed) {
      if (this.waitingInterTurnPause) {
        return;
      }
      this.playFrom(this.currentTurnIndex, this.singleTurnMode);
    }
  }

  getStatus(): PlaybackStatus {
    return this.status;
  }

  getCurrentTurnIndex(): number {
    return this.currentTurnIndex;
  }

  setTurns(turns: ListeningTurn[]) {
    this.stop(true);
    this.turns = turns;
    this.currentTurnIndex = 0;
  }

  playFrom(startIndex = 0, singleTurnOnly = false) {
    if (this.disposed || !isSpeechSynthesisSupported()) {
      this.notify('error', startIndex, 'Browser tidak mendukung Web Speech API.', true);
      return;
    }
    if (this.turns.length === 0 || startIndex < 0 || startIndex >= this.turns.length) {
      return;
    }

    const wasBusy = this.cancelSynthAndTimer();
    this.runToken += 1;
    const token = this.runToken;
    this.singleTurnMode = singleTurnOnly;
    this.currentTurnIndex = startIndex;
    this.status = 'playing';
    this.notify('playing', startIndex);

    // Yield briefly after cancel() so Chromium/Edge clears active synthesis pipelines without synthesis-failed race
    if (wasBusy) {
      this.timerId = setTimeout(() => {
        if (this.disposed || token !== this.runToken || this.status !== 'playing') return;
        this.timerId = null;
        this.speakTurn(startIndex, token);
      }, 60);
    } else {
      this.speakTurn(startIndex, token);
    }
  }

  pause() {
    if (this.disposed || !isSpeechSynthesisSupported() || this.status !== 'playing') return;
    this.status = 'paused';
    this.clearWatchdog();
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    } else {
      window.speechSynthesis.pause();
    }
    this.notify('paused', this.currentTurnIndex);
  }

  resume() {
    if (this.disposed || !isSpeechSynthesisSupported() || this.status !== 'paused') return;
    this.status = 'playing';
    this.notify('playing', this.currentTurnIndex);

    if (this.waitingInterTurnPause) {
      this.waitingInterTurnPause = false;
      const nextIdx = this.currentTurnIndex + 1;
      if (nextIdx < this.turns.length && !this.singleTurnMode) {
        this.currentTurnIndex = nextIdx;
        this.notify('playing', nextIdx);
        this.speakTurn(nextIdx, this.runToken);
      } else {
        this.finishRun();
      }
      return;
    }

    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    } else {
      this.playFrom(this.currentTurnIndex, this.singleTurnMode);
    }
  }

  stop(resetIndex = true) {
    this.runToken += 1;
    this.cancelSynthAndTimer();
    this.status = 'idle';
    if (resetIndex) {
      this.currentTurnIndex = 0;
    }
    this.notify('idle', this.currentTurnIndex);
  }

  dispose() {
    this.disposed = true;
    this.onProgress = undefined;
    this.runToken += 1;
    this.cancelSynthAndTimer();
  }

  private clearWatchdog() {
    if (this.watchdogTimerId) {
      clearTimeout(this.watchdogTimerId);
      this.watchdogTimerId = null;
    }
  }

  private cancelSynthAndTimer(): boolean {
    this.waitingInterTurnPause = false;
    this.clearWatchdog();
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.activeUtterance = null;
    if (!isSpeechSynthesisSupported()) return false;

    const synth = window.speechSynthesis;
    const wasBusy = synth.speaking || synth.pending;
    if (wasBusy || synth.paused) {
      synth.cancel();
    }
    return wasBusy;
  }

  private finishRun() {
    if (this.disposed) return;
    this.clearWatchdog();
    this.status = 'ended';
    this.activeUtterance = null;
    this.waitingInterTurnPause = false;
    this.notify('ended', Math.max(0, this.turns.length - 1));
  }

  private notify(
    status: PlaybackStatus,
    turnIndex: number,
    errorMessage?: string,
    allBrowserVoicesFailed?: boolean,
    activeVoiceLabel?: string
  ) {
    if (this.disposed || !this.onProgress) return;
    this.onProgress({
      status,
      turnIndex,
      errorMessage,
      allBrowserVoicesFailed,
      activeVoiceLabel,
    });
  }

  private buildCandidateLadder(role: VoiceRole): VoiceAttempt[] {
    const profile = this.roleProfiles[role] ?? this.roleProfiles.narrator;
    const allVoices =
      this.englishVoices.length > 0 ? this.englishVoices : getSortedEnglishVoices();
    const candidates: VoiceAttempt[] = [];
    const seenKeys = new Set<string>();

    const pushCandidate = (
      voice: SpeechSynthesisVoice | null,
      pitch: number,
      rateFactor: number,
      label: string
    ) => {
      const uriKey = `${voice?.voiceURI ?? '__default__'}::${pitch.toFixed(2)}`;
      if (seenKeys.has(uriKey)) return;
      seenKeys.add(uriKey);
      candidates.push({
        voice,
        lang: voice?.lang || 'en-US',
        pitch,
        rateFactor,
        label,
      });
    };

    // 1. Primary assigned role voice (if not already blacklisted)
    if (profile.voice && !sessionFailedVoiceUris.has(profile.voice.voiceURI)) {
      pushCandidate(profile.voice, profile.pitch, profile.rateFactor, profile.voiceLabel);
      if (profile.pitch !== 1.0) {
        pushCandidate(profile.voice, 1.0, 1.0, `${profile.voiceLabel} (Pitch Normal)`);
      }
    }

    // 2. Fallback to reliable local OS voices matching role gender or any local English voice
    const localVoices = allVoices.filter(
      (v) => v.localService && !sessionFailedVoiceUris.has(v.voiceURI)
    );
    const matchesGender = (v: SpeechSynthesisVoice) =>
      role === 'female_1'
        ? FEMALE_NAME_PATTERN.test(v.name)
        : role === 'male_1' || role === 'male_2'
          ? MALE_NAME_PATTERN.test(v.name)
          : true;

    const orderedLocal = [
      ...localVoices.filter(matchesGender),
      ...localVoices.filter((v) => !matchesGender(v)),
    ];

    for (const lv of orderedLocal.slice(0, 3)) {
      pushCandidate(lv, 1.0, 1.0, `${lv.name} (Lokal)`);
    }

    // 3. Up to 2 remaining cloud/network voices (in case primary online voice failed transiently)
    const remoteVoices = allVoices.filter(
      (v) => !v.localService && !sessionFailedVoiceUris.has(v.voiceURI)
    );
    for (const rv of remoteVoices.slice(0, 2)) {
      pushCandidate(rv, 1.0, 1.0, rv.name);
    }

    // 4. Final browser default fallback (no voice property forced)
    pushCandidate(null, 1.0, 1.0, 'Browser Default');
    return candidates;
  }

  private speakTurn(index: number, token: number) {
    if (this.disposed || token !== this.runToken) return;
    const turn = this.turns[index];
    if (!turn) {
      this.finishRun();
      return;
    }

    const chunks = splitLongSpeechText(turn.text, 190);
    if (chunks.length === 0) {
      this.advanceToNextTurn(index, turn.voiceRole, token);
      return;
    }

    const candidates = this.buildCandidateLadder(turn.voiceRole);
    this.speakChunkWithCascade(index, turn.voiceRole, chunks, 0, candidates, 0, token);
  }

  private advanceToNextTurn(index: number, currentRole: VoiceRole, token: number) {
    if (this.disposed || token !== this.runToken) return;
    if (this.singleTurnMode || index + 1 >= this.turns.length) {
      this.finishRun();
      return;
    }

    const nextTurn = this.turns[index + 1];
    const baseGapMs =
      nextTurn?.voiceRole === 'narrator'
        ? 480
        : currentRole === nextTurn?.voiceRole
          ? 320
          : 380;
    const gapMs = Math.max(180, Math.round(baseGapMs / Math.min(this.speed, 1.15)));

    this.waitingInterTurnPause = true;
    this.timerId = setTimeout(() => {
      if (this.disposed || token !== this.runToken || this.status !== 'playing') return;
      this.waitingInterTurnPause = false;
      this.timerId = null;
      this.currentTurnIndex = index + 1;
      this.notify('playing', index + 1);
      this.speakTurn(index + 1, token);
    }, gapMs);
  }

  private speakChunkWithCascade(
    turnIndex: number,
    voiceRole: VoiceRole,
    chunks: string[],
    chunkIdx: number,
    candidates: VoiceAttempt[],
    candidateIdx: number,
    token: number
  ) {
    if (this.disposed || token !== this.runToken) return;

    const candidate = candidates[candidateIdx];
    if (!candidate) {
      this.clearWatchdog();
      this.activeUtterance = null;
      this.status = 'error';
      this.notify(
        'error',
        turnIndex,
        'Gagal memutar audio TTS browser pada semua voice yang dicoba.',
        true
      );
      return;
    }

    const synth = window.speechSynthesis;
    if (synth.paused) {
      synth.resume();
    }

    const utterance = new window.SpeechSynthesisUtterance(chunks[chunkIdx]);
    if (candidate.voice) {
      utterance.voice = candidate.voice;
    }
    utterance.lang = candidate.lang;
    utterance.pitch = candidate.pitch;
    utterance.rate = Math.max(
      0.5,
      Math.min(2.0, Number((this.speed * candidate.rateFactor).toFixed(2)))
    );

    let settled = false;
    let hasStarted = false;

    const handleAttemptFailure = (reason: string) => {
      if (settled || this.disposed || token !== this.runToken) return;
      settled = true;
      this.clearWatchdog();
      this.activeUtterance = null;

      if (candidate.voice) {
        sessionFailedVoiceUris.add(candidate.voice.voiceURI);
      }

      const nextCandidate = candidates[candidateIdx + 1];
      if (!nextCandidate) {
        this.status = 'error';
        this.notify(
          'error',
          turnIndex,
          `Gagal memutar audio TTS (${reason || 'synthesis-failed'}).`,
          true
        );
        return;
      }

      if (synth.speaking || synth.pending) {
        synth.cancel();
      }
      this.timerId = setTimeout(() => {
        if (this.disposed || token !== this.runToken || this.status !== 'playing') return;
        this.timerId = null;
        this.speakChunkWithCascade(
          turnIndex,
          voiceRole,
          chunks,
          chunkIdx,
          candidates,
          candidateIdx + 1,
          token
        );
      }, 45);
    };

    utterance.onstart = () => {
      if (settled || this.disposed || token !== this.runToken) return;
      hasStarted = true;
      this.clearWatchdog();
      this.notify('playing', turnIndex, undefined, false, candidate.label);
    };

    utterance.onboundary = () => {
      if (!hasStarted && !settled) {
        hasStarted = true;
        this.clearWatchdog();
      }
    };

    utterance.onend = () => {
      if (settled || this.disposed || token !== this.runToken) return;
      settled = true;
      this.clearWatchdog();
      this.activeUtterance = null;

      if (chunkIdx + 1 < chunks.length) {
        this.speakChunkWithCascade(
          turnIndex,
          voiceRole,
          chunks,
          chunkIdx + 1,
          candidates,
          candidateIdx,
          token
        );
        return;
      }

      this.advanceToNextTurn(turnIndex, voiceRole, token);
    };

    utterance.onerror = (event) => {
      if (settled || this.disposed || token !== this.runToken) return;
      if (event.error === 'interrupted' || event.error === 'canceled') {
        settled = true;
        this.clearWatchdog();
        return;
      }
      handleAttemptFailure(event.error || 'synthesis-failed');
    };

    this.activeUtterance = utterance;
    this.clearWatchdog();
    this.watchdogTimerId = setTimeout(() => {
      if (!hasStarted && !settled && !this.disposed && token === this.runToken && this.status === 'playing') {
        handleAttemptFailure('synthesis-timeout');
      }
    }, 2400);

    synth.speak(utterance);
  }
}
