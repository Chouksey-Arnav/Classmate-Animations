import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronRight,
  Mic,
  Moon,
  RotateCcw,
  Sun,
  VideoOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundscape } from '../animation/soundscape';
import {
  CAMERA_LOCK_DURATION_MS,
  CameraOpticalLockStage,
  OPTICAL_WORKSHEETS,
  OpticalWorksheet,
} from './CameraOpticalLockStage';
import { ClassmateMarkSeal } from './StepSettlementStage';
import {
  HeyClassmatePresence,
  WakeIdleStyle,
  WakePlacement,
  WakeSettings,
} from './HeyClassmatePresence';

interface StudySession {
  id: string;
  course: string;
  title: string;
  timestamp: string;
  studentNote: string;
  wakePrompt: string;
  guidedReply: string;
  detectedConcept: string;
  steps: {
    label: string;
    prompt: string;
    detail: string;
  }[];
}

const STUDY_SESSIONS: StudySession[] = [
  {
    id: 'calc',
    course: 'Calculus II',
    title: 'Integration by Parts · Problem 4',
    timestamp: 'Today · 18 min',
    studentNote:
      'Working through ∫ x · e^(2x) dx. I always mix up which term should be u and which should be dv.',
    wakePrompt: 'Hey, Classmate — how do I pick u here?',
    guidedReply:
      'Compare x and e^(2x): choosing u = x simplifies the derivative to 1 right away.',
    detectedConcept: 'LIATE priority · Algebraic x before Exponential e^(2x)',
    steps: [
      {
        label: 'Step 01 · Choose u wisely',
        prompt:
          'Compare the two factors: x and e^(2x). Which becomes simpler after one derivative?',
        detail:
          'Classmate waits for your choice instead of expanding the integral for you.',
      },
      {
        label: 'Step 02 · Set du and v',
        prompt:
          'With u = x, you get du = dx. Now integrate dv = e^(2x) dx carefully for the 1/2 factor.',
        detail:
          'Checks the chain-rule constant before you substitute into u·v − ∫ v du.',
      },
      {
        label: 'Step 03 · Finish the integral',
        prompt:
          'Substitute into x·(½e^(2x)) − ∫ ½e^(2x) dx and evaluate the remaining term yourself.',
        detail:
          'Guardrail complete—you solve the final line and keep the intuition.',
      },
    ],
  },
  {
    id: 'geometry',
    course: 'Geometry',
    title: 'Right Triangle Altitude Theorem',
    timestamp: 'Today · 12 min',
    studentNote:
      'Given hypotenuse split into segments p = 4 and q = 9, find the altitude h drawn from the right angle.',
    wakePrompt: 'Hey, Classmate — look at my triangle sketch.',
    guidedReply:
      'I see p = 4 and q = 9. Match the two inner right triangles to form p / h = h / q.',
    detectedConcept: 'Similar right triangles · p / h = h / q',
    steps: [
      {
        label: 'Step 01 · Anchor what is given',
        prompt:
          'Notice the altitude divides the hypotenuse cleanly into two segments: p = 4 and q = 9.',
        detail:
          'Framed directly from your notebook sketch without jumping to h = 6.',
      },
      {
        label: 'Step 02 · Match similar triangles',
        prompt:
          'Compare the left sub-triangle and right sub-triangle. Why are their acute angles equal?',
        detail:
          'Establishes why the ratio p / h equals h / q before doing arithmetic.',
      },
      {
        label: 'Step 03 · Solve h² = 4 × 9',
        prompt:
          'Cross-multiply the proportion and take the positive length for h.',
        detail: 'You verify h = 6 and understand why the geometric mean holds.',
      },
    ],
  },
  {
    id: 'physics',
    course: 'Physics I',
    title: 'Inclined Plane Force Components',
    timestamp: 'Yesterday · 24 min',
    studentNote:
      'Resolving gravity mg for a block on a 30° frictionless ramp. Keep flipping sine and cosine.',
    wakePrompt: 'Hey, Classmate — why is parallel force sin(30°)?',
    guidedReply:
      'Flatten the ramp in your head to 0°—sliding force drops to zero, matching sin(0°) = 0.',
    detectedConcept: 'Small-angle check · At θ → 0°, parallel force → 0',
    steps: [
      {
        label: 'Step 01 · Tilt the axes',
        prompt:
          'Align your x-axis along the ramp and y-axis perpendicular to the surface.',
        detail: 'Keeps gravity straight down while the ramp tilts beneath it.',
      },
      {
        label: 'Step 02 · Test the 0° limit',
        prompt:
          'Imagine flattening the ramp to θ = 0°. Should the sliding force vanish or equal mg?',
        detail:
          'Since sin(0°) = 0, the sliding component along the ramp must use sin(θ).',
      },
      {
        label: 'Step 03 · Write both components',
        prompt:
          'Now pair F_parallel = mg sin(30°) with the normal balance N = mg cos(30°).',
        detail: 'You never have to memorize sin vs cos blindly again.',
      },
    ],
  },
  {
    id: 'history',
    course: 'Modern History',
    title: 'Opening Paragraph Thesis Check',
    timestamp: 'Yesterday · 15 min',
    studentNote:
      'Drafting an intro on post-war transit infrastructure. Feels more like background summary than an argument.',
    wakePrompt: 'Hey, Classmate — does this thesis state a clear claim?',
    guidedReply:
      'Your context is clear; move the cause-and-effect claim into the final sentence.',
    detectedConcept: 'Claim placement · Move cause-and-effect to the final line',
    steps: [
      {
        label: 'Step 01 · Spot the summary sentences',
        prompt:
          'Your first two sentences set up dates and funding bills—useful context, not yet a claim.',
        detail:
          'Highlights context vs argument cleanly so your voice stays intact.',
      },
      {
        label: 'Step 02 · Sharpen the causal link',
        prompt:
          'What changed because of those suburban rail cuts? Name one clear consequence.',
        detail:
          'Prompts your own reasoning instead of rewriting the essay for you.',
      },
      {
        label: 'Step 03 · Anchor the final line',
        prompt:
          'Place that single cause-and-effect sentence at the end of paragraph one as your thesis.',
        detail: 'Ready to draft paragraph two around your own argument.',
      },
    ],
  },
];

const PLACEMENT_GRID: { id: WakePlacement; label: string }[] = [
  { id: 'top-left', label: 'Top Left' },
  { id: 'top-center', label: 'Top Center' },
  { id: 'top-right', label: 'Top Right' },
  { id: 'bottom-left', label: 'Bottom Left' },
  { id: 'bottom-center', label: 'Bottom Center' },
  { id: 'bottom-right', label: 'Bottom Right' },
];

const SESSION_OPTICAL_MAP: Record<string, OpticalWorksheet> = {
  calc: OPTICAL_WORKSHEETS[0],
  physics: OPTICAL_WORKSHEETS[1],
  geometry: {
    id: 'geometry',
    subject: 'Geometry',
    title: 'Right Triangle Altitude',
    promptQuestion: 'Find altitude h when p = 4 and q = 9',
    lines: [
      { id: 'g1', lineNumber: 1, text: 'p = 4,   q = 9' },
      { id: 'g2', lineNumber: 2, text: 'p / h = q / h' },
      { id: 'g3', lineNumber: 3, text: 'p / h = h / q   →   h² = 36' },
      { id: 'g4', lineNumber: 4, text: 'h = 6' },
    ],
    errorLineIndex: 1,
    pinpointDiagnosis: 'Line 2 inverted the second triangle ratio.',
    guardrailHint:
      'Match short leg to altitude on the left triangle, then altitude to long leg on the right.',
    pinpointXRatio: 0.52,
    pinpointWidthRatio: 0.24,
  },
  history: {
    id: 'history',
    subject: 'Modern History',
    title: 'Paragraph 1 Thesis Check',
    promptQuestion: 'Anchor cause-and-effect claim at paragraph end',
    lines: [
      { id: 'h1', lineNumber: 1, text: '1956 Highway Act funded interstates.' },
      { id: 'h2', lineNumber: 2, text: 'City rail ridership fell steadily.' },
      { id: 'h3', lineNumber: 3, text: 'Many suburbs grew fast.' },
      { id: 'h4', lineNumber: 4, text: 'No causal claim connects rails to sprawl.' },
    ],
    errorLineIndex: 2,
    pinpointDiagnosis: 'Line 3 lists a fact without linking it to rail cuts.',
    guardrailHint:
      'Combine rail funding loss and suburban expansion into one cause-and-effect thesis line.',
    pinpointXRatio: 0.45,
    pinpointWidthRatio: 0.48,
  },
};

interface StudyDeskPreviewProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  wakeSettings: WakeSettings;
  onUpdateWakeSettings: (next: WakeSettings) => void;
}

export const StudyDeskPreview: React.FC<StudyDeskPreviewProps> = ({
  darkMode,
  onToggleDarkMode,
  soundEnabled,
  onToggleSound,
  wakeSettings,
  onUpdateWakeSettings,
}) => {
  const [activeId, setActiveId] = useState<string>('calc');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [liveWebcam, setLiveWebcam] = useState(false);
  const [cameraNotice, setCameraNotice] = useState<string | null>(null);
  const [revealedStep, setRevealedStep] = useState<number>(1);
  const [wakeTriggerCount, setWakeTriggerCount] = useState<number>(0);
  const [scanTimeMs, setScanTimeMs] = useState<number>(0);
  const [scanPlaying, setScanPlaying] = useState<boolean>(false);
  const [scanHintRevealed, setScanHintRevealed] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanRafRef = useRef<number | null>(null);
  const scanLastTickRef = useRef<number | null>(null);
  const firedLockRef = useRef<boolean>(false);
  const firedPinpointRef = useRef<boolean>(false);

  const session =
    STUDY_SESSIONS.find((s) => s.id === activeId) || STUDY_SESSIONS[0];
  const sessionWorksheet =
    SESSION_OPTICAL_MAP[session.id] || OPTICAL_WORKSHEETS[0];

  const triggerInlineScan = () => {
    setScanHintRevealed(false);
    firedLockRef.current = false;
    firedPinpointRef.current = false;
    setScanTimeMs(0);
    setScanPlaying(true);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (scanRafRef.current !== null) {
        cancelAnimationFrame(scanRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!scanPlaying) {
      scanLastTickRef.current = null;
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setScanTimeMs(CAMERA_LOCK_DURATION_MS);
      setScanPlaying(false);
      return;
    }

    const tick = (now: number) => {
      if (scanLastTickRef.current === null) {
        scanLastTickRef.current = now;
      }
      const delta = now - scanLastTickRef.current;
      scanLastTickRef.current = now;

      setScanTimeMs((prev) => {
        const next = Math.min(CAMERA_LOCK_DURATION_MS, prev + delta);
        if (next >= 890 && !firedLockRef.current) {
          firedLockRef.current = true;
          soundscape.playCameraLock();
        }
        if (next >= 1220 && !firedPinpointRef.current) {
          firedPinpointRef.current = true;
          soundscape.playPinpointConfirm();
        }
        if (next >= CAMERA_LOCK_DURATION_MS) {
          setScanPlaying(false);
          return CAMERA_LOCK_DURATION_MS;
        }
        return next;
      });

      scanRafRef.current = requestAnimationFrame(tick);
    };

    scanRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (scanRafRef.current !== null) {
        cancelAnimationFrame(scanRafRef.current);
      }
    };
  }, [scanPlaying]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (e.key === '/') {
        e.preventDefault();
        setWakeTriggerCount((c) => c + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectSession = (id: string) => {
    setActiveId(id);
    setRevealedStep(1);
    if (cameraOpen) {
      triggerInlineScan();
    }
  };

  const handleToggleCamera = () => {
    const next = !cameraOpen;
    setCameraOpen(next);
    if (next) {
      triggerInlineScan();
    } else if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setLiveWebcam(false);
      setCameraNotice(null);
      setScanPlaying(false);
    }
  };

  const handleToggleLiveWebcam = async () => {
    if (liveWebcam) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setLiveWebcam(false);
      setCameraNotice(null);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraNotice(
        'Live webcam unavailable here; showing captured page frame.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setLiveWebcam(true);
      setCameraNotice(null);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCameraNotice(
        'Camera access blocked in preview; using sample page frame.'
      );
    }
  };

  // Adaptive top/bottom clearance so the floating capsule never crowds notes
  const isTopAnchored = wakeSettings.placement.startsWith('top');

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-4rem)] bg-[#F9FAFB] dark:bg-[#090B10]">
      {/* Left Sidebar: Notes + 6-Anchor Mini Screen Placement */}
      <aside className="w-full lg:w-68 shrink-0 border-b lg:border-b-0 lg:border-r border-[#E5E7EB] dark:border-white/[0.08] bg-white dark:bg-[#0E1118] p-4 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div>
            <p className="px-2.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Study Notes
            </p>
            <div className="mt-2 space-y-1">
              {STUDY_SESSIONS.map((item) => {
                const active = item.id === session.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSession(item.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors border ${
                      active
                        ? 'bg-[#F9FAFB] dark:bg-white/[0.07] border-[#E5E7EB] dark:border-white/[0.1] text-[#0F172A] dark:text-white'
                        : 'border-transparent text-[#64748B] dark:text-[#94A3B8] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="block text-xs text-[#2563EB] dark:text-[#60A5FA] font-medium">
                      {item.course}
                    </span>
                    <span className="mt-0.5 block text-sm font-medium truncate">
                      {item.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6-Anchor Mini-Screen Position Selector */}
          <div className="pt-4 border-t border-[#E5E7EB] dark:border-white/[0.08] space-y-2.5 px-1">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Wake Position
              </p>
              <span className="text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
                {PLACEMENT_GRID.find((p) => p.id === wakeSettings.placement)?.label}
              </span>
            </div>

            <div className="rounded-lg border border-[#E5E7EB] dark:border-white/[0.09] bg-[#F9FAFB] dark:bg-[#090B10] p-1.5">
              <div className="grid grid-cols-3 grid-rows-2 gap-1.5 h-16">
                {PLACEMENT_GRID.map((opt) => {
                  const active = wakeSettings.placement === opt.id;
                  const isTop = opt.id.startsWith('top');
                  const isLeft = opt.id.endsWith('left');
                  const isRight = opt.id.endsWith('right');
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onUpdateWakeSettings({
                          ...wakeSettings,
                          placement: opt.id,
                        })
                      }
                      aria-label={`Move Classmate to ${opt.label}`}
                      className={`rounded border p-1 flex transition-colors ${
                        isTop ? 'items-start' : 'items-end'
                      } ${
                        isLeft
                          ? 'justify-start'
                          : isRight
                          ? 'justify-end'
                          : 'justify-center'
                      } ${
                        active
                          ? 'border-[#2563EB] bg-[#2563EB]/[0.08]'
                          : 'border-[#E5E7EB] dark:border-white/[0.06] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <span
                        className={`h-1.5 rounded-full ${
                          opt.id.endsWith('center') ? 'w-5' : 'w-3'
                        } ${
                          active
                            ? 'bg-[#2563EB] dark:bg-[#60A5FA]'
                            : 'bg-black/20 dark:bg-white/25'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] bg-[#F3F4F6] dark:bg-white/[0.05]">
              {(
                [
                  { id: 'minimal' as WakeIdleStyle, label: 'Minimal' },
                  { id: 'bar' as WakeIdleStyle, label: 'Quiet Bar' },
                ]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onUpdateWakeSettings({
                      ...wakeSettings,
                      idleStyle: opt.id,
                    })
                  }
                  className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors ${
                    wakeSettings.idleStyle === opt.id
                      ? 'bg-white dark:bg-[#1A1F2C] text-[#0F172A] dark:text-white shadow-sm'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Quiet Sidebar Utilities */}
        <div className="pt-3 border-t border-[#E5E7EB] dark:border-white/[0.08] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] rounded-lg text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap"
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
            className="inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] rounded-lg text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap"
            aria-label={darkMode ? 'Switch to studio light' : 'Switch to dark mode'}
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{darkMode ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </aside>

      {/* Main Study Sheet with Safe Clearance for Floating Wake Capsule */}
      <div
        className={`flex-1 relative flex flex-col justify-between px-6 sm:px-12 overflow-y-auto transition-[padding] duration-200 ${
          isTopAnchored ? 'pt-20 pb-12' : 'pt-8 pb-24'
        }`}
      >
        <div className="max-w-2xl w-full mx-auto space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                <span>{session.course}</span>
                <span aria-hidden="true">·</span>
                <span>{session.timestamp}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#2563EB] dark:text-[#60A5FA] font-medium">
                  Guardrails Active
                </span>
              </div>
              <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] text-balance">
                {session.title}
              </h1>
            </div>

            <button
              type="button"
              onClick={() => setWakeTriggerCount((c) => c + 1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E5E7EB] dark:border-white/[0.12] bg-white dark:bg-[#11141C] hover:border-[#2563EB]/50 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              <Mic className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" />
              <span>Say “Hey, Classmate”</span>
            </button>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] dark:border-white/[0.09] bg-white dark:bg-[#11141C] p-5">
            <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Your Note
            </p>
            <p className="mt-1.5 text-sm sm:text-base text-[#0F172A] dark:text-[#E2E8F0] leading-relaxed">
              {session.studentNote}
            </p>
          </div>

          {cameraOpen && (
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-white/[0.09] bg-white dark:bg-[#11141C] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                  Camera Optical Lock · {session.detectedConcept}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={triggerInlineScan}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border border-[#E5E7EB] dark:border-white/[0.12] bg-white dark:bg-[#11141C] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Scan Line</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleLiveWebcam}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border border-[#E5E7EB] dark:border-white/[0.12] bg-white dark:bg-[#11141C] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap"
                  >
                    {liveWebcam ? (
                      <>
                        <VideoOff className="w-3.5 h-3.5" />
                        <span>Use Sample Page</span>
                      </>
                    ) : (
                      <>
                        <Camera className="w-3.5 h-3.5" />
                        <span>Use Device Camera</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {cameraNotice && (
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {cameraNotice}
                </p>
              )}

              <CameraOpticalLockStage
                worksheet={sessionWorksheet}
                timeMs={scanTimeMs}
                darkMode={darkMode}
                liveVideoRef={videoRef}
                liveCameraActive={liveWebcam}
                onClickStage={triggerInlineScan}
                hintRevealed={scanHintRevealed}
                onRequestHint={() => {
                  setScanHintRevealed(true);
                  setRevealedStep((prev) => (prev < 2 ? 2 : prev));
                }}
              />
            </div>
          )}

          {/* Inline Guided Steps */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Classmate Guidance · Step {revealedStep} of 3
              </p>
              <button
                type="button"
                onClick={() =>
                  setRevealedStep((prev) => {
                    const next = prev < 3 ? prev + 1 : 1;
                    if (next === 2) soundscape.playGuardrailPause();
                    if (next === 3) soundscape.playStepSettle();
                    return next;
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline py-1"
              >
                <span>
                  {revealedStep < 3
                    ? revealedStep === 2
                      ? 'Unlock final step'
                      : 'Reveal next step'
                    : 'Restart steps'}
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {session.steps.map((st, idx) => {
              const stepNum = idx + 1;
              const unlocked = stepNum <= revealedStep;
              const active = stepNum === revealedStep;
              const showGuardrailHorizon = stepNum === 3 && revealedStep < 3;
              const settledFinal = stepNum === 3 && revealedStep === 3;
              return (
                <React.Fragment key={st.label}>
                  {showGuardrailHorizon && (
                    <div
                      className="flex items-center gap-3 py-1"
                      aria-hidden="true"
                    >
                      <span className="flex-1 h-[1.5px] bg-[#2563EB]/35 dark:bg-[#60A5FA]/40" />
                      <span className="font-mono-tabular text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA] whitespace-nowrap">
                        Guardrail Pause · Answer Held
                      </span>
                      <span className="flex-1 h-[1.5px] bg-[#2563EB]/35 dark:bg-[#60A5FA]/40" />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (stepNum === 2) soundscape.playGuardrailPause();
                      if (stepNum === 3 && revealedStep < 3) {
                        soundscape.playStepSettle();
                      }
                      setRevealedStep(stepNum);
                    }}
                    className={`w-full text-left p-4 rounded-xl border transition-colors ${
                      settledFinal
                        ? 'border-[#059669]/45 bg-[#059669]/[0.04] dark:bg-[#34D399]/[0.07]'
                        : active
                        ? 'border-[#2563EB]/60 bg-white dark:bg-[#11141C]'
                        : unlocked
                        ? 'border-[#E5E7EB] dark:border-white/[0.09] bg-white/80 dark:bg-[#11141C]/80'
                        : 'border-[#E5E7EB] dark:border-white/[0.07] opacity-60 hover:opacity-85'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`font-mono-tabular text-xs font-medium ${
                          settledFinal
                            ? 'text-[#059669] dark:text-[#34D399]'
                            : 'text-[#2563EB] dark:text-[#60A5FA]'
                        }`}
                      >
                        {st.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs ${
                            settledFinal
                              ? 'text-[#059669] dark:text-[#34D399] font-medium'
                              : 'text-[#64748B] dark:text-[#94A3B8]'
                          }`}
                        >
                          {settledFinal
                            ? 'Solved by you'
                            : unlocked
                            ? 'Active'
                            : 'Paused at guardrail'}
                        </span>
                        {settledFinal && (
                          <ClassmateMarkSeal
                            progress={1}
                            darkMode={darkMode}
                            size={20}
                          />
                        )}
                      </div>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-[#0F172A] dark:text-white">
                      {st.prompt}
                    </p>
                    <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
                      {st.detail}
                    </p>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Live Configurable "Hey, Classmate" Floating Presence */}
        <HeyClassmatePresence
          settings={wakeSettings}
          darkMode={darkMode}
          cameraLinked={cameraOpen}
          onToggleCamera={handleToggleCamera}
          sampleTranscript={session.wakePrompt}
          guidedReply={session.guidedReply}
          externalTriggerCount={wakeTriggerCount}
          contained={true}
          onWakeComplete={() =>
            setRevealedStep((prev) => (prev < 2 ? 2 : prev))
          }
        />
      </div>
    </div>
  );
};
