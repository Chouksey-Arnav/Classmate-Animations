import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Camera, Check, X } from 'lucide-react';
import { soundscape } from '../animation/soundscape';
import { WakeLogoRibbon, WakePhase } from './WakeLogoRibbon';

export type WakePlacement =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type WakeIdleStyle = 'minimal' | 'bar';
export type WakeAudioMode = 'simulated' | 'microphone';
export type MacKeybindId = 'opt-shift-space' | 'opt-shift-c' | 'ctrl-shift-space';

export const MAC_KEYBINDS: {
  id: MacKeybindId;
  label: string;
  hint: string;
}[] = [
  {
    id: 'opt-shift-space',
    label: '⌥ ⇧ Space',
    hint: 'Default · Clear of Fn (Wispr Flow), ⌥ Space (Granola), and ⌘ Space',
  },
  {
    id: 'opt-shift-c',
    label: '⌥ ⇧ C',
    hint: 'Mnemonic for Classmate · Avoids DevTools ⌘ ⌥ C',
  },
  {
    id: 'ctrl-shift-space',
    label: '⌃ ⇧ Space',
    hint: 'Left-hand alternate · Clear of Spotlight & input switch',
  },
];

export interface WakeSettings {
  placement: WakePlacement;
  idleStyle: WakeIdleStyle;
  audioMode: WakeAudioMode;
  keybind?: MacKeybindId;
}

interface HeyClassmatePresenceProps {
  settings: WakeSettings;
  darkMode: boolean;
  cameraLinked: boolean;
  onToggleCamera: () => void;
  sampleTranscript: string;
  guidedReply: string;
  externalTriggerCount?: number;
  forcedPhase?: WakePhase | null;
  slowMo?: boolean;
  contained?: boolean;
  onWakeComplete?: () => void;
  onPhaseChange?: (phase: WakePhase) => void;
}

const BAND_COUNT = 25;

export const HeyClassmatePresence: React.FC<HeyClassmatePresenceProps> = ({
  settings,
  cameraLinked,
  onToggleCamera,
  sampleTranscript,
  guidedReply,
  externalTriggerCount = 0,
  forcedPhase = null,
  slowMo = false,
  contained = false,
  onWakeComplete,
  onPhaseChange,
}) => {
  const [phase, setPhase] = useState<WakePhase>('dormant');
  const [audioLevel, setAudioLevel] = useState(0.48);
  const [spectrumBins, setSpectrumBins] = useState<number[] | undefined>(
    undefined
  );
  const [visibleWords, setVisibleWords] = useState(0);
  const [micNotice, setMicNotice] = useState<string | null>(null);

  const timersRef = useRef<number[]>([]);
  const simRafRef = useRef<number | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const activePhase = forcedPhase ?? phase;

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const stopMic = () => {
    if (simRafRef.current !== null) {
      cancelAnimationFrame(simRafRef.current);
      simRafRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setSpectrumBins(undefined);
  };

  useEffect(() => {
    return () => {
      clearTimers();
      stopMic();
    };
  }, []);

  useEffect(() => {
    onPhaseChange?.(activePhase);
  }, [activePhase, onPhaseChange]);

  useEffect(() => {
    if (activePhase !== 'listening') {
      stopMic();
      return;
    }

    let cancelled = false;

    const startSimulatedEnvelope = () => {
      setSpectrumBins(undefined);
      const start = performance.now();
      const tick = (now: number) => {
        if (cancelled) return;
        const t = (now - start) / 1000;
        const envelope =
          0.38 +
          0.32 * Math.abs(Math.sin(t * 5.6)) +
          0.22 * Math.sin(t * 12.1) * Math.cos(t * 2.4);
        setAudioLevel(Math.max(0.2, Math.min(1, envelope)));
        simRafRef.current = requestAnimationFrame(tick);
      };
      simRafRef.current = requestAnimationFrame(tick);
    };

    if (
      settings.audioMode === 'microphone' &&
      navigator.mediaDevices?.getUserMedia
    ) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          setMicNotice(null);
          micStreamRef.current = stream;
          const Ctx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
              .webkitAudioContext;
          const ctx = new Ctx();
          audioCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 128;
          analyser.smoothingTimeConstant = 0.72;
          src.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);

          const tick = () => {
            if (cancelled) return;
            analyser.getByteFrequencyData(data);
            const center = (BAND_COUNT - 1) / 2;
            const nextBins = Array.from({ length: BAND_COUNT }, (_, idx) => {
              const mirroredBin = Math.round(Math.abs(idx - center) * 1.15) + 1;
              return Math.min(1, (data[mirroredBin] || 0) / 165);
            });
            const avg = nextBins.reduce((a, b) => a + b, 0) / BAND_COUNT;
            setSpectrumBins(nextBins);
            setAudioLevel(Math.max(0.18, avg));
            simRafRef.current = requestAnimationFrame(tick);
          };
          simRafRef.current = requestAnimationFrame(tick);
        })
        .catch(() => {
          setMicNotice('Simulated voice');
          startSimulatedEnvelope();
        });
    } else {
      setMicNotice(null);
      startSimulatedEnvelope();
    }

    return () => {
      cancelled = true;
      stopMic();
    };
  }, [activePhase, settings.audioMode]);

  const words = sampleTranscript.split(' ');
  useEffect(() => {
    if (activePhase !== 'listening') {
      if (activePhase === 'dormant') setVisibleWords(0);
      return;
    }
    setVisibleWords(2);
    const interval = window.setInterval(
      () => {
        setVisibleWords((prev) => (prev < words.length ? prev + 1 : prev));
      },
      slowMo ? 240 : 140
    );
    return () => window.clearInterval(interval);
  }, [activePhase, words.length, slowMo]);

  const startWakeSequence = () => {
    if (forcedPhase) return;
    clearTimers();
    soundscape.playMicroWake();
    setPhase('waking');
    setVisibleWords(0);

    // Hold crisp Classmate mark just long enough to register (340ms, or 680ms slowMo),
    // then trigger continuous 440ms optical dissolve into the 25-band voice instrument.
    const wakeHold = slowMo ? 680 : 340;
    const listenDuration = slowMo ? 4400 : 3400;

    const t1 = window.setTimeout(() => {
      setPhase('listening');
    }, wakeHold);

    const t2 = window.setTimeout(() => {
      soundscape.playGuideResolve();
      setPhase('guiding');
      onWakeComplete?.();
    }, wakeHold + listenDuration);

    timersRef.current.push(t1, t2);
  };

  const finishListeningEarly = () => {
    if (forcedPhase) return;
    clearTimers();
    soundscape.playGuideResolve();
    setPhase('guiding');
    onWakeComplete?.();
  };

  const dismissToDormant = () => {
    if (forcedPhase) return;
    clearTimers();
    stopMic();
    setPhase('dormant');
  };

  const activeKeybind: MacKeybindId = settings.keybind ?? 'opt-shift-space';
  const activeKeybindLabel =
    MAC_KEYBINDS.find((k) => k.id === activeKeybind)?.label ?? '⌥ ⇧ Space';

  const lastTriggerRef = useRef(externalTriggerCount);
  useEffect(() => {
    if (externalTriggerCount !== lastTriggerRef.current) {
      lastTriggerRef.current = externalTriggerCount;
      startWakeSequence();
    }
  });

  useEffect(() => {
    if (forcedPhase) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const match =
        (activeKeybind === 'opt-shift-space' &&
          e.altKey &&
          e.shiftKey &&
          !e.metaKey &&
          !e.ctrlKey &&
          e.code === 'Space') ||
        (activeKeybind === 'opt-shift-c' &&
          e.altKey &&
          e.shiftKey &&
          !e.metaKey &&
          !e.ctrlKey &&
          e.code === 'KeyC') ||
        (activeKeybind === 'ctrl-shift-space' &&
          e.ctrlKey &&
          e.shiftKey &&
          !e.metaKey &&
          !e.altKey &&
          e.code === 'Space');

      if (!match) return;
      e.preventDefault();
      if (phase === 'dormant') {
        startWakeSequence();
      } else {
        dismissToDormant();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeKeybind, forcedPhase, phase]);

  const posMode = contained ? 'absolute' : 'fixed';
  const isTopAnchored = settings.placement.startsWith('top');
  const isLeftAnchored = settings.placement.endsWith('left');
  const isRightAnchored = settings.placement.endsWith('right');
  const isCenterAnchored = settings.placement.endsWith('center');

  const positionClasses: Record<WakePlacement, string> = {
    'top-left': `${posMode} top-4 left-4 items-start`,
    'top-center': `${posMode} top-4 left-1/2 -translate-x-1/2 items-center`,
    'top-right': `${posMode} top-4 right-4 items-end`,
    'bottom-left': `${posMode} bottom-4 left-4 items-start`,
    'bottom-center': `${posMode} bottom-4 left-1/2 -translate-x-1/2 items-center`,
    'bottom-right': `${posMode} bottom-4 right-4 items-end`,
  };

  const isExpanded = activePhase !== 'dormant';
  const showTranscriptWhisper = activePhase === 'listening';

  return (
    <div
      className={`${positionClasses[settings.placement]} z-40 flex flex-col gap-2 max-w-[calc(100%-2rem)]`}
    >
      {/* Whisper-quiet 1-line transcript floating above (if bottom) or below (if top) */}
      {isTopAnchored === false && showTranscriptWhisper && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: 0.18 }}
          className={`px-3 py-1.5 rounded-xl bg-[#14161B]/88 text-white/90 backdrop-blur-lg border border-white/[0.1] shadow-md max-w-[300px] sm:max-w-[360px] pointer-events-none ${
            isLeftAnchored
              ? 'self-start'
              : isRightAnchored
              ? 'self-end'
              : 'self-center'
          }`}
        >
          <p className="text-[11px] sm:text-xs truncate">
            “{words.slice(0, Math.max(1, visibleWords)).join(' ')}”
          </p>
        </motion.div>
      )}

      {/* Single Continuous Mounted Capsule (zero unmount blink!) */}
      <motion.div
        layout
        transition={{
          layout: { type: 'spring', stiffness: 440, damping: 34 },
        }}
        className={`relative bg-[#14161B]/95 text-[#F4F5F7] backdrop-blur-2xl border shadow-[0_14px_38px_rgba(0,0,0,0.28)] overflow-hidden transition-colors duration-200 ${
          isExpanded
            ? 'border-[#E86A42]/35 rounded-2xl'
            : 'border-white/[0.12] hover:border-[#E86A42]/50 rounded-2xl'
        } ${
          activePhase === 'guiding'
            ? 'w-[290px] sm:w-[332px]'
            : isExpanded
            ? 'w-auto'
            : 'w-auto'
        }`}
      >
        {/* Top delicate terracotta rim sheen when active */}
        {isExpanded && (
          <div
            className="pointer-events-none absolute inset-x-6 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#E86A42]/75 to-transparent"
            aria-hidden="true"
          />
        )}

        <div className="relative">
          {!isExpanded && (
            <button
              type="button"
              onClick={startWakeSequence}
              aria-label="Activate Hey, Classmate"
              className="absolute inset-0 z-10 cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E86A42]"
            />
          )}

          <div
            className={`flex items-center justify-between gap-2.5 ${
              !isExpanded
                ? settings.idleStyle === 'minimal'
                  ? 'p-2 min-h-[42px] min-w-[42px] justify-center'
                  : 'pl-2.5 pr-3.5 py-1.5 min-h-[40px]'
                : 'px-3 py-1.5 min-h-[44px]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <WakeLogoRibbon
                key="core-ribbon"
                phase={activePhase}
                cameraLinked={cameraLinked}
                audioLevel={audioLevel}
                spectrumBins={spectrumBins}
                slowMo={slowMo}
                surfaceTone="obsidian"
                className={`shrink-0 transition-[width,height] duration-300 ease-out ${
                  !isExpanded
                    ? 'w-7 h-7'
                    : activePhase === 'listening'
                    ? 'w-[132px] h-8'
                    : activePhase === 'waking'
                    ? 'w-[42px] h-8'
                    : 'w-8 h-8'
                }`}
              />

              {!isExpanded && settings.idleStyle === 'bar' && (
                <>
                  <span className="text-xs font-medium text-[#F4F5F7] whitespace-nowrap">
                    Hey, Classmate
                  </span>
                  <span className="hidden sm:inline font-mono-tabular text-[11px] text-white/50 whitespace-nowrap">
                    {activeKeybindLabel}
                  </span>
                </>
              )}

              {isExpanded && activePhase === 'waking' && (
                <span className="text-xs font-medium text-white/90 whitespace-nowrap pr-1">
                  Classmate
                </span>
              )}

              {isExpanded && activePhase === 'guiding' && (
                <span className="text-xs font-medium text-white/95 whitespace-nowrap">
                  Guided Step
                </span>
              )}

              {isExpanded && micNotice && activePhase === 'listening' && (
                <span className="hidden sm:inline text-[10px] text-white/45 whitespace-nowrap">
                  {micNotice}
                </span>
              )}
            </div>

            {isExpanded && (
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={onToggleCamera}
                  title={
                    cameraLinked
                      ? 'Camera frame active'
                      : 'Frame page with camera'
                  }
                  aria-label="Toggle camera framing"
                  className={`p-1.5 min-h-[32px] min-w-[32px] rounded-xl transition-colors flex items-center justify-center ${
                    cameraLinked
                      ? 'bg-[#E86A42]/20 text-[#E86A42]'
                      : 'text-white/55 hover:text-white hover:bg-white/[0.08]'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>

                {activePhase === 'listening' && !forcedPhase && (
                  <button
                    type="button"
                    onClick={finishListeningEarly}
                    aria-label="Finish speaking"
                    className="p-1.5 min-h-[32px] min-w-[32px] rounded-xl bg-[#D85A34] hover:bg-[#E86A42] text-white transition-colors flex items-center justify-center"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}

                {!forcedPhase && (
                  <button
                    type="button"
                    onClick={dismissToDormant}
                    aria-label="Close listening overlay"
                    className="p-1.5 min-h-[32px] min-w-[32px] rounded-xl text-white/55 hover:text-white hover:bg-white/[0.08] transition-colors flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {activePhase === 'guiding' && (
            <div className="px-3.5 pb-3 pt-2 border-t border-white/[0.08] space-y-2">
              <p className="text-xs sm:text-[13px] text-white/90 leading-relaxed">
                {guidedReply}
              </p>
              {!forcedPhase && (
                <div className="flex items-center justify-between pt-0.5">
                  <button
                    type="button"
                    onClick={startWakeSequence}
                    className="text-xs font-medium text-[#E86A42] hover:underline py-0.5"
                  >
                    Ask follow-up
                  </button>
                  <button
                    type="button"
                    onClick={dismissToDormant}
                    className="text-xs text-white/50 hover:text-white py-0.5"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>

      {/* Whisper-quiet 1-line transcript floating below if top-anchored */}
      {isTopAnchored && showTranscriptWhisper && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          className={`px-3 py-1.5 rounded-xl bg-[#14161B]/88 text-white/90 backdrop-blur-lg border border-white/[0.1] shadow-md max-w-[300px] sm:max-w-[360px] pointer-events-none ${
            isLeftAnchored
              ? 'self-start'
              : isRightAnchored
              ? 'self-end'
              : isCenterAnchored
              ? 'self-center'
              : 'self-end'
          }`}
        >
          <p className="text-[11px] sm:text-xs truncate">
            “{words.slice(0, Math.max(1, visibleWords)).join(' ')}”
          </p>
        </motion.div>
      )}
    </div>
  );
};
