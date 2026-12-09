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
}

const FEMALE_NAME_PATTERN =
  /\b(female|zira|jenny|aria|ana|michelle|sonia|libby|emma|ava|hazel|susan|samantha|karen|victoria|moira|tessa|serena|natasha|clara|fiona|kate|catherine|heather|linda)\b/i;

const MALE_NAME_PATTERN =
  /\b(male|david|mark|guy|christopher|eric|roger|ryan|andrew|brian|steffan|george|alex|daniel|fred|rishi|liam|connor|mitchell|thomas|oliver|william|james|richard)\b/i;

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

  if (name.includes('natural') || name.includes('online')) score += 25;
  if (name.includes('google')) score += 20;
  if (name.includes('microsoft')) score += 15;
  if (voice.localService) score += 5;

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
  if (englishVoices.length === 0) {
    return {
      female_1: {
        voice: null,
        voiceLabel: 'Default (Pitch Tinggi)',
        pitch: 1.15,
        rateFactor: 1.0,
        usesPitchFallback: true,
      },
      male_1: {
        voice: null,
        voiceLabel: 'Default (Pitch Rendah)',
        pitch: 0.85,
        rateFactor: 0.98,
        usesPitchFallback: true,
      },
      male_2: {
        voice: null,
        voiceLabel: 'Default (Pitch Bariton)',
        pitch: 0.78,
        rateFactor: 0.95,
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
    findUnusedVoice(englishVoices, (v) => FEMALE_NAME_PATTERN.test(v.name), used) ??
    englishVoices[0];
  used.add(femaleVoice.voiceURI);

  const male1Voice =
    findUnusedVoice(englishVoices, (v) => MALE_NAME_PATTERN.test(v.name), used) ??
    findUnusedVoice(englishVoices, () => true, used) ??
    englishVoices[0];
  used.add(male1Voice.voiceURI);

  const male2Voice =
    findUnusedVoice(englishVoices, (v) => MALE_NAME_PATTERN.test(v.name), used) ??
    findUnusedVoice(englishVoices, (v) => v.voiceURI !== femaleVoice.voiceURI, used) ??
    male1Voice;
  used.add(male2Voice.voiceURI);

  const narratorVoice =
    findUnusedVoice(englishVoices, (v) => v.lang.toLowerCase().startsWith('en-us'), used) ??
    findUnusedVoice(englishVoices, () => true, used) ??
    (male1Voice.voiceURI !== femaleVoice.voiceURI ? male1Voice : englishVoices[0]);

  const singleVoiceOnly = englishVoices.length === 1 || femaleVoice.voiceURI === male1Voice.voiceURI;
  const sameMale2 = male2Voice.voiceURI === male1Voice.voiceURI;

  return {
    female_1: {
      voice: femaleVoice,
      voiceLabel: femaleVoice.name,
      pitch: singleVoiceOnly ? 1.18 : 1.04,
      rateFactor: 1.0,
      usesPitchFallback: singleVoiceOnly,
    },
    male_1: {
      voice: male1Voice,
      voiceLabel: male1Voice.name,
      pitch: singleVoiceOnly ? 0.84 : 0.96,
      rateFactor: 0.98,
      usesPitchFallback: singleVoiceOnly,
    },
    male_2: {
      voice: male2Voice,
      voiceLabel: male2Voice.name,
      pitch: singleVoiceOnly || sameMale2 ? 0.78 : 0.92,
      rateFactor: 0.95,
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

  // Async initial read so browsers without voiceschanged still populate cleanly
  const initialTimer = setTimeout(emit, 0);
  // Secondary check for Windows Edge/Chrome delayed voice hydration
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
  private waitingInterTurnPause = false;
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private roleProfiles: Record<VoiceRole, RoleVoiceProfile> = assignRoleProfiles([]);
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

  setSpeed(nextSpeed: number) {
    this.speed = nextSpeed;
    // Apply speed live by cleanly restarting the active turn from its start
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
      this.notify('error', startIndex, 'Browser tidak mendukung Web Speech API.');
      return;
    }
    if (this.turns.length === 0 || startIndex < 0 || startIndex >= this.turns.length) {
      return;
    }

    this.cancelSynthAndTimer();
    this.runToken += 1;
    const token = this.runToken;
    this.singleTurnMode = singleTurnOnly;
    this.currentTurnIndex = startIndex;
    this.status = 'playing';
    this.notify('playing', startIndex);

    this.speakTurn(startIndex, token);
  }

  pause() {
    if (this.disposed || !isSpeechSynthesisSupported() || this.status !== 'playing') return;
    this.status = 'paused';
    if (this.waitingInterTurnPause && this.timerId) {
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
      // Recovery in case browser dropped paused utterance state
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

  private cancelSynthAndTimer() {
    this.waitingInterTurnPause = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.activeUtterance = null;
    if (isSpeechSynthesisSupported()) {
      window.speechSynthesis.cancel();
    }
  }

  private finishRun() {
    if (this.disposed) return;
    this.status = 'ended';
    this.activeUtterance = null;
    this.waitingInterTurnPause = false;
    this.notify('ended', Math.max(0, this.turns.length - 1));
  }

  private notify(status: PlaybackStatus, turnIndex: number, errorMessage?: string) {
    if (this.disposed || !this.onProgress) return;
    this.onProgress({ status, turnIndex, errorMessage });
  }

  private speakTurn(index: number, token: number) {
    if (this.disposed || token !== this.runToken) return;
    const turn = this.turns[index];
    if (!turn) {
      this.finishRun();
      return;
    }

    const utterance = new window.SpeechSynthesisUtterance(turn.text);
    const profile = this.roleProfiles[turn.voiceRole] ?? this.roleProfiles.narrator;

    if (profile.voice) {
      utterance.voice = profile.voice;
      utterance.lang = profile.voice.lang;
    } else {
      utterance.lang = 'en-US';
    }

    utterance.pitch = profile.pitch;
    utterance.rate = Math.max(0.5, Math.min(2.0, Number((this.speed * profile.rateFactor).toFixed(2))));

    utterance.onend = () => {
      if (this.disposed || token !== this.runToken) return;
      this.activeUtterance = null;

      if (this.singleTurnMode || index + 1 >= this.turns.length) {
        this.finishRun();
        return;
      }

      const nextTurn = this.turns[index + 1];
      const baseGapMs =
        nextTurn?.voiceRole === 'narrator'
          ? 480
          : turn.voiceRole === nextTurn?.voiceRole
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
    };

    utterance.onerror = (event) => {
      if (this.disposed || token !== this.runToken) return;
      if (event.error === 'interrupted' || event.error === 'canceled') {
        return;
      }
      this.activeUtterance = null;
      this.status = 'error';
      this.notify(
        'error',
        index,
        `Gagal memutar audio TTS (${event.error || 'synthesis-error'}). Anda dapat membuka naskah darurat di bawah.`
      );
    };

    this.activeUtterance = utterance;
    window.speechSynthesis.speak(utterance);
  }
}
