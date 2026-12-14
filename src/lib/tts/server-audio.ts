import type { PlaybackStatus, SpeechProgressEvent } from '@/lib/tts/web-speech';
import type { ListeningTurn, VoiceRole } from '@/lib/types/toefl';

const ROLE_LABELS: Record<VoiceRole, string> = {
  male_1: 'Windows Male (Mark/David)',
  female_1: 'Windows Female (Zira/Hazel)',
  male_2: 'Windows Male Baritone (George/David)',
  narrator: 'Windows Narrator',
};

export class ServerAudioController {
  private runToken = 0;
  private status: PlaybackStatus = 'idle';
  private turns: ListeningTurn[] = [];
  private currentTurnIndex = 0;
  private singleTurnMode = false;
  private speed = 1.0;
  private timerId: ReturnType<typeof setTimeout> | null = null;
  private waitingInterTurnPause = false;
  private activeAudio: HTMLAudioElement | null = null;
  private abortController: AbortController | null = null;
  private blobUrlCache = new Map<string, string>();
  private inFlightCache = new Map<string, Promise<string>>();
  private disposed = false;
  private onProgress?: (event: SpeechProgressEvent) => void;

  constructor(onProgress?: (event: SpeechProgressEvent) => void) {
    this.onProgress = onProgress;
  }

  setSpeed(nextSpeed: number) {
    this.speed = nextSpeed;
    if (this.activeAudio && !this.disposed) {
      this.activeAudio.playbackRate = Math.max(0.5, Math.min(2.0, nextSpeed));
    }
  }

  setTurns(turns: ListeningTurn[]) {
    this.stop(true);
    this.turns = turns;
    this.currentTurnIndex = 0;
  }

  playFrom(startIndex = 0, singleTurnOnly = false) {
    if (this.disposed || typeof window === 'undefined' || typeof Audio === 'undefined') {
      this.notify('error', startIndex, 'Pemutar audio HTML5 tidak tersedia di browser ini.');
      return;
    }
    if (this.turns.length === 0 || startIndex < 0 || startIndex >= this.turns.length) {
      return;
    }

    this.cancelPlayback();
    this.runToken += 1;
    const token = this.runToken;
    this.singleTurnMode = singleTurnOnly;
    this.currentTurnIndex = startIndex;
    this.status = 'playing';
    this.notify('playing', startIndex, undefined, false, 'Menyiapkan audio server...');

    void this.playTurn(startIndex, token);
  }

  pause() {
    if (this.disposed || this.status !== 'playing') return;
    this.status = 'paused';
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.activeAudio) {
      this.activeAudio.pause();
    }
    this.notify('paused', this.currentTurnIndex);
  }

  resume() {
    if (this.disposed || this.status !== 'paused') return;
    this.status = 'playing';
    this.notify('playing', this.currentTurnIndex);

    if (this.waitingInterTurnPause) {
      this.waitingInterTurnPause = false;
      const nextIdx = this.currentTurnIndex + 1;
      if (nextIdx < this.turns.length && !this.singleTurnMode) {
        this.currentTurnIndex = nextIdx;
        this.notify('playing', nextIdx);
        void this.playTurn(nextIdx, this.runToken);
      } else {
        this.finishRun();
      }
      return;
    }

    if (this.activeAudio) {
      this.activeAudio.playbackRate = Math.max(0.5, Math.min(2.0, this.speed));
      void this.activeAudio.play().catch(() => {
        this.playFrom(this.currentTurnIndex, this.singleTurnMode);
      });
    } else {
      this.playFrom(this.currentTurnIndex, this.singleTurnMode);
    }
  }

  stop(resetIndex = true) {
    this.runToken += 1;
    this.cancelPlayback();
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
    this.cancelPlayback();
    for (const url of this.blobUrlCache.values()) {
      URL.revokeObjectURL(url);
    }
    this.blobUrlCache.clear();
    this.inFlightCache.clear();
  }

  private cancelPlayback() {
    this.waitingInterTurnPause = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    if (this.activeAudio) {
      this.activeAudio.onended = null;
      this.activeAudio.onerror = null;
      this.activeAudio.pause();
      this.activeAudio.currentTime = 0;
      this.activeAudio = null;
    }
  }

  private finishRun() {
    if (this.disposed) return;
    this.status = 'ended';
    this.activeAudio = null;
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

  private async getTurnAudioUrl(turn: ListeningTurn, signal?: AbortSignal): Promise<string> {
    const key = `${turn.voiceRole}::${turn.text.replace(/\s+/g, ' ').trim()}`;
    const cached = this.blobUrlCache.get(key);
    if (cached) return cached;

    let pending = this.inFlightCache.get(key);
    if (!pending) {
      pending = (async () => {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: turn.text,
            voiceRole: turn.voiceRole,
            rate: 1.0,
          }),
          signal,
        });

        if (!res.ok) {
          let errDetail = `HTTP ${res.status}`;
          try {
            const j = (await res.json()) as { error?: string };
            if (j?.error) errDetail = j.error;
          } catch {
            // ignore non-json error body
          }
          throw new Error(errDetail);
        }

        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        this.blobUrlCache.set(key, objectUrl);
        return objectUrl;
      })();

      this.inFlightCache.set(key, pending);
    }

    try {
      return await pending;
    } finally {
      if (this.inFlightCache.get(key) === pending) {
        this.inFlightCache.delete(key);
      }
    }
  }

  private async playTurn(index: number, token: number) {
    if (this.disposed || token !== this.runToken) return;
    const turn = this.turns[index];
    if (!turn) {
      this.finishRun();
      return;
    }

    const abortCtrl = new AbortController();
    this.abortController = abortCtrl;

    try {
      const audioUrl = await this.getTurnAudioUrl(turn, abortCtrl.signal);
      if (this.disposed || token !== this.runToken || this.status !== 'playing') return;

      // Prefetch next turn quietly in background for smooth speaker handoff
      if (!this.singleTurnMode && index + 1 < this.turns.length) {
        void this.getTurnAudioUrl(this.turns[index + 1]).catch(() => undefined);
      }

      const audio = new Audio(audioUrl);
      audio.playbackRate = Math.max(0.5, Math.min(2.0, this.speed));
      this.activeAudio = audio;

      audio.onended = () => {
        if (this.disposed || token !== this.runToken) return;
        this.activeAudio = null;

        if (this.singleTurnMode || index + 1 >= this.turns.length) {
          this.finishRun();
          return;
        }

        const nextTurn = this.turns[index + 1];
        const baseGapMs =
          nextTurn?.voiceRole === 'narrator'
            ? 450
            : turn.voiceRole === nextTurn?.voiceRole
              ? 300
              : 350;
        const gapMs = Math.max(160, Math.round(baseGapMs / Math.min(this.speed, 1.15)));

        this.waitingInterTurnPause = true;
        this.timerId = setTimeout(() => {
          if (this.disposed || token !== this.runToken || this.status !== 'playing') return;
          this.waitingInterTurnPause = false;
          this.timerId = null;
          this.currentTurnIndex = index + 1;
          this.notify('playing', index + 1);
          void this.playTurn(index + 1, token);
        }, gapMs);
      };

      audio.onerror = () => {
        if (this.disposed || token !== this.runToken) return;
        this.activeAudio = null;
        this.status = 'error';
        this.notify(
          'error',
          index,
          'Gagal memutar file audio dari server lokal. Anda dapat membuka naskah darurat di bawah.'
        );
      };

      this.notify('playing', index, undefined, false, ROLE_LABELS[turn.voiceRole]);
      await audio.play();
    } catch (err) {
      if (this.disposed || token !== this.runToken) return;
      if ((err as { name?: string })?.name === 'AbortError') return;

      this.activeAudio = null;
      this.status = 'error';
      const detail = err instanceof Error ? err.message : 'server-tts-error';
      this.notify(
        'error',
        index,
        `Gagal memutar audio TTS (${detail}). Anda dapat membuka naskah darurat di bawah.`
      );
    }
  }
}
