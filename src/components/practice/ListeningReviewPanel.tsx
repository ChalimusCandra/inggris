'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Headphones, Play, Square } from 'lucide-react';
import { EvidenceHighlightedText } from '@/components/common/EvidenceHighlightedText';
import type { ClientListeningBundle } from '@/lib/types/toefl';
import {
  ListeningSpeechController,
  subscribeEnglishVoices,
  type PlaybackStatus,
} from '@/lib/tts/web-speech';

interface ListeningReviewPanelProps {
  bundle: ClientListeningBundle;
  evidenceQuote?: string;
}

export function ListeningReviewPanel({ bundle, evidenceQuote }: ListeningReviewPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const [ttsSupported, setTtsSupported] = useState(false);
  const controllerRef = useRef<ListeningSpeechController | null>(null);

  useEffect(() => {
    const controller = new ListeningSpeechController((ev) => {
      setStatus(ev.status);
    });
    controller.setTurns(bundle.turns);
    controllerRef.current = controller;

    const unsubscribe = subscribeEnglishVoices((snap) => {
      setTtsSupported(snap.supported && snap.englishVoices.length > 0);
      controller.setRoleProfiles(snap.roleProfiles);
    });

    return () => {
      unsubscribe();
      controller.dispose();
      controllerRef.current = null;
    };
  }, [bundle]);

  const togglePlay = () => {
    const c = controllerRef.current;
    if (!c) return;
    if (status === 'playing') {
      c.stop(true);
    } else {
      c.playFrom(0, false);
    }
  };

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/40 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 hover:underline"
        >
          <Headphones className="h-3.5 w-3.5" />
          {expanded ? 'Sembunyikan Transkrip Audio' : `Buka Transkrip Audio (${bundle.title})`}
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        {ttsSupported && (
          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
          >
            {status === 'playing' ? (
              <>
                <Square className="h-3 w-3" /> Stop Audio
              </>
            ) : (
              <>
                <Play className="h-3 w-3" /> Putar Audio
              </>
            )}
          </button>
        )}
      </div>

      {expanded && (
        <div className="mt-3 space-y-2 border-t border-amber-200/70 pt-3">
          {bundle.turns.map((turn, idx) => (
            <div key={idx} className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs sm:text-sm">
              <span className="font-bold text-slate-900">{turn.speaker}: </span>
              <span className="text-slate-700">
                <EvidenceHighlightedText
                  text={turn.text}
                  quote={evidenceQuote ?? bundle.keyEvidenceText}
                />
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
