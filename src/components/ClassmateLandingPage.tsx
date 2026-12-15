import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  Mic,
  Moon,
  Play,
  RotateCcw,
  Shield,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { STROKE_ANATOMY } from '../animation/logoGeometry';
import { soundscape } from '../animation/soundscape';
import {
  CAMERA_LOCK_DURATION_MS,
  CameraOpticalLockStage,
  OPTICAL_WORKSHEETS,
} from './CameraOpticalLockStage';
import {
  GUARDRAIL_DURATION_MS,
  GUARDRAIL_PROBLEMS,
  GuardrailChoice,
  GuardrailPauseStage,
} from './GuardrailPauseStage';
import {
  SETTLEMENT_DURATION_MS,
  SETTLEMENT_PROBLEMS,
  ClassmateMarkSeal,
  StepSettlementStage,
} from './StepSettlementStage';
import { WakeLogoRibbon, WakePhase } from './WakeLogoRibbon';

export type LandingTargetView =
  | 'workspace'
  | 'camera'
  | 'guardrail'
  | 'settlement'
  | 'presence'
  | 'motion'
  | 'anatomy'
  | 'voice'
  | 'auto';

interface ClassmateLandingPageProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onReplayBoot: () => void;
  onOpenSandbox: (target: LandingTargetView) => void;
  waitlistSectionRef: React.RefObject<HTMLElement | null>;
}

type HeroDemoMode = 'wake' | 'camera' | 'guardrail' | 'settlement';
type WakeCorner = 'top-left' | 'top-right' | 'bottom-center' | 'bottom-right';

const HERO_MODES: { id: HeroDemoMode; label: string; caption: string }[] = [
  {
    id: 'wake',
    label: '01. Wake Dissolve',
    caption: 'Say “Hey, Classmate” — logo dissolves in 440ms to an edge ribbon.',
  },
  {
    id: 'camera',
    label: '02. Camera Pinpoint',
    caption: 'Brackets lock onto your page and underline the exact slipped term.',
  },
  {
    id: 'guardrail',
    label: '03. Guardrail Pause',
    caption: 'Visual diagrams walk you up to the threshold and hold the answer.',
  },
  {
    id: 'settlement',
    label: '04. Earned Seal',
    caption: 'Solve the final step yourself and settle it with the 5-stroke mark.',
  },
];

const WAKE_CORNERS: { id: WakeCorner; label: string }[] = [
  { id: 'top-left', label: 'Top Left' },
  { id: 'top-right', label: 'Top Right' },
  { id: 'bottom-center', label: 'Bottom Center' },
  { id: 'bottom-right', label: 'Bottom Right' },
];

export const ClassmateLandingPage: React.FC<ClassmateLandingPageProps> = ({
  darkMode,
  onToggleDarkMode,
  soundEnabled,
  onToggleSound,
  onReplayBoot,
  onOpenSandbox,
  waitlistSectionRef,
}) => {
  // Hero Interactive macOS Window State
  const [heroMode, setHeroMode] = useState<HeroDemoMode>('camera');
  const [heroTimeMs, setHeroTimeMs] = useState<number>(CAMERA_LOCK_DURATION_MS);
  const [heroPlaying, setHeroPlaying] = useState<boolean>(false);
  const [heroGuardrailChoice, setHeroGuardrailChoice] =
    useState<GuardrailChoice | null>(null);
  const [heroUnlocked, setHeroUnlocked] = useState<boolean>(false);
  const [heroUnlockMs, setHeroUnlockMs] = useState<number>(0);
  const [heroDeflectMs, setHeroDeflectMs] = useState<number>(0);

  // Interactive Bento 01: Wake Presence Preview
  const [wakeCorner, setWakeCorner] = useState<WakeCorner>('bottom-center');
  const [wakePhase, setWakePhase] = useState<WakePhase>('listening');

  // Interactive Bento 02: Camera Pinpoint Preview
  const [bentoCamTimeMs, setBentoCamTimeMs] = useState<number>(
    CAMERA_LOCK_DURATION_MS
  );
  const [bentoCamPlaying, setBentoCamPlaying] = useState<boolean>(false);

  // Interactive Bento 04: Guardrail vs Settlement Preview
  const [bentoFlowTab, setBentoFlowTab] = useState<'guardrail' | 'settlement'>(
    'guardrail'
  );
  const [bentoFlowTimeMs, setBentoFlowTimeMs] = useState<number>(
    GUARDRAIL_DURATION_MS
  );
  const [bentoFlowPlaying, setBentoFlowPlaying] = useState<boolean>(false);
  const [bentoChoice, setBentoChoice] = useState<GuardrailChoice | null>(null);
  const [bentoUnlocked, setBentoUnlocked] = useState<boolean>(false);
  const [bentoUnlockMs, setBentoUnlockMs] = useState<number>(0);
  const [bentoDeflectMs, setBentoDeflectMs] = useState<number>(0);

  // Bento 03: Original logo image fallback
  const [markImgFailed, setMarkImgFailed] = useState(false);

  // Waitlist Lead Capture State
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Undergraduate');
  const [subject, setSubject] = useState('Math & Calculus');
  const [school, setSchool] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const heroRafRef = useRef<number | null>(null);
  const heroLastRef = useRef<number | null>(null);
  const bentoCamRafRef = useRef<number | null>(null);
  const bentoFlowRafRef = useRef<number | null>(null);

  // Trigger a clean initial Hero Camera Scan shortly after mount
  useEffect(() => {
    const t = window.setTimeout(() => {
      runHeroMode('camera', false);
    }, 450);
    return () => {
      window.clearTimeout(t);
      if (heroRafRef.current !== null) cancelAnimationFrame(heroRafRef.current);
      if (bentoCamRafRef.current !== null)
        cancelAnimationFrame(bentoCamRafRef.current);
      if (bentoFlowRafRef.current !== null)
        cancelAnimationFrame(bentoFlowRafRef.current);
    };
  }, []);

  // Hero animation loop
  useEffect(() => {
    if (!heroPlaying) {
      heroLastRef.current = null;
      return;
    }

    const duration =
      heroMode === 'camera'
        ? CAMERA_LOCK_DURATION_MS
        : heroMode === 'guardrail'
        ? GUARDRAIL_DURATION_MS
        : heroMode === 'settlement'
        ? SETTLEMENT_DURATION_MS
        : 1800;

    const tick = (now: number) => {
      if (heroLastRef.current === null) heroLastRef.current = now;
      const delta = now - heroLastRef.current;
      heroLastRef.current = now;

      setHeroTimeMs((prev) => {
        const next = Math.min(duration, prev + delta);
        if (next >= duration) {
          setHeroPlaying(false);
          return duration;
        }
        return next;
      });
      heroRafRef.current = requestAnimationFrame(tick);
    };

    heroRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (heroRafRef.current !== null) cancelAnimationFrame(heroRafRef.current);
    };
  }, [heroPlaying, heroMode]);

  // Bento Camera loop
  useEffect(() => {
    if (!bentoCamPlaying) return;
    let last = performance.now();
    const tick = (now: number) => {
      const delta = now - last;
      last = now;
      setBentoCamTimeMs((prev) => {
        const next = Math.min(CAMERA_LOCK_DURATION_MS, prev + delta);
        if (next >= CAMERA_LOCK_DURATION_MS) {
          setBentoCamPlaying(false);
          return CAMERA_LOCK_DURATION_MS;
        }
        return next;
      });
      bentoCamRafRef.current = requestAnimationFrame(tick);
    };
    bentoCamRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (bentoCamRafRef.current !== null)
        cancelAnimationFrame(bentoCamRafRef.current);
    };
  }, [bentoCamPlaying]);

  // Bento Guardrail/Settlement loop
  useEffect(() => {
    if (!bentoFlowPlaying) return;
    const maxMs =
      bentoFlowTab === 'guardrail'
        ? GUARDRAIL_DURATION_MS
        : SETTLEMENT_DURATION_MS;
    let last = performance.now();
    const tick = (now: number) => {
      const delta = now - last;
      last = now;
      setBentoFlowTimeMs((prev) => {
        const next = Math.min(maxMs, prev + delta);
        if (next >= maxMs) {
          setBentoFlowPlaying(false);
          return maxMs;
        }
        return next;
      });
      bentoFlowRafRef.current = requestAnimationFrame(tick);
    };
    bentoFlowRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (bentoFlowRafRef.current !== null)
        cancelAnimationFrame(bentoFlowRafRef.current);
    };
  }, [bentoFlowPlaying, bentoFlowTab]);

  const runHeroMode = (mode: HeroDemoMode, withSound = true) => {
    setHeroMode(mode);
    setHeroGuardrailChoice(null);
    setHeroUnlocked(false);
    setHeroUnlockMs(0);
    setHeroDeflectMs(0);
    setHeroTimeMs(0);
    setHeroPlaying(true);

    if (withSound) {
      if (mode === 'wake') soundscape.playMicroWake();
      if (mode === 'camera') soundscape.playCameraLock();
      if (mode === 'guardrail') soundscape.playGuardrailPause();
      if (mode === 'settlement') soundscape.playStepSettle();
    }
  };

  const triggerWakeDemo = (nextCorner?: WakeCorner) => {
    if (nextCorner) setWakeCorner(nextCorner);
    soundscape.playMicroWake();
    setWakePhase('dormant');
    window.setTimeout(() => {
      setWakePhase('waking');
    }, 50);
    window.setTimeout(() => {
      setWakePhase('listening');
    }, 520);
  };

  const triggerBentoCamScan = () => {
    soundscape.playCameraLock();
    setBentoCamTimeMs(0);
    setBentoCamPlaying(true);
  };

  const triggerBentoFlow = (nextTab?: 'guardrail' | 'settlement') => {
    const target = nextTab || bentoFlowTab;
    if (nextTab) setBentoFlowTab(nextTab);
    setBentoChoice(null);
    setBentoUnlocked(false);
    setBentoUnlockMs(0);
    setBentoDeflectMs(0);
    setBentoFlowTimeMs(0);
    setBentoFlowPlaying(true);
    if (target === 'guardrail') soundscape.playGuardrailPause();
    else soundscape.playStepSettle();
  };

  const handleWaitlistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    if (!valid) {
      setFormError('Please enter a valid student or school email address.');
      return;
    }
    setFormError(null);
    setSubmittedEmail(trimmed);
    soundscape.playStepSettle();
  };

  const scrollToWaitlist = () => {
    waitlistSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="bg-[#F9FAFB] dark:bg-[#090B10] text-[#0F172A] dark:text-[#F8FAFC]">
      {/* 1. HERO SECTION: Authoritative Value Proposition + Single-Elevation macOS Showcase */}
      <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Crisp Editorial Proposition */}
          <div className="lg:col-span-5 space-y-6">
            <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
              <span className="font-medium text-[#2563EB] dark:text-[#60A5FA]">
                Classmate for macOS
              </span>
              <span aria-hidden="true">·</span>
              <span>Structured reasoning, voice &amp; optical lock</span>
            </div>

            <h1
              className="font-display font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] text-balance leading-[1.06]"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
            >
              The study intelligence that helps you think, not skip.
            </h1>

            <p className="text-base sm:text-[17px] text-[#475569] dark:text-[#94A3B8] leading-relaxed max-w-xl">
              Generic AI outputs the final answer and moves on. Invoke
              “Hey, Classmate,” capture any page or dictating brief, and step
              through visual reasoning that pauses right before the final line
              so mastery remains yours.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={scrollToWaitlist}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                <span>Join Waitlist</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onOpenSandbox('workspace')}
                className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-lg border border-[#E5E7EB] dark:border-white/[0.12] bg-white dark:bg-[#11141C] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#2563EB]/50 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open Live Workspace</span>
              </button>

              <button
                type="button"
                onClick={onReplayBoot}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" />
                <span>Replay 2.8s Boot</span>
              </button>
            </div>
          </div>

          {/* Right Column: Single-Elevation Interactive macOS Window Focal Anchor */}
          <div className="lg:col-span-7 space-y-3">
            <div className="relative rounded-2xl border border-[#E5E7EB] dark:border-white/[0.1] bg-white dark:bg-[#11141C] overflow-hidden shadow-[0_14px_40px_-16px_rgba(15,23,42,0.1)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)]">
              <div
                aria-hidden="true"
                className="h-[2px] w-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#64748B]"
              />
              {/* macOS Window Titlebar */}
              <div className="h-11 px-4 border-b border-[#E5E7EB] dark:border-white/[0.08] bg-[#F9FAFB] dark:bg-[#161A24] flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F57] border border-black/10" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FEBC2E] border border-black/10" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#28C840] border border-black/10" />
                </div>

                <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] truncate">
                  Classmate ·{' '}
                  {HERO_MODES.find((m) => m.id === heroMode)?.label}
                </span>

                <button
                  type="button"
                  onClick={() => runHeroMode(heroMode, true)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Replay</span>
                </button>
              </div>

              {/* Live Interactive Stage inside the macOS Window */}
              <div className="p-4 sm:p-5 bg-white dark:bg-[#11141C]">
                {heroMode === 'wake' && (
                  <div className="relative rounded-xl border border-[#E5E7EB] dark:border-white/[0.08] bg-[#F9FAFB] dark:bg-[#0B0E15] p-6 min-h-[270px] flex flex-col justify-between overflow-hidden">
                    <div className="space-y-2 max-w-md">
                      <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                        Calculus II · Integration by Parts
                      </p>
                      <p className="font-mono-tabular text-sm sm:text-base font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                        ∫ x · e^(2x) dx — “Hey, Classmate, how do I pick u?”
                      </p>
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                        Your workspace stays unobstructed while Classmate dissolves
                        into an edge-anchored acoustic bar at your chosen corner.
                      </p>
                    </div>

                    <div className="flex justify-center pt-6">
                      <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#0D1017] text-white border border-white/[0.12] shadow-[0_14px_34px_rgba(15,23,42,0.28)]">
                        <WakeLogoRibbon
                          phase={
                            heroTimeMs < 35
                              ? 'dormant'
                              : heroTimeMs < 500
                              ? 'waking'
                              : 'listening'
                          }
                          audioLevel={0.62}
                          spectrumBins={[
                            0.22, 0.34, 0.48, 0.65, 0.78, 0.84, 0.72, 0.62,
                            0.76, 0.9, 0.82, 0.68, 0.56, 0.64, 0.74, 0.62,
                            0.52, 0.68, 0.74, 0.58, 0.44, 0.38, 0.32, 0.26,
                            0.2,
                          ]}
                        />
                        <span className="text-xs text-white/85 whitespace-nowrap">
                          Listening · “pick u = x first”
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {heroMode === 'camera' && (
                  <CameraOpticalLockStage
                    worksheet={OPTICAL_WORKSHEETS[0]}
                    timeMs={heroTimeMs}
                    darkMode={darkMode}
                    onClickStage={() => runHeroMode('camera', true)}
                  />
                )}

                {heroMode === 'guardrail' && (
                  <GuardrailPauseStage
                    problem={GUARDRAIL_PROBLEMS[0]}
                    timeMs={heroTimeMs}
                    darkMode={darkMode}
                    unlocked={heroUnlocked}
                    unlockAnimMs={heroUnlockMs}
                    deflectPulseMs={heroDeflectMs}
                    selectedChoice={heroGuardrailChoice}
                    onSelectChoice={(choice) => {
                      setHeroGuardrailChoice(choice);
                      setHeroDeflectMs(0);
                      if (choice.isCorrect) {
                        setHeroUnlocked(true);
                        setHeroUnlockMs(920);
                        soundscape.playStepSettle();
                      } else {
                        soundscape.playGuardrailDeflect();
                      }
                    }}
                    onAttemptSpoil={() => {
                      setHeroDeflectMs(430);
                      soundscape.playGuardrailDeflect();
                    }}
                  />
                )}

                {heroMode === 'settlement' && (
                  <StepSettlementStage
                    problem={SETTLEMENT_PROBLEMS[0]}
                    timeMs={heroTimeMs}
                    darkMode={darkMode}
                    onNextProblem={() => runHeroMode('camera', true)}
                  />
                )}
              </div>
            </div>

            {/* Clean 4-Mode Interactive Switcher below the macOS Window */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] bg-[#F3F4F6] dark:bg-white/[0.05]">
                {HERO_MODES.map((m) => {
                  const active = heroMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => runHeroMode(m.id, true)}
                      className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white dark:bg-[#1A1F2C] text-[#0F172A] dark:text-white shadow-sm'
                          : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {HERO_MODES.find((m) => m.id === heroMode)?.caption}
              </span>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Product Architecture Strip */}
        <div className="mt-14 pt-8 border-t border-[#E5E7EB] dark:border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="font-mono-tabular text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
              01 · Voice &amp; Wake
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              165 WPM Voice &amp; 440ms Dissolve
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              Invoke “Hey, Classmate” or dictate cleanly across 25+ languages
              with Parakeet V2 &amp; V3 in a discreet corner capsule.
            </p>
          </div>
          <div>
            <p className="font-mono-tabular text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
              02 · Optical Vision
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              In-Line Pinpoint Lock
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              Inspects handwritten pages and problem sheets, locking brackets
              onto the exact line and slipped symbol.
            </p>
          </div>
          <div>
            <p className="font-mono-tabular text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
              03 · Visual Intuition
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Guardrail Pause
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              Demonstrates underlying mechanics visually and holds the final
              boundary—even when prompted to skip ahead.
            </p>
          </div>
          <div>
            <p className="font-mono-tabular text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
              04 · Ownership
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Solved Myself Seal
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              Verifies your final move with an optical trace and seals the
              completed derivation with the five-stroke mark.
            </p>
          </div>
        </div>
      </section>

      {/* 2. WHY GENERIC AI FALLS SHORT */}
      <section className="border-y border-[#E5E7EB] dark:border-white/[0.08] bg-white dark:bg-[#0D1017]">
        <div className="max-w-7xl mx-auto px-6 py-16 space-y-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
              Purpose-Built Architecture
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] text-balance">
              General AI optimizes for finishing fast. Classmate optimizes for
              deep comprehension.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-white/[0.09] bg-[#F9FAFB] dark:bg-[#11141C] p-6 space-y-4">
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                General-Purpose Chatbots
              </p>
              <ul className="space-y-3 text-sm text-[#475569] dark:text-[#94A3B8]">
                <li className="flex items-start gap-2.5">
                  <span aria-hidden="true" className="text-[#64748B]">
                    —
                  </span>
                  <span>
                    Interrupt workflow by pasting screenshots into separate
                    browser tabs away from primary work.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span aria-hidden="true" className="text-[#64748B]">
                    —
                  </span>
                  <span>
                    Output the entire final solution on the first reply,
                    undermining long-term recall.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span aria-hidden="true" className="text-[#64748B]">
                    —
                  </span>
                  <span>
                    Present equations and structure as dense walls of static
                    plain text.
                  </span>
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-[#2563EB]/35 dark:border-[#3B82F6]/40 bg-[#F9FAFB] dark:bg-[#11141C] p-6 space-y-4">
              <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                Classmate Intelligence
              </p>
              <ul className="space-y-3 text-sm text-[#0F172A] dark:text-[#E2E8F0]">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 mt-0.5 text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
                  <span>
                    Operates discreetly at your screen margin on “Hey, Classmate”
                    and connects directly to your optical desk camera.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 mt-0.5 text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
                  <span>
                    Pinpoints the exact slipped term in-line and enforces a
                    measured Guardrail Pause before the conclusion.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 mt-0.5 text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
                  <span>
                    Pairs Parakeet V2 &amp; V3 low-latency voice dictation with
                    live geometric intuition diagrams.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 3. ASYMMETRIC CAPABILITY BENTO (Live Interactive Demos for Every Pillar) */}
      <section className="max-w-7xl mx-auto px-6 py-16 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
              Interactive Product Architecture
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] text-balance">
              Every motion cue engineered around sustained focus.
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onOpenSandbox('auto')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] dark:text-[#94A3B8] hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap"
            >
              <span>Auto Mode Film</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onOpenSandbox('voice')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] dark:text-[#94A3B8] hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap"
            >
              <span>Classmate Voice</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onOpenSandbox('workspace')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap"
            >
              <span>Launch Full Study Desk</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Row 1: 7 + 5 Asymmetric Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* 01. Ambient Wake Presence & 6-Position Docking */}
          <div className="lg:col-span-7 rounded-2xl border border-[#E5E7EB] dark:border-white/[0.09] bg-white dark:bg-[#11141C] p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-mono-tabular text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                  01. Ambient Wake &amp; Voice Presence
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Responds on cue, stays clear of your workspace.
                </h3>
                <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
                  Anchor the floating capsule to any edge or corner so it never
                  occludes notes, code, or primary documents.
                </p>
              </div>
              <button
                type="button"
                onClick={() => triggerWakeDemo()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>Say “Hey, Classmate”</span>
              </button>
            </div>

            {/* Interactive Mini Desktop Screen Demonstrating Position + Dissolve */}
            <div className="relative rounded-xl border border-[#E5E7EB] dark:border-white/[0.09] bg-[#F9FAFB] dark:bg-[#090B10] p-5 min-h-[190px] flex items-center justify-center">
              <div className="text-center max-w-sm space-y-1 opacity-75">
                <p className="font-mono-tabular text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Active Workspace Canvas
                </p>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  Dock Classmate to {WAKE_CORNERS.find((c) => c.id === wakeCorner)?.label}
                </p>
              </div>

              <div
                className={`absolute px-3.5 py-2 rounded-full bg-[#0D1017] text-white border border-white/[0.12] shadow-lg flex items-center gap-2.5 transition-all duration-300 ${
                  wakeCorner === 'top-left'
                    ? 'top-3 left-3'
                    : wakeCorner === 'top-right'
                    ? 'top-3 right-3'
                    : wakeCorner === 'bottom-right'
                    ? 'bottom-3 right-3'
                    : 'bottom-3 left-1/2 -translate-x-1/2'
                }`}
              >
                <WakeLogoRibbon
                  phase={wakePhase}
                  audioLevel={0.58}
                  spectrumBins={[
                    0.24, 0.36, 0.52, 0.7, 0.82, 0.85, 0.74, 0.6, 0.76, 0.88,
                    0.78, 0.62, 0.54, 0.66, 0.72, 0.6, 0.5, 0.64, 0.66, 0.52,
                    0.4, 0.34, 0.28, 0.25, 0.2,
                  ]}
                />
                <span className="text-[11px] text-white/85 whitespace-nowrap">
                  {wakePhase === 'waking' || wakePhase === 'dormant'
                    ? 'Waking…'
                    : 'Listening'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] bg-[#F3F4F6] dark:bg-white/[0.05]">
                {WAKE_CORNERS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => triggerWakeDemo(c.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      wakeCorner === c.id
                        ? 'bg-white dark:bg-[#1A1F2C] text-[#0F172A] dark:text-white shadow-sm'
                        : 'text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenSandbox('voice')}
                  className="text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#2563EB] dark:hover:text-[#60A5FA] whitespace-nowrap"
                >
                  Voice Film →
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSandbox('presence')}
                  className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap"
                >
                  Open Wake Studio →
                </button>
              </div>
            </div>
          </div>

          {/* 02. Camera Optical Lock & In-Line Pinpoint */}
          <div className="lg:col-span-5 rounded-2xl border border-[#E5E7EB] dark:border-white/[0.09] bg-white dark:bg-[#11141C] p-6 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono-tabular text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                  02. Camera Optical Lock
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Pinpoints the exact slipped term.
                </h3>
              </div>
              <button
                type="button"
                onClick={triggerBentoCamScan}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border border-[#E5E7EB] dark:border-white/[0.12] bg-white dark:bg-[#11141C] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0"
              >
                <Camera className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" />
                <span>Scan</span>
              </button>
            </div>

            <CameraOpticalLockStage
              worksheet={OPTICAL_WORKSHEETS[1]}
              timeMs={bentoCamTimeMs}
              darkMode={darkMode}
              onClickStage={triggerBentoCamScan}
            />

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Click frame to re-scan Physics ramp line
              </span>
              <button
                type="button"
                onClick={() => onOpenSandbox('camera')}
                className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap"
              >
                Camera Sandbox →
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: 5 + 7 Asymmetric Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* 03. Five-Stroke Architecture */}
          <div className="lg:col-span-5 rounded-2xl border border-[#E5E7EB] dark:border-white/[0.09] bg-white dark:bg-[#11141C] p-6 flex flex-col justify-between gap-5">
            <div>
              <p className="font-mono-tabular text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                03. Purposeful Identity
              </p>
              <h3 className="mt-1 font-display text-xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Every stroke encodes a core promise.
              </h3>
            </div>

            <div className="flex items-center gap-4 rounded-xl border border-[#E5E7EB] dark:border-white/[0.08] bg-[#F9FAFB] dark:bg-[#090B10] p-4">
              <div className="w-16 h-16 rounded-lg border border-[#E5E7EB] bg-white overflow-hidden shrink-0 flex items-center justify-center">
                {!markImgFailed ? (
                  <img
                    src="/assets/aistudio/Classmate_Logo_0c41cdd2.jpeg"
                    alt="Classmate five-stroke brand mark"
                    referrerPolicy="no-referrer"
                    onError={() => setMarkImgFailed(true)}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <ClassmateMarkSeal progress={1} darkMode={false} size={42} />
                )}
              </div>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                From the Wake Arc &amp; Focus Core to the protective guardrail
                bracket and page cradle, the mark transforms cleanly across
                every interface state.
              </p>
            </div>

            <div className="space-y-2.5">
              {STROKE_ANATOMY.map((s, idx) => (
                <div
                  key={s.id}
                  className="flex items-baseline justify-between gap-3 py-1.5 border-b border-[#E5E7EB]/70 dark:border-white/[0.06] last:border-b-0"
                >
                  <span className="font-mono-tabular text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                    0{idx + 1}. {s.name}
                  </span>
                  <span className="text-xs text-[#64748B] dark:text-[#94A3B8] text-right">
                    {s.role}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => onOpenSandbox('motion')}
                className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white transition-colors"
              >
                Export Launch Video (.webm)
              </button>
              <button
                type="button"
                onClick={() => onOpenSandbox('anatomy')}
                className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap"
              >
                Logo Anatomy →
              </button>
            </div>
          </div>

          {/* 04. Guardrail Pause -> Solved Myself Settlement */}
          <div className="lg:col-span-7 rounded-2xl border border-[#E5E7EB] dark:border-white/[0.09] bg-white dark:bg-[#11141C] p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono-tabular text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                  04. Guardrails &amp; Earned Settlement
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Visual walkthroughs that hold the final boundary.
                </h3>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] bg-[#F3F4F6] dark:bg-white/[0.05]">
                <button
                  type="button"
                  onClick={() => triggerBentoFlow('guardrail')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    bentoFlowTab === 'guardrail'
                      ? 'bg-white dark:bg-[#1A1F2C] text-[#0F172A] dark:text-white shadow-sm'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  Guardrail Pause
                </button>
                <button
                  type="button"
                  onClick={() => triggerBentoFlow('settlement')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    bentoFlowTab === 'settlement'
                      ? 'bg-white dark:bg-[#1A1F2C] text-[#0F172A] dark:text-white shadow-sm'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  Solved Myself
                </button>
              </div>
            </div>

            {bentoFlowTab === 'guardrail' ? (
              <GuardrailPauseStage
                problem={GUARDRAIL_PROBLEMS[2]}
                timeMs={bentoFlowTimeMs}
                darkMode={darkMode}
                unlocked={bentoUnlocked}
                unlockAnimMs={bentoUnlockMs}
                deflectPulseMs={bentoDeflectMs}
                selectedChoice={bentoChoice}
                onSelectChoice={(choice) => {
                  setBentoChoice(choice);
                  setBentoDeflectMs(0);
                  if (choice.isCorrect) {
                    setBentoUnlocked(true);
                    setBentoUnlockMs(920);
                    soundscape.playStepSettle();
                  } else {
                    soundscape.playGuardrailDeflect();
                  }
                }}
                onAttemptSpoil={() => {
                  setBentoDeflectMs(430);
                  soundscape.playGuardrailDeflect();
                }}
              />
            ) : (
              <StepSettlementStage
                problem={SETTLEMENT_PROBLEMS[2]}
                timeMs={bentoFlowTimeMs}
                darkMode={darkMode}
                onNextProblem={() => triggerBentoFlow('guardrail')}
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => triggerBentoFlow()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay Sequence</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenSandbox(
                    bentoFlowTab === 'guardrail' ? 'guardrail' : 'settlement'
                  )
                }
                className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap"
              >
                Open macOS Sandbox →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. REAL STUDENT WORKFLOWS */}
      <section className="border-t border-[#E5E7EB] dark:border-white/[0.08] bg-white dark:bg-[#0D1017]">
        <div className="max-w-7xl mx-auto px-6 py-16 space-y-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
              Built Across Disciplines
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] text-balance">
              Precision guidance for quantitative, visual, and analytical coursework.
            </h2>
          </div>

          <div className="divide-y divide-[#E5E7EB] dark:divide-white/[0.08] border-y border-[#E5E7EB] dark:border-white/[0.08]">
            <div className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline">
              <span className="md:col-span-3 font-mono-tabular text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                01. STEM Problem Sets
              </span>
              <p className="md:col-span-4 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Calculus, Linear Algebra &amp; Chemistry
              </p>
              <p className="md:col-span-5 text-sm text-[#475569] dark:text-[#94A3B8]">
                Illuminates inner-outer structure visually, flags dropped
                factors on intermediate lines, and holds the final evaluation
                until you complete it.
              </p>
            </div>

            <div className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline">
              <span className="md:col-span-3 font-mono-tabular text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                02. Diagrams &amp; Sketches
              </span>
              <p className="md:col-span-4 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Physics Mechanics &amp; Geometry
              </p>
              <p className="md:col-span-5 text-sm text-[#475569] dark:text-[#94A3B8]">
                Captures handwritten force diagrams and triangles over your desk
                camera, animating limiting cases so physical laws hold intuitively.
              </p>
            </div>

            <div className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline">
              <span className="md:col-span-3 font-mono-tabular text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                03. Academic Integrity
              </span>
              <p className="md:col-span-4 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Authorship &amp; Institutional Trust
              </p>
              <p className="md:col-span-5 text-sm text-[#475569] dark:text-[#94A3B8]">
                Never bypasses genuine reasoning or generates copy-paste
                submissions—every session records steps solved by the user.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. VALIDATED EARLY ACCESS WAITLIST */}
      <section
        ref={waitlistSectionRef}
        id="waitlist"
        className="border-t border-[#E5E7EB] dark:border-white/[0.08]"
      >
        <div className="max-w-4xl mx-auto px-6 py-16">
          <div className="rounded-2xl border border-[#E5E7EB] dark:border-white/[0.1] bg-white dark:bg-[#11141C] p-6 sm:p-10 shadow-[0_14px_40px_-16px_rgba(15,23,42,0.06)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.5)]">
            {submittedEmail ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <ClassmateMarkSeal
                      progress={1}
                      darkMode={darkMode}
                      size={32}
                    />
                    <span className="font-mono-tabular text-xs font-medium text-[#059669] dark:text-[#34D399]">
                      Waitlist Confirmed
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                    You’re on the Classmate macOS early access list.
                  </h2>
                  <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                    Reserved access for{' '}
                    <span className="font-medium text-[#0F172A] dark:text-white">
                      {submittedEmail}
                    </span>{' '}
                    ({role} · {subject}).
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenSandbox('workspace')}
                    className="px-4 py-2.5 min-h-[42px] rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    Try Live Workspace
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmittedEmail(null)}
                    className="px-3.5 py-2.5 min-h-[42px] rounded-lg border border-[#E5E7EB] dark:border-white/[0.12] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap"
                  >
                    Edit details
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                    <Shield className="w-3.5 h-3.5" />
                    <span>macOS Early Access</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] text-balance">
                    Bring Classmate to your desktop workspace.
                  </h2>
                  <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                    Rolling out to university and research cohorts on macOS.
                    Request access to test voice dictation, optical page lock,
                    and reasoning guardrails firsthand.
                  </p>
                </div>

                <form
                  onSubmit={handleWaitlistSubmit}
                  noValidate
                  className="lg:col-span-7 space-y-4"
                >
                  <div>
                    <label
                      htmlFor="waitlist-email"
                      className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8]"
                    >
                      Institutional or Student Email
                    </label>
                    <input
                      id="waitlist-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder="you@university.edu"
                      required
                      className="mt-1.5 w-full px-3.5 py-2.5 min-h-[42px] rounded-lg border border-[#E5E7EB] dark:border-white/[0.14] bg-[#F9FAFB] dark:bg-[#090B10] text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="waitlist-role"
                        className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8]"
                      >
                        Academic Level
                      </label>
                      <select
                        id="waitlist-role"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="mt-1.5 w-full px-3 py-2.5 min-h-[42px] rounded-lg border border-[#E5E7EB] dark:border-white/[0.14] bg-[#F9FAFB] dark:bg-[#090B10] text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-[#2563EB]"
                      >
                        <option>Undergraduate</option>
                        <option>High School</option>
                        <option>Graduate / STEM</option>
                        <option>Educator / Campus</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="waitlist-subject"
                        className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8]"
                      >
                        Primary Focus
                      </label>
                      <select
                        id="waitlist-subject"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="mt-1.5 w-full px-3 py-2.5 min-h-[42px] rounded-lg border border-[#E5E7EB] dark:border-white/[0.14] bg-[#F9FAFB] dark:bg-[#090B10] text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-[#2563EB]"
                      >
                        <option>Math &amp; Calculus</option>
                        <option>Physics &amp; Engineering</option>
                        <option>Chemistry &amp; Biology</option>
                        <option>Humanities &amp; Writing</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="waitlist-school"
                      className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8]"
                    >
                      Institution (Optional)
                    </label>
                    <input
                      id="waitlist-school"
                      type="text"
                      value={school}
                      onChange={(e) => setSchool(e.target.value)}
                      placeholder="e.g., University of Michigan"
                      className="mt-1.5 w-full px-3.5 py-2.5 min-h-[42px] rounded-lg border border-[#E5E7EB] dark:border-white/[0.14] bg-[#F9FAFB] dark:bg-[#090B10] text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  {formError && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#C24822] dark:text-[#E86A42]"
                    >
                      {formError}
                    </p>
                  )}

                  <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="submit"
                      className="px-5 py-2.5 min-h-[42px] rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      Request Early Access
                    </button>
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      macOS Apple Silicon &amp; Intel
                    </span>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 6. QUIET EDITORIAL FOOTER */}
      <footer className="border-t border-[#E5E7EB] dark:border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
              Classmate
            </span>
            <span aria-hidden="true">·</span>
            <span>Guardrailed study &amp; voice intelligence for macOS</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onOpenSandbox('workspace')}
              className="hover:text-[#0F172A] dark:hover:text-white transition-colors"
            >
              Workspace
            </button>
            <button
              type="button"
              onClick={() => onOpenSandbox('camera')}
              className="hover:text-[#0F172A] dark:hover:text-white transition-colors"
            >
              Camera Lock
            </button>
            <button
              type="button"
              onClick={() => onOpenSandbox('guardrail')}
              className="hover:text-[#0F172A] dark:hover:text-white transition-colors"
            >
              Guardrail Pause
            </button>
            <button
              type="button"
              onClick={() => onOpenSandbox('settlement')}
              className="hover:text-[#0F172A] dark:hover:text-white transition-colors"
            >
              Step Settlement
            </button>
            <button
              type="button"
              onClick={() => onOpenSandbox('voice')}
              className="hover:text-[#0F172A] dark:hover:text-white transition-colors"
            >
              Classmate Voice
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              className="inline-flex items-center gap-1 hover:text-[#0F172A] dark:hover:text-white transition-colors"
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
              onClick={onToggleDarkMode}
              className="inline-flex items-center gap-1 hover:text-[#0F172A] dark:hover:text-white transition-colors"
            >
              {darkMode ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
