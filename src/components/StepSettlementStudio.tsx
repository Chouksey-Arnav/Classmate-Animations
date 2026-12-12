import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { soundscape } from '../animation/soundscape';
import {
  SETTLEMENT_DURATION_MS,
  SETTLEMENT_PROBLEMS,
  StepSettlementStage,
} from './StepSettlementStage';

interface StepSettlementStudioProps {
  darkMode: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

const SETTLEMENT_PHASES = [
  { id: 'input', label: '01. Input Lock', timeMs: 260 },
  { id: 'verify', label: '02. Optical Verify', timeMs: 740 },
  { id: 'seal', label: '03. 5-Stroke Seal', timeMs: 1260 },
  { id: 'settle', label: '04. Note Settle', timeMs: SETTLEMENT_DURATION_MS },
];

export const StepSettlementStudio: React.FC<StepSettlementStudioProps> = ({
  darkMode,
  soundEnabled,
  onToggleSound,
}) => {
  const [problemId, setProblemId] = useState<string>(SETTLEMENT_PROBLEMS[0].id);
  const [timeMs, setTimeMs] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [slowMo, setSlowMo] = useState<boolean>(false);

  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number | null>(null);
  const firedSnapRef = useRef<boolean>(false);
  const firedSettleRef = useRef<boolean>(false);

  const problem =
    SETTLEMENT_PROBLEMS.find((p) => p.id === problemId) ||
    SETTLEMENT_PROBLEMS[0];

  // Auto-play smoothly on entering the sandbox tab
  useEffect(() => {
    const timer = window.setTimeout(() => {
      firedSnapRef.current = false;
      firedSettleRef.current = false;
      setTimeMs(0);
      setIsPlaying(true);
    }, 280);

    return () => {
      window.clearTimeout(timer);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      lastTickRef.current = null;
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setTimeMs(SETTLEMENT_DURATION_MS);
      setIsPlaying(false);
      return;
    }

    const tick = (now: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }
      const speed = slowMo ? 0.45 : 1;
      const delta = (now - lastTickRef.current) * speed;
      lastTickRef.current = now;

      setTimeMs((prev) => {
        const next = Math.min(SETTLEMENT_DURATION_MS, prev + delta);
        if (next >= 40 && !firedSnapRef.current) {
          firedSnapRef.current = true;
          soundscape.playInputSnap();
        }
        if (next >= 920 && !firedSettleRef.current) {
          firedSettleRef.current = true;
          soundscape.playStepSettle();
        }
        if (next >= SETTLEMENT_DURATION_MS) {
          setIsPlaying(false);
          return SETTLEMENT_DURATION_MS;
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, slowMo]);

  const handleTrigger = () => {
    firedSnapRef.current = false;
    firedSettleRef.current = false;
    setTimeMs(0);
    setIsPlaying(true);
  };

  const handleSelectProblem = (id: string) => {
    setProblemId(id);
    firedSnapRef.current = false;
    firedSettleRef.current = false;
    setTimeMs(0);
    setIsPlaying(true);
  };

  const handleNextProblem = () => {
    const idx = SETTLEMENT_PROBLEMS.findIndex((p) => p.id === problem.id);
    const next = SETTLEMENT_PROBLEMS[(idx + 1) % SETTLEMENT_PROBLEMS.length];
    handleSelectProblem(next.id);
  };

  const activePhaseIndex =
    timeMs < 420
      ? 0
      : timeMs < 920
      ? 1
      : timeMs < 1420
      ? 2
      : 3;

  return (
    <main className="max-w-6xl mx-auto px-6 py-7 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C24822] dark:text-[#E86A42]">
            macOS Sandbox · “Solved Myself” Step Settlement
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
            Verify the student’s move, seal it with the mark, keep the flow calm.
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSlowMo((s) => !s)}
            className={`px-3 py-2 min-h-[40px] rounded-lg border text-xs font-mono-tabular font-medium transition-colors whitespace-nowrap shrink-0 ${
              slowMo
                ? 'border-[#D85A34] bg-[#D85A34]/10 text-[#C24822] dark:text-[#E86A42]'
                : 'border-black/10 dark:border-white/12 hover:bg-black/[0.03] dark:hover:bg-white/[0.05]'
            }`}
          >
            {slowMo ? '0.45x Slow-Mo' : '1.0x Realtime'}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-black/10 dark:border-white/12 text-xs font-medium hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span>{soundEnabled ? 'Sound On' : 'Sound Off'}</span>
          </button>

          <button
            type="button"
            onClick={handleTrigger}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#C24822] hover:bg-[#AE3F1C] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Trigger Settlement</span>
          </button>
        </div>
      </div>

      {/* Simulated macOS Desktop Sandbox Frame */}
      <div className="rounded-2xl border border-black/[0.1] dark:border-white/[0.12] bg-[#ECECE7] dark:bg-[#08090C] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.08)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
        {/* macOS Menu Bar */}
        <div className="h-7 px-4 bg-white/75 dark:bg-[#111319]/85 backdrop-blur-md border-b border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-[11px] text-[#4A5058] dark:text-[#9CA3AF]">
          <div className="flex items-center gap-4">
            <span className="font-semibold text-[#1E2226] dark:text-white">
              Classmate
            </span>
            <span className="hidden sm:inline">Progress</span>
            <span className="hidden sm:inline">Guardrails</span>
            <span className="hidden sm:inline">Window</span>
          </div>
          <span className="font-mono-tabular">
            {timeMs >= 920 ? 'Solved by You' : 'Checking Input'}
          </span>
        </div>

        {/* Centered macOS App Window */}
        <div className="p-4 sm:p-7">
          <div className="rounded-2xl border border-black/[0.12] dark:border-white/[0.14] bg-white dark:bg-[#141720] shadow-[0_20px_50px_rgba(0,0,0,0.14)] dark:shadow-[0_22px_56px_rgba(0,0,0,0.65)] overflow-hidden">
            {/* Native macOS Titlebar */}
            <div className="h-12 px-4 border-b border-black/[0.07] dark:border-white/[0.08] bg-[#F8F8F6] dark:bg-[#171B25] flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 shrink-0" aria-hidden="true">
                <span className="w-3 h-3 rounded-full bg-[#FF5F57] border border-black/10" />
                <span className="w-3 h-3 rounded-full bg-[#FEBC2E] border border-black/10" />
                <span className="w-3 h-3 rounded-full bg-[#28C840] border border-black/10" />
              </div>

              <span className="text-xs font-medium text-[#4A5058] dark:text-[#B3B9C4] truncate">
                {problem.subject} · {problem.title}
              </span>

              <button
                type="button"
                onClick={handleTrigger}
                className="px-3 py-1.5 rounded-md bg-[#C24822] hover:bg-[#AE3F1C] text-white text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Replay Settle
              </button>
            </div>

            {/* macOS Window Body: Frosted Sidebar + Settlement Stage */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-black/[0.07] dark:border-white/[0.08] bg-[#F7F7F5] dark:bg-[#11141C] p-3.5 space-y-3">
                <p className="px-2 text-[11px] font-medium text-[#7A8088] dark:text-[#8E95A2]">
                  Earned Solutions
                </p>
                <div className="space-y-1">
                  {SETTLEMENT_PROBLEMS.map((item) => {
                    const active = item.id === problem.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectProblem(item.id)}
                        className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors ${
                          active
                            ? 'bg-black/[0.06] dark:bg-white/[0.08] text-[#1E2226] dark:text-white'
                            : 'text-[#5B626B] dark:text-[#9CA3AF] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                        }`}
                      >
                        <span className="block text-[11px] font-medium text-[#C24822] dark:text-[#E86A42]">
                          {item.subject}
                        </span>
                        <span className="block text-xs font-medium truncate">
                          {item.title}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.07] px-2">
                  <p className="text-[11px] text-[#7A8088] dark:text-[#8E95A2]">
                    Problem Goal
                  </p>
                  <p className="mt-1 text-xs text-[#1E2226] dark:text-[#E5E7EB] leading-relaxed">
                    {problem.promptQuestion}
                  </p>
                </div>
              </aside>

              <div className="lg:col-span-9 p-4 sm:p-6">
                <StepSettlementStage
                  problem={problem}
                  timeMs={timeMs}
                  darkMode={darkMode}
                  onNextProblem={handleNextProblem}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sandbox Approval Scrubber & Phase Inspector */}
      <div className="rounded-xl border border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#12151C] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (isPlaying) {
                  setIsPlaying(false);
                } else if (timeMs >= SETTLEMENT_DURATION_MS - 20) {
                  handleTrigger();
                } else {
                  setIsPlaying(true);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg bg-[#1E2226] dark:bg-white text-white dark:text-[#0B0C0F] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    {timeMs >= SETTLEMENT_DURATION_MS - 20 ? 'Replay' : 'Play'}
                  </span>
                </>
              )}
            </button>

            <span className="font-mono-tabular text-xs text-[#5B626B] dark:text-[#9CA3AF]">
              {(timeMs / 1000).toFixed(2)}s /{' '}
              {(SETTLEMENT_DURATION_MS / 1000).toFixed(2)}s
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.06]">
            {SETTLEMENT_PHASES.map((ph, idx) => {
              const active = activePhaseIndex === idx;
              return (
                <button
                  key={ph.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setTimeMs(ph.timeMs);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-[#1E2430] text-[#1E2226] dark:text-white shadow-sm'
                      : 'text-[#5B626B] dark:text-[#9CA3AF]'
                  }`}
                >
                  {ph.label}
                </button>
              );
            })}
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={SETTLEMENT_DURATION_MS}
          step={15}
          value={timeMs}
          onChange={(e) => {
            setIsPlaying(false);
            setTimeMs(Number(e.target.value));
          }}
          aria-label="Step settlement timeline scrubber"
          className="w-full accent-[#D85A34] cursor-pointer"
        />
      </div>
    </main>
  );
};
