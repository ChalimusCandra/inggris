'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EvidenceHighlightedText } from '@/components/common/EvidenceHighlightedText';
import type { ClientListeningBundle, VoiceRole } from '@/lib/types/toefl';
import {
  getEmptyTtsSnapshot,
  LISTENING_SPEED_OPTIONS,
  ListeningSpeechController,
  subscribeEnglishVoices,
  type ListeningSpeed,
  type PlaybackStatus,
  type TtsEnvironmentSnapshot,
} from '@/lib/tts/web-speech';
import { ServerAudioController } from '@/lib/tts/server-audio';

interface ListeningPlayerProps {
  bundle: ClientListeningBundle;
  questionNumbers: number[];
  activeQuestionId: string;
  activeEvidenceQuote?: string;
  isCurrentQuestionAnswered: boolean;
  isSessionCompleted?: boolean;
  playCount: number;
  onAudioStarted: (audioGroupId: string) => void;
  onSelectQuestionNumber?: (indexInGroup: number) => void;
}

const PART_INFO: Record<ClientListeningBundle['part'], { badge: string; label: string; desc: string }> = {
  A: {
    badge: 'Part A',
    label: 'Short Conversation',
    desc: 'Fokus pada kalimat pembicara kedua & hindari bunyi mirip.',
  },
  B: {
    badge: 'Part B',
    label: 'Longer Conversation',
    desc: '1 audio ini mencakup beberapa soal berurutan. Jawaban muncul berurutan.',
  },
  C: {
    badge: 'Part C',
    label: 'Talk / Lecture',
    desc: 'Kuliah atau pengumuman singkat untuk beberapa soal berurutan.',
  },
};

const ROLE_BADGE_STYLE: Record<VoiceRole, string> = {
  female_1: 'bg-rose-100 text-rose-800 border-rose-200',
  male_1: 'bg-blue-100 text-blue-800 border-blue-200',
  male_2: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  narrator: 'bg-slate-200 text-slate-800 border-slate-300',
};

export function ListeningPlayer({
  bundle,
  questionNumbers,
  activeQuestionId,
  activeEvidenceQuote,
  isCurrentQuestionAnswered,
  isSessionCompleted = false,
  playCount,
  onAudioStarted,
  onSelectQuestionNumber,
}: ListeningPlayerProps) {
  const browserControllerRef = useRef<ListeningSpeechController | null>(null);
  const serverControllerRef = useRef<ServerAudioController | null>(null);
  const singleTurnRef = useRef(false);
  const activeEngineRef = useRef<'browser' | 'server'>('browser');
  const speedRef = useRef<ListeningSpeed>(1.0);

  const [ttsEnv, setTtsEnv] = useState<TtsEnvironmentSnapshot>(() => getEmptyTtsSnapshot());
  const [speed, setSpeed] = useState<ListeningSpeed>(1.0);
  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [activeVoiceLabel, setActiveVoiceLabel] = useState<string | null>(null);
  const [preferredEngine, setPreferredEngine] = useState<'auto' | 'browser' | 'server'>('auto');
  const [browserFailedCompletely, setBrowserFailedCompletely] = useState(false);
  const [serverUnavailable, setServerUnavailable] = useState(false);
  const [reviewOpenIds, setReviewOpenIds] = useState<Record<string, boolean>>({});
  const reviewModeOpen = Boolean(reviewOpenIds[activeQuestionId]);

  const noBrowserVoices =
    ttsEnv.voicesLoaded && (!ttsEnv.supported || ttsEnv.englishVoices.length === 0);
  const usingServerEngine =
    preferredEngine === 'server' ||
    (preferredEngine === 'auto' && (browserFailedCompletely || noBrowserVoices));
  const audioCompletelyUnavailable = noBrowserVoices && serverUnavailable;

  useEffect(() => {
    activeEngineRef.current = usingServerEngine ? 'server' : 'browser';
  }, [usingServerEngine]);

  const setReviewModeOpen = (open: boolean) => {
    setReviewOpenIds((prev) => ({
      ...prev,
      [activeQuestionId]: open,
    }));
  };

  // Initialize Browser TTS + Server Audio Fallback controllers per listening bundle
  useEffect(() => {
    const serverController = new ServerAudioController((event) => {
      if (activeEngineRef.current !== 'server') return;
      setStatus(event.status);
      setCurrentTurnIndex(event.turnIndex);
      if (event.activeVoiceLabel) {
        setActiveVoiceLabel(event.activeVoiceLabel);
      }
      if (event.status === 'error') {
        setServerUnavailable(true);
        setTtsError(event.errorMessage ?? 'Gagal memutar audio TTS.');
      } else {
        setServerUnavailable(false);
        setTtsError(event.errorMessage ?? null);
      }
    });
    serverController.setSpeed(speedRef.current);
    serverController.setTurns(bundle.turns);
    serverControllerRef.current = serverController;

    const browserController = new ListeningSpeechController((event) => {
      if (activeEngineRef.current !== 'browser') return;

      if (event.status === 'error' && event.allBrowserVoicesFailed) {
        // Auto-escalate seamlessly to Windows local Server WAV Audio without breaking playback
        activeEngineRef.current = 'server';
        setBrowserFailedCompletely(true);
        setPreferredEngine('server');
        setTtsError(null);
        setStatus('playing');
        setCurrentTurnIndex(event.turnIndex);
        serverController.playFrom(event.turnIndex, singleTurnRef.current);
        return;
      }

      setStatus(event.status);
      setCurrentTurnIndex(event.turnIndex);
      if (event.activeVoiceLabel) {
        setActiveVoiceLabel(event.activeVoiceLabel);
      }
      setTtsError(event.errorMessage ?? null);
    });
    browserController.setSpeed(speedRef.current);
    browserController.setTurns(bundle.turns);
    browserControllerRef.current = browserController;

    const unsubscribe = subscribeEnglishVoices((snapshot) => {
      setTtsEnv(snapshot);
      browserController.setAvailableVoices(snapshot.englishVoices);
      browserController.setRoleProfiles(snapshot.roleProfiles);
    });

    return () => {
      unsubscribe();
      browserController.dispose();
      serverController.dispose();
      browserControllerRef.current = null;
      serverControllerRef.current = null;
    };
  }, [bundle]);

  const partMeta = PART_INFO[bundle.part];
  const transcriptUnlocked = isCurrentQuestionAnswered || isSessionCompleted || reviewModeOpen;

  const activeTurn = bundle.turns[currentTurnIndex];
  const progressPct =
    status === 'ended'
      ? 100
      : bundle.turns.length > 0 && (status === 'playing' || status === 'paused')
        ? Math.round(((currentTurnIndex + 1) / bundle.turns.length) * 100)
        : 0;

  const getActiveController = () =>
    activeEngineRef.current === 'server'
      ? serverControllerRef.current
      : browserControllerRef.current;

  const handlePrimaryPlay = () => {
    const controller = getActiveController();
    if (!controller) return;
    setTtsError(null);

    if (status === 'playing') {
      controller.pause();
      return;
    }
    if (status === 'paused') {
      controller.resume();
      return;
    }

    singleTurnRef.current = false;
    onAudioStarted(bundle.audioGroupId);
    controller.playFrom(0, false);
  };

  const handleReplayFull = () => {
    const controller = getActiveController();
    if (!controller) return;
    setTtsError(null);
    singleTurnRef.current = false;
    onAudioStarted(bundle.audioGroupId);
    controller.playFrom(0, false);
  };

  const handleStop = () => {
    browserControllerRef.current?.stop(true);
    serverControllerRef.current?.stop(true);
    setStatus('idle');
    setCurrentTurnIndex(0);
  };

  const handleSpeedChange = (nextSpeed: ListeningSpeed) => {
    speedRef.current = nextSpeed;
    setSpeed(nextSpeed);
    browserControllerRef.current?.setSpeed(nextSpeed);
    serverControllerRef.current?.setSpeed(nextSpeed);
  };

  const handlePlaySingleTurn = (turnIdx: number) => {
    const controller = getActiveController();
    if (!controller) return;
    setTtsError(null);
    singleTurnRef.current = true;
    controller.playFrom(turnIdx, true);
  };

  const handleSwitchAudioEngine = (target: 'browser' | 'server') => {
    browserControllerRef.current?.stop(true);
    serverControllerRef.current?.stop(true);
    activeEngineRef.current = target;
    setPreferredEngine(target);
    if (target === 'browser') {
      setBrowserFailedCompletely(false);
    }
    setTtsError(null);
    setActiveVoiceLabel(null);
    setStatus('idle');
    setCurrentTurnIndex(0);
  };

  const speakerStatusLabel = (() => {
    if (status === 'playing' && activeTurn) {
      return `${activeTurn.speaker} sedang berbicara... (Segmen ${currentTurnIndex + 1}/${bundle.turns.length})`;
    }
    if (status === 'paused' && activeTurn) {
      return `Dijeda pada ${activeTurn.speaker} (Segmen ${currentTurnIndex + 1}/${bundle.turns.length})`;
    }
    if (status === 'ended') {
      return 'Audio selesai diputar. Pilih jawaban atau klik Putar Ulang Audio.';
    }
    if (audioCompletelyUnavailable) {
      return 'Suara audio TTS tidak tersedia pada lingkungan ini.';
    }
    return `Audio siap diputar (${bundle.turns.length} segmen percakapan/kuliah).`;
  })();

  const evidenceToHighlight = isCurrentQuestionAnswered || isSessionCompleted
    ? activeEvidenceQuote ?? bundle.keyEvidenceText
    : undefined;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Top Part Header */}
      <div className="border-b border-slate-200 bg-gradient-to-r from-amber-50/90 via-white to-blue-50/70 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-600 px-3 py-1 text-xs font-bold text-white">
              <Headphones className="h-3.5 w-3.5" />
              {partMeta.badge} &bull; {partMeta.label}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              Diputar {playCount}x
            </span>
          </div>

          {questionNumbers.length > 1 && (
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[11px] font-semibold text-slate-500">Soal grup ini:</span>
              {questionNumbers.map((num, idx) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => onSelectQuestionNumber?.(idx)}
                  className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:border-blue-400 hover:text-blue-700"
                >
                  #{num}
                </button>
              ))}
            </div>
          )}
        </div>

        <h2 className="mt-2 text-sm font-bold text-slate-900 sm:text-base">
          {transcriptUnlocked
            ? bundle.title
            : `Audio ${partMeta.badge}: ${partMeta.label} (${bundle.turns.length} segmen)`}
        </h2>
        <p className="mt-0.5 text-xs text-slate-600">{partMeta.desc}</p>
      </div>

      {/* Player Controls Area */}
      <div className="space-y-4 p-5">
        {/* Speaker indicator & turn progress (NO dialog text leaked) */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {status === 'playing' ? (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-white animate-pulse">
                  <Volume2 className="h-4 w-4" />
                </span>
              ) : audioCompletelyUnavailable ? (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                  <VolumeX className="h-4 w-4" />
                </span>
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-slate-700">
                  <Headphones className="h-4 w-4" />
                </span>
              )}
              <div>
                <p className="text-xs font-bold text-slate-900 sm:text-sm">{speakerStatusLabel}</p>
                {usingServerEngine ? (
                  <p className="text-[11px] text-emerald-700 font-medium">
                    Audio Server Aktif (Windows Speech Fallback
                    {activeVoiceLabel ? ` • ${activeVoiceLabel}` : ''})
                  </p>
                ) : (
                  ttsEnv.supported &&
                  ttsEnv.englishVoices.length > 0 && (
                    <p className="text-[11px] text-slate-500">
                      TTS Browser Aktif ({ttsEnv.englishVoices.length} voice Inggris tersedia
                      {activeVoiceLabel
                        ? ` • ${activeVoiceLabel}`
                        : ttsEnv.roleProfiles.female_1.usesPitchFallback
                          ? ' • Variasi pitch aktif'
                          : ''}
                      )
                    </p>
                  )
                )}
              </div>
            </div>

            {!audioCompletelyUnavailable && (
              <button
                type="button"
                onClick={() =>
                  handleSwitchAudioEngine(usingServerEngine ? 'browser' : 'server')
                }
                disabled={usingServerEngine && noBrowserVoices}
                className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {usingServerEngine ? 'Coba TTS Browser' : 'Pakai Audio Server'}
              </button>
            )}
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Segmen Dots */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {bundle.turns.map((turn, idx) => {
              const isCurrent =
                (status === 'playing' || status === 'paused') && idx === currentTurnIndex;
              const isDone =
                status === 'ended' ||
                ((status === 'playing' || status === 'paused') && idx < currentTurnIndex);
              return (
                <span
                  key={idx}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                    isCurrent
                      ? 'bg-blue-700 text-white shadow-sm'
                      : isDone
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  {idx + 1}. {turn.speaker}
                </span>
              );
            })}
          </div>
        </div>

        {/* Play / Pause / Replay / Stop / Speed Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={audioCompletelyUnavailable}
              onClick={handlePrimaryPlay}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 sm:text-sm"
            >
              {status === 'playing' ? (
                <>
                  <Pause className="h-4 w-4" />
                  Jeda Audio
                </>
              ) : status === 'paused' ? (
                <>
                  <Play className="h-4 w-4" />
                  Lanjutkan
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  {status === 'ended' || playCount > 0 ? 'Putar Ulang Audio' : 'Putar Audio'}
                </>
              )}
            </button>

            {(status === 'playing' || status === 'paused') && (
              <>
                <button
                  type="button"
                  onClick={handleReplayFull}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Ulangi Awal
                </button>
                <button
                  type="button"
                  onClick={handleStop}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Square className="h-3.5 w-3.5" />
                  Berhenti
                </button>
              </>
            )}
          </div>

          {/* Speed Control Pills */}
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-xs font-semibold text-slate-500">Kecepatan:</span>
            {LISTENING_SPEED_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleSpeedChange(opt)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                  speed === opt
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {opt === 1 ? '1.0' : opt}x
              </button>
            ))}
          </div>
        </div>

        {/* TTS Unavailable or Error Fallback Notice */}
        {(audioCompletelyUnavailable || ttsError) && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div className="space-y-1.5">
                <p className="font-semibold">
                  {ttsError ??
                    'Browser atau sistem operasi saat ini tidak menyediakan suara TTS bahasa Inggris.'}
                </p>
                <p>
                  Gunakan Microsoft Edge / Google Chrome terbaru di desktop untuk suara Web Speech
                  Inggris otomatis, atau buka naskah darurat di bawah agar latihan tetap bisa
                  dilanjutkan.
                </p>
                {!transcriptUnlocked && (
                  <button
                    type="button"
                    onClick={() => setReviewModeOpen(true)}
                    className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Buka Naskah Darurat (Fallback Tanpa Audio)
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Transcript Lock / Viewer */}
        <div className="border-t border-slate-100 pt-4">
          {!transcriptUnlocked ? (
            <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-2.5">
                <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <div className="text-xs text-slate-600">
                  <p className="font-bold text-slate-800">Transkrip Audio Disembunyikan</p>
                  <p className="mt-0.5 leading-relaxed">
                    Untuk melatih pendengaran sesuai standar TOEFL, transkrip dan bukti jawaban baru
                    dibuka setelah Anda memilih jawaban.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setReviewModeOpen(true)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Eye className="h-3.5 w-3.5" />
                Mode Review Terbuka
              </button>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
                  <Eye className="h-3.5 w-3.5" />
                  Transkrip Audio
                  {reviewModeOpen && !isCurrentQuestionAnswered && !isSessionCompleted
                    ? ' (Mode Review Terbuka)'
                    : ' (Terbuka Setelah Menjawab)'}
                </span>

                {reviewModeOpen && !isCurrentQuestionAnswered && !isSessionCompleted && (
                  <button
                    type="button"
                    onClick={() => setReviewModeOpen(false)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <EyeOff className="h-3 w-3" />
                    Sembunyikan Lagi
                  </button>
                )}
              </div>

              <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {bundle.turns.map((turn, idx) => {
                  const isActiveSpeaking =
                    (status === 'playing' || status === 'paused') && idx === currentTurnIndex;
                  return (
                    <div
                      key={idx}
                      className={`rounded-lg border p-3 text-sm transition-colors ${
                        isActiveSpeaking
                          ? 'border-blue-400 bg-blue-50/80 ring-1 ring-blue-300'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-bold ${
                            ROLE_BADGE_STYLE[turn.voiceRole]
                          }`}
                        >
                          {turn.speaker}
                        </span>

                        {!audioCompletelyUnavailable && (
                          <button
                            type="button"
                            onClick={() => handlePlaySingleTurn(idx)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Play className="h-2.5 w-2.5" />
                            Putar Segmen
                          </button>
                        )}
                      </div>
                      <p className="leading-relaxed text-slate-800">
                        <EvidenceHighlightedText text={turn.text} quote={evidenceToHighlight} />
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Sticky Quick Audio Controls (< 1024px) */}
      <div className="fixed inset-x-3 bottom-3 z-30 flex items-center justify-between gap-2 rounded-2xl border border-slate-300 bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur-sm lg:hidden">
        <div className="min-w-0 flex-1">
          <span className="block truncate text-xs font-bold text-slate-900">
            {partMeta.badge} &bull;{' '}
            {status === 'playing' && activeTurn
              ? `${activeTurn.speaker} (${currentTurnIndex + 1}/${bundle.turns.length})`
              : status === 'paused' && activeTurn
                ? `Dijeda (${currentTurnIndex + 1}/${bundle.turns.length})`
                : status === 'ended'
                  ? 'Audio selesai'
                  : 'Siap diputar'}
          </span>
          <span className="block text-[11px] text-slate-500">
            Diputar {playCount}x &bull; {speed.toFixed(speed === 1 ? 1 : 2).replace(/0$/, '')}x
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            disabled={audioCompletelyUnavailable}
            onClick={handlePrimaryPlay}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:bg-slate-300"
          >
            {status === 'playing' ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Jeda
              </>
            ) : status === 'paused' ? (
              <>
                <Play className="h-3.5 w-3.5" />
                Lanjut
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                Putar
              </>
            )}
          </button>
          <button
            type="button"
            disabled={audioCompletelyUnavailable}
            onClick={handleReplayFull}
            aria-label="Putar ulang audio dari awal"
            className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
