import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AnimationCut,
  SIGNATURE_DURATION_MS,
  STORY_DURATION_MS,
  STROKE_ANATOMY,
  StrokeId,
} from '../animation/logoGeometry';
import { getStoryActIndex, STORY_ACTS } from '../animation/storyCut';
import { soundscape } from '../animation/soundscape';
import { exportLaunchVideo } from '../animation/videoExporter';
import { WakeSettings } from './HeyClassmatePresence';
import { CameraPinpointStudio } from './CameraPinpointStudio';
import {
  ClassmateLandingPage,
  LandingTargetView,
} from './ClassmateLandingPage';
import { DifferentSoundsStudio } from './DifferentSoundsStudio';
import { GuardrailPauseStudio } from './GuardrailPauseStudio';
import { LogoStageCanvas } from './LogoStageCanvas';
import { StepSettlementStudio } from './StepSettlementStudio';
import { StudyDeskPreview } from './StudyDeskPreview';
import { WakePresenceStudio } from './WakePresenceStudio';

type AppTab =
  | 'product'
  | 'workspace'
  | 'camera'
  | 'guardrail-settle'
  | 'studio'
  | 'sounds';

interface ClassmateStudioProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onReplayFullIntro: () => void;
}

export const ClassmateStudio: React.FC<ClassmateStudioProps> = ({
  darkMode,
  onToggleDarkMode,
  onReplayFullIntro,
}) => {
  const [activeTab, setActiveTab] = useState<AppTab>('product');
  const [guardrailView, setGuardrailView] = useState<'guardrail' | 'settlement'>(
    'guardrail'
  );
  const [studioView, setStudioView] = useState<
    'presence' | 'motion' | 'anatomy'
  >('presence');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const waitlistRef = useRef<HTMLElement | null>(null);

  // Shared "Hey, Classmate" presence configuration
  const [wakeSettings, setWakeSettings] = useState<WakeSettings>({
    placement: 'bottom-center',
    idleStyle: 'bar',
    audioMode: 'simulated',
    keybind: 'opt-shift-space',
  });

  // Motion & Export Inspector state
  const [cut, setCut] = useState<AnimationCut>('signature');
  const [speed, setSpeed] = useState<1 | 0.5>(1);
  const [timeMs, setTimeMs] = useState<number>(SIGNATURE_DURATION_MS);
  const [isPlaying, setIsPlaying] = useState(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  // Anatomy Explorer state
  const [selectedStroke, setSelectedStroke] = useState<StrokeId | null>(null);
  const [anatomyPoseMs, setAnatomyPoseMs] = useState<number>(STORY_DURATION_MS);

  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number | null>(null);

  const activeDuration =
    cut === 'signature' ? SIGNATURE_DURATION_MS : STORY_DURATION_MS;

  useEffect(() => {
    if (!isPlaying) {
      lastTickRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }
      const delta = (now - lastTickRef.current) * speed;
      lastTickRef.current = now;

      setTimeMs((prev) => {
        const next = prev + delta;
        soundscape.tick(next, true, cut);
        if (next >= activeDuration) {
          setIsPlaying(false);
          return activeDuration;
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [isPlaying, cut, speed, activeDuration]);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundscape.setEnabled(next);
  };

  const handleSwitchCut = (nextCut: AnimationCut) => {
    setCut(nextCut);
    soundscape.resetCues();
    setTimeMs(0);
    setIsPlaying(true);
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (timeMs >= activeDuration - 20) {
      soundscape.resetCues();
      setTimeMs(0);
    }
    setIsPlaying(true);
  };

  const handleRestart = () => {
    soundscape.resetCues();
    setTimeMs(0);
    setIsPlaying(true);
  };

  const handleExportVideo = async () => {
    if (exportProgress !== null) return;
    setExportError(null);
    setExportProgress(0);
    try {
      const blob = await exportLaunchVideo({
        darkMode,
        cut,
        onProgress: (pct) => setExportProgress(pct),
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        cut === 'signature'
          ? 'classmate-signature-intro.webm'
          : 'classmate-story-intro.webm';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setExportError('Video export is unavailable in this browser.');
    } finally {
      setExportProgress(null);
    }
  };

  const currentAct = STORY_ACTS[getStoryActIndex(timeMs)] || STORY_ACTS[0];

  const handleSelectAnatomyStroke = (id: StrokeId) => {
    setSelectedStroke((prev) => (prev === id ? null : id));
    const meta = STROKE_ANATOMY.find((s) => s.id === id);
    if (meta) {
      setAnatomyPoseMs(meta.actTimestampMs);
    }
  };

  const handleOpenSandbox = (target: LandingTargetView) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (target === 'workspace') {
      setActiveTab('workspace');
    } else if (target === 'camera') {
      setActiveTab('camera');
    } else if (target === 'guardrail' || target === 'settlement') {
      setGuardrailView(target);
      setActiveTab('guardrail-settle');
    } else {
      setStudioView(target);
      setActiveTab('studio');
    }
  };

  const handleJoinWaitlistClick = () => {
    if (activeTab !== 'product') {
      setActiveTab('product');
      window.setTimeout(() => {
        waitlistRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      waitlistRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const navItems: { id: AppTab; label: string }[] = [
    { id: 'product', label: 'Product' },
    { id: 'workspace', label: 'Workspace' },
    { id: 'camera', label: 'Camera Lock' },
    { id: 'guardrail-settle', label: 'Guardrail & Settle' },
    { id: 'studio', label: 'Presence & Boot' },
    { id: 'sounds', label: 'Different Sounds' },
  ];

  return (
    <div className="min-h-screen bg-[#FBFBF9] dark:bg-[#0B0C0F] text-[#1E2226] dark:text-[#F3F4F6] transition-colors duration-300">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-black/[0.07] dark:border-white/[0.08] bg-[#FBFBF9]/90 dark:bg-[#0B0C0F]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('product');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
          >
            Classmate
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="Classmate views"
          >
            {navItems.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`py-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#1E2226] dark:text-white underline underline-offset-8 decoration-[#D85A34] decoration-2'
                      : 'text-[#5B626B] dark:text-[#9CA3AF] hover:text-[#1E2226] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleJoinWaitlistClick}
              className="px-4 py-2 min-h-[40px] rounded-lg bg-[#C24822] hover:bg-[#AE3F1C] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C24822]"
            >
              Join Waitlist
            </button>
          </div>
        </div>

        {/* Mobile Tab Strip */}
        <div className="md:hidden px-4 pb-2 flex items-center gap-4 overflow-x-auto text-xs font-medium">
          {navItems.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-1.5 whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'text-[#C24822] dark:text-[#E86A42] font-semibold'
                  : 'text-[#5B626B] dark:text-[#9CA3AF]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Active View */}
      {activeTab === 'product' && (
        <ClassmateLandingPage
          darkMode={darkMode}
          onToggleDarkMode={onToggleDarkMode}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onReplayBoot={onReplayFullIntro}
          onOpenSandbox={handleOpenSandbox}
          waitlistSectionRef={waitlistRef}
        />
      )}

      {activeTab === 'workspace' && (
        <StudyDeskPreview
          darkMode={darkMode}
          onToggleDarkMode={onToggleDarkMode}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          wakeSettings={wakeSettings}
          onUpdateWakeSettings={setWakeSettings}
        />
      )}

      {activeTab === 'camera' && (
        <CameraPinpointStudio
          darkMode={darkMode}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
        />
      )}

      {activeTab === 'sounds' && (
        <DifferentSoundsStudio
          darkMode={darkMode}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
        />
      )}

      {activeTab === 'guardrail-settle' && (
        <>
          <div className="max-w-6xl mx-auto px-6 pt-7 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.06]">
              <button
                type="button"
                onClick={() => setGuardrailView('guardrail')}
                className={`px-3.5 py-2 min-h-[38px] rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  guardrailView === 'guardrail'
                    ? 'bg-white dark:bg-[#1E2430] text-[#1E2226] dark:text-white shadow-sm'
                    : 'text-[#5B626B] dark:text-[#9CA3AF]'
                }`}
              >
                Guardrail Pause
              </button>
              <button
                type="button"
                onClick={() => setGuardrailView('settlement')}
                className={`px-3.5 py-2 min-h-[38px] rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  guardrailView === 'settlement'
                    ? 'bg-white dark:bg-[#1E2430] text-[#1E2226] dark:text-white shadow-sm'
                    : 'text-[#5B626B] dark:text-[#9CA3AF]'
                }`}
              >
                Step Settlement
              </button>
            </div>
          </div>

          {guardrailView === 'guardrail' ? (
            <GuardrailPauseStudio
              darkMode={darkMode}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
            />
          ) : (
            <StepSettlementStudio
              darkMode={darkMode}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
            />
          )}
        </>
      )}

      {activeTab === 'studio' && (
        <>
          <div className="max-w-5xl mx-auto px-6 pt-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.06]">
              <button
                type="button"
                onClick={() => setStudioView('presence')}
                className={`px-3.5 py-2 min-h-[38px] rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  studioView === 'presence'
                    ? 'bg-white dark:bg-[#1E2430] text-[#1E2226] dark:text-white shadow-sm'
                    : 'text-[#5B626B] dark:text-[#9CA3AF]'
                }`}
              >
                Wake Presence
              </button>
              <button
                type="button"
                onClick={() => setStudioView('motion')}
                className={`px-3.5 py-2 min-h-[38px] rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  studioView === 'motion'
                    ? 'bg-white dark:bg-[#1E2430] text-[#1E2226] dark:text-white shadow-sm'
                    : 'text-[#5B626B] dark:text-[#9CA3AF]'
                }`}
              >
                Launch Cut
              </button>
              <button
                type="button"
                onClick={() => setStudioView('anatomy')}
                className={`px-3.5 py-2 min-h-[38px] rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  studioView === 'anatomy'
                    ? 'bg-white dark:bg-[#1E2430] text-[#1E2226] dark:text-white shadow-sm'
                    : 'text-[#5B626B] dark:text-[#9CA3AF]'
                }`}
              >
                Logo Anatomy
              </button>
            </div>
          </div>

          {studioView === 'presence' && (
            <WakePresenceStudio
              settings={wakeSettings}
              onUpdateSettings={setWakeSettings}
              darkMode={darkMode}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
            />
          )}

          {studioView === 'motion' && (
            <main className="max-w-5xl mx-auto px-6 py-8 space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#C24822] dark:text-[#E86A42]">
                    Motion Studio · Exportable Launch Cut
                  </p>
                  <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
                    Inspect & export the Classmate boot animation.
                  </h1>
                </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.06]">
              <button
                type="button"
                onClick={() => handleSwitchCut('signature')}
                className={`px-3.5 py-2 min-h-[40px] rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  cut === 'signature'
                    ? 'bg-white dark:bg-[#1E2430] text-[#1E2226] dark:text-white shadow-sm'
                    : 'text-[#5B626B] dark:text-[#9CA3AF]'
                }`}
              >
                Signature Boot (2.4s)
              </button>
              <button
                type="button"
                onClick={() => handleSwitchCut('story')}
                className={`px-3.5 py-2 min-h-[40px] rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  cut === 'story'
                    ? 'bg-white dark:bg-[#1E2430] text-[#1E2226] dark:text-white shadow-sm'
                    : 'text-[#5B626B] dark:text-[#9CA3AF]'
                }`}
              >
                Story Cut (18.0s)
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#12151C] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center gap-2 text-xs text-[#5B626B] dark:text-[#9CA3AF]">
                <span className="font-medium text-[#C24822] dark:text-[#E86A42]">
                  {cut === 'signature' ? 'Signature Micro-Boot' : currentAct.label}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  {(timeMs / 1000).toFixed(2)}s / {(activeDuration / 1000).toFixed(2)}s
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
                  className="px-3 py-2 min-h-[40px] rounded-lg border border-black/10 dark:border-white/12 text-xs font-mono-tabular font-medium hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0"
                >
                  {speed === 1 ? '1.0x Speed' : '0.5x Slow-Mo'}
                </button>

                <button
                  type="button"
                  onClick={handleToggleSound}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-black/10 dark:border-white/12 text-xs font-medium hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0"
                >
                  {soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                  <span>{soundEnabled ? 'Sound On' : 'Sound Off'}</span>
                </button>
              </div>
            </div>

            <div
              className={`rounded-lg bg-[#FBFBF9] dark:bg-[#0B0C0F] border border-black/[0.06] dark:border-white/[0.07] ${
                cut === 'story' ? 'p-3 sm:p-5' : 'py-8 px-4'
              }`}
            >
              <div
                className={`mx-auto ${
                  cut === 'signature' ? 'max-w-[300px]' : 'max-w-[780px]'
                }`}
              >
                <LogoStageCanvas
                  timeMs={timeMs}
                  cut={cut}
                  darkMode={darkMode}
                  showWordmark={true}
                />
              </div>
            </div>

            {cut === 'story' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STORY_ACTS.map((act) => {
                  const active = currentAct.index === act.index;
                  return (
                    <button
                      key={act.index}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        soundscape.resetCues();
                        setTimeMs(act.jumpMs);
                      }}
                      className={`text-left px-3 py-2 rounded-lg border transition-colors ${
                        active
                          ? 'border-[#D85A34]/60 bg-[#D85A34]/[0.07] dark:border-[#E86A42]/50 dark:bg-[#E86A42]/[0.1]'
                          : 'border-black/[0.08] dark:border-white/[0.08] hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <span
                        className={`block font-mono-tabular text-[11px] font-medium ${
                          active
                            ? 'text-[#C24822] dark:text-[#E86A42]'
                            : 'text-[#5B626B] dark:text-[#9CA3AF]'
                        }`}
                      >
                        {act.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="space-y-4">
              <input
                type="range"
                min={0}
                max={activeDuration}
                step={15}
                value={timeMs}
                onChange={(e) => {
                  setIsPlaying(false);
                  soundscape.resetCues();
                  setTimeMs(Number(e.target.value));
                }}
                aria-label="Timeline scrubber"
                className="w-full accent-[#D85A34] cursor-pointer"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#1E2226] dark:bg-white text-white dark:text-[#0B0C0F] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>Play</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-black/10 dark:border-white/12 text-xs font-medium hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restart</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleExportVideo}
                  disabled={exportProgress !== null}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#C24822] hover:bg-[#AE3F1C] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {exportProgress !== null
                      ? `Rendering ${exportProgress}%`
                      : 'Export Video (.webm)'}
                  </span>
                </button>
              </div>

              {exportError && (
                <p className="text-xs text-[#C24822] dark:text-[#E86A42]">
                  {exportError}
                </p>
              )}
            </div>
          </div>
        </main>
          )}

          {studioView === 'anatomy' && (
            <main className="max-w-5xl mx-auto px-6 py-8 space-y-8">
              <div>
                <p className="text-xs font-medium text-[#C24822] dark:text-[#E86A42]">
                  Five Spline Elements
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
              Why every stroke in the mark moves the way it does.
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-6 rounded-xl border border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#12151C] p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#5B626B] dark:text-[#9CA3AF]">
                  {selectedStroke
                    ? STROKE_ANATOMY.find((s) => s.id === selectedStroke)?.name
                    : 'Click any piece'}
                </span>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => setAnatomyPoseMs(STORY_DURATION_MS)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      anatomyPoseMs === STORY_DURATION_MS
                        ? 'bg-white dark:bg-[#1E2430] text-[#1E2226] dark:text-white shadow-sm'
                        : 'text-[#5B626B] dark:text-[#9CA3AF]'
                    }`}
                  >
                    Assembled
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const active = STROKE_ANATOMY.find(
                        (s) => s.id === selectedStroke
                      );
                      setAnatomyPoseMs(active ? active.actTimestampMs : 4850);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      anatomyPoseMs !== STORY_DURATION_MS
                        ? 'bg-white dark:bg-[#1E2430] text-[#1E2226] dark:text-white shadow-sm'
                        : 'text-[#5B626B] dark:text-[#9CA3AF]'
                    }`}
                  >
                    In Action
                  </button>
                </div>
              </div>

              <div className="my-auto py-6 max-w-[380px] w-full mx-auto">
                <LogoStageCanvas
                  timeMs={anatomyPoseMs}
                  cut="story"
                  darkMode={darkMode}
                  highlightedStroke={selectedStroke}
                  onSelectStroke={handleSelectAnatomyStroke}
                  showWordmark={false}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-[#5B626B] dark:text-[#9CA3AF]">
                <span>Exact vector decomposition</span>
                {selectedStroke && (
                  <button
                    type="button"
                    onClick={() => setSelectedStroke(null)}
                    className="font-medium text-[#C24822] dark:text-[#E86A42] hover:underline"
                  >
                    Reset selection
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-2.5">
              {STROKE_ANATOMY.map((stroke, idx) => {
                const isSelected = selectedStroke === stroke.id;
                return (
                  <button
                    key={stroke.id}
                    type="button"
                    onClick={() => handleSelectAnatomyStroke(stroke.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors ${
                      isSelected
                        ? 'border-[#D85A34] bg-white dark:bg-[#12151C]'
                        : 'border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#12151C] hover:border-black/20 dark:hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-display text-sm font-semibold">
                        0{idx + 1}. {stroke.name}
                      </span>
                      <span className="text-xs text-[#7A8088] dark:text-[#8E95A2]">
                        {stroke.role}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#5B626B] dark:text-[#9CA3AF] leading-relaxed">
                      {stroke.meaning}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Original Mark Reference Card */}
          <div className="rounded-xl border border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#12151C] p-6 flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-lg border border-black/[0.08] bg-white overflow-hidden shrink-0 flex items-center justify-center">
                {!imgFailed ? (
                  <img
                    src="/assets/aistudio/Classmate_Logo_0c41cdd2.jpeg"
                    alt="Original Classmate mark"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-[#5B626B]">Mark</span>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold">Original Classmate Mark</p>
                <p className="mt-0.5 text-xs text-[#5B626B] dark:text-[#9CA3AF]">
                  Both the 2.4s boot and “Hey, Classmate” voice ribbon resolve back to these exact proportions.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStudioView('presence')}
              className="px-4 py-2 min-h-[40px] rounded-lg border border-black/12 dark:border-white/15 text-xs font-medium hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap"
            >
              Test Wake Presence
            </button>
          </div>
            </main>
          )}
        </>
      )}
    </div>
  );
};
