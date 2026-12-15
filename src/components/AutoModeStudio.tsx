import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  FileText,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AUTO_MODE_ACTS,
  AUTO_MODE_DURATION_MS,
  exportAutoModeVideo,
  getAutoModeActIndex,
  renderAutoModeFrame,
} from '../animation/autoModeVideo';
import { soundscape } from '../animation/soundscape';

interface AutoModeStudioProps {
  darkMode: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

type ToneId = 'natural' | 'concise' | 'academic';

interface WritingTonePreset {
  id: ToneId;
  label: string;
  rule: string;
  answers: string[];
}

const WRITING_TONE_PRESETS: WritingTonePreset[] = [
  {
    id: 'natural',
    label: 'Natural Student',
    rule: 'Write clear, human undergraduate prose. First-person reasoning where natural, direct sentences, no robotic buzzwords.',
    answers: [
      'Active recall forces our brains to pull concepts out directly, strengthening retention 2.4× faster than passive rereading.',
      'Spacing reviews at 24h and 72h gives newly active neural circuits time to myelinate instead of fading after cramming.',
      'Pulling core findings straight into Notes keeps everything worth learning without spending 45 minutes on busywork.',
    ],
  },
  {
    id: 'concise',
    label: 'Concise & Analytical',
    rule: 'Lead with the core mechanism, cite exact timing/ratios from the reading, and keep every response tight and direct.',
    answers: [
      'Active retrieval increases synaptic consolidation 2.4× over rereading by forcing effortful memory reconstruction.',
      'Spaced 24h and 72h intervals trigger oligodendrocyte myelination along active pathways, locking in long-term retention.',
      'Automated extraction strips repetitive prompt framing while retaining core empirical takeaways in Notes.',
    ],
  },
  {
    id: 'academic',
    label: 'Academic Formal',
    rule: 'Use measured scholarly phrasing, precise neurobiology terminology, and objective third-person structure throughout.',
    answers: [
      'Retrieval practice elicits significantly stronger long-term synaptic potentiation (2.4×) than passive text re-exposure.',
      'Distributed review windows at 24-hour and 72-hour intervals promote activity-dependent myelination across newly recruited circuits.',
      'Isolating primary theoretical principles into structured study notes preserves conceptual mastery while eliminating redundant task overhead.',
    ],
  },
];

const ASSIGNMENT_PROMPTS = [
  'Q1. Compare passive rereading vs. active retrieval based on the article.',
  'Q2. Explain how spaced intervals affect myelination timing.',
  'Q3. Summarize how to remove study bloat while preserving retention.',
];

const NOTES_TAKEAWAYS = [
  {
    num: '01',
    title: 'Active recall beats passive rereading by 2.4×',
    detail:
      'Testing yourself forces neural retrieval pathways to fire rather than creating fluency illusions.',
  },
  {
    num: '02',
    title: 'Spaced intervals (24h & 72h) trigger myelination',
    detail:
      'Short spaced reviews insulate active circuits far better than single long cram sessions.',
  },
  {
    num: '03',
    title: 'Zero bloat, full comprehension in 30 seconds',
    detail:
      'AutoMode handled the tedious written boxes and saved only what you actually need to learn.',
  },
];

const TONE_STORAGE_KEY = 'classmate_automode_tone_id';
const TONE_RULE_STORAGE_KEY = 'classmate_automode_tone_rule';

type SimPhase = 'idle' | 'setup' | 'reading' | 'copying' | 'answering' | 'done';

export const AutoModeStudio: React.FC<AutoModeStudioProps> = ({
  darkMode,
  soundEnabled,
  onToggleSound,
}) => {
  const filmCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const filmRafRef = useRef<number | null>(null);
  const filmLastTickRef = useRef<number | null>(null);

  const [timeMs, setTimeMs] = useState<number>(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return 18800;
    }
    return 0;
  });
  const [isPlaying, setIsPlaying] = useState<boolean>(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return false;
    }
    return true;
  });
  const [slowMo, setSlowMo] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // Saved global writing tone across every assignment
  const [toneId, setToneId] = useState<ToneId>(() => {
    if (typeof window === 'undefined') return 'natural';
    const saved = window.localStorage.getItem(TONE_STORAGE_KEY) as ToneId | null;
    return saved && WRITING_TONE_PRESETS.some((p) => p.id === saved)
      ? saved
      : 'natural';
  });
  const [toneRule, setToneRule] = useState<string>(() => {
    if (typeof window === 'undefined') return WRITING_TONE_PRESETS[0].rule;
    return (
      window.localStorage.getItem(TONE_RULE_STORAGE_KEY) ||
      WRITING_TONE_PRESETS[0].rule
    );
  });

  // Full instructions required before starting an advanced AutoMode task
  const [taskInstructions, setTaskInstructions] = useState<string>(
    'Read the full neuroplasticity article, answer Q1–Q3 in 2 concise sentences each using my saved writing tone, and save key takeaways to Notes.'
  );
  const [instructionsError, setInstructionsError] = useState<string | null>(
    null
  );

  // Interactive AutoMode Assignment + Notes Sandbox State
  const [simPhase, setSimPhase] = useState<SimPhase>('setup');
  const [activeQIndex, setActiveQIndex] = useState<number>(0);
  const [typedCounts, setTypedCounts] = useState<number[]>([0, 0, 0]);
  const [showLearnNotes, setShowLearnNotes] = useState<boolean>(false);
  const simTimersRef = useRef<number[]>([]);

  const activeTone =
    WRITING_TONE_PRESETS.find((p) => p.id === toneId) ||
    WRITING_TONE_PRESETS[0];

  const handleSelectTone = (preset: WritingTonePreset) => {
    soundscape.playMouseClick();
    setToneId(preset.id);
    setToneRule(preset.rule);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(TONE_STORAGE_KEY, preset.id);
      window.localStorage.setItem(TONE_RULE_STORAGE_KEY, preset.rule);
    }
  };

  const handleToneRuleChange = (nextRule: string) => {
    setToneRule(nextRule);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(TONE_RULE_STORAGE_KEY, nextRule);
    }
  };

  const clearSimTimers = () => {
    simTimersRef.current.forEach((id) => {
      window.clearTimeout(id);
      window.clearInterval(id);
    });
    simTimersRef.current = [];
  };

  useEffect(() => {
    return () => clearSimTimers();
  }, []);

  // Launch Film Playback Loop
  useEffect(() => {
    if (!isPlaying) {
      filmLastTickRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (filmLastTickRef.current === null) {
        filmLastTickRef.current = now;
      }
      const speed = slowMo ? 0.5 : 1;
      const delta = (now - filmLastTickRef.current) * speed;
      filmLastTickRef.current = now;

      setTimeMs((prev) => {
        const next = prev + delta;
        soundscape.tickAutoModeVideo(next, true);
        if (next >= AUTO_MODE_DURATION_MS) {
          setIsPlaying(false);
          return AUTO_MODE_DURATION_MS;
        }
        return next;
      });

      filmRafRef.current = requestAnimationFrame(tick);
    };

    filmRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (filmRafRef.current !== null) {
        cancelAnimationFrame(filmRafRef.current);
      }
    };
  }, [isPlaying, slowMo]);

  // Retina DPR Canvas Render
  useEffect(() => {
    const canvas = filmCanvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      renderAutoModeFrame(ctx, targetW, targetH, timeMs, darkMode);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [timeMs, darkMode]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (timeMs >= AUTO_MODE_DURATION_MS - 20) {
      soundscape.resetCues();
      setTimeMs(0);
    }
    setIsPlaying(true);
  };

  const handleRestartFilm = () => {
    soundscape.resetCues();
    setTimeMs(0);
    setIsPlaying(true);
  };

  const handleJumpAct = (jumpMs: number) => {
    setIsPlaying(false);
    soundscape.resetCues();
    setTimeMs(jumpMs);
  };

  const handleExportVideo = async () => {
    if (exportProgress !== null) return;
    setExportError(null);
    setExportProgress(0);
    try {
      const blob = await exportAutoModeVideo({
        darkMode,
        onProgress: (pct) => setExportProgress(pct),
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'classmate-automode-intro.webm';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setExportError('WebM video export is unavailable in this browser.');
    } finally {
      setExportProgress(null);
    }
  };

  const runAssignmentAutoMode = () => {
    if (taskInstructions.trim().length < 12) {
      setSimPhase('setup');
      setInstructionsError(
        'Enter your full task instructions before launching an advanced AutoMode run.'
      );
      return;
    }
    setInstructionsError(null);
    clearSimTimers();
    setSimPhase('reading');
    setActiveQIndex(0);
    setTypedCounts([0, 0, 0]);
    setShowLearnNotes(false);
    soundscape.playMouseClick();
    soundscape.playFlowDownloadSweep();

    const answersSnapshot = activeTone.answers;

    // 1. Copy prompt after reading article
    const tCopy = window.setTimeout(() => {
      setSimPhase('copying');
      soundscape.playPinpointConfirm();
    }, 1350);
    simTimersRef.current.push(tCopy);

    // 2. AutoMode types Q1 -> Q2 -> Q3 sequentially in the user's selected tone
    const tStartTyping = window.setTimeout(() => {
      setSimPhase('answering');

      const typeQuestion = (qIdx: number, onFinished: () => void) => {
        setActiveQIndex(qIdx);
        const fullLen = answersSnapshot[qIdx].length;
        let count = 0;
        const iv = window.setInterval(() => {
          count += 4;
          if (count % 12 === 0) soundscape.playTypingKeyClick(count);
          setTypedCounts((prev) =>
            prev.map((v, i) => (i === qIdx ? Math.min(fullLen, count) : v))
          );
          if (count >= fullLen) {
            window.clearInterval(iv);
            onFinished();
          }
        }, 38);
        simTimersRef.current.push(iv);
      };

      typeQuestion(0, () => {
        const t2 = window.setTimeout(() => {
          typeQuestion(1, () => {
            const t3 = window.setTimeout(() => {
              typeQuestion(2, () => {
                const tDone = window.setTimeout(() => {
                  setSimPhase('done');
                  setShowLearnNotes(true);
                  soundscape.playStepSettle();
                }, 420);
                simTimersRef.current.push(tDone);
              });
            }, 350);
            simTimersRef.current.push(t3);
          });
        }, 350);
        simTimersRef.current.push(t2);
      });
    }, 2400);
    simTimersRef.current.push(tStartTyping);
  };

  const resetSandbox = () => {
    clearSimTimers();
    setSimPhase('setup');
    setActiveQIndex(0);
    setTypedCounts([0, 0, 0]);
    setShowLearnNotes(false);
  };

  const currentActIdx = getAutoModeActIndex(timeMs);
  const progressRatio = Math.min(1, Math.max(0, timeMs / AUTO_MODE_DURATION_MS));
  const displayMinutesSaved = Math.round(
    simPhase === 'done' ? 42 : progressRatio * 42
  );
  const displayBloatCut = simPhase === 'done' || timeMs > 15500 ? 88 : Math.round(progressRatio * 88);

  return (
    <main className="max-w-6xl mx-auto px-6 py-10 space-y-12">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
            Classmate · AutoMode
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] text-balance">
            Skip assignment bloat. Write in your voice. Keep every key takeaway.
          </h1>
          <p className="text-sm sm:text-base text-[#475569] dark:text-[#94A3B8] leading-relaxed">
            Set your writing tone once across every assignment, give full task instructions before launching, and let AutoMode read, auto-answer, and save distilled Notes while you step away.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E5E7EB] dark:border-white/[0.12] bg-white dark:bg-[#11141C] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0"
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
            onClick={handleExportVideo}
            disabled={exportProgress !== null}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {exportProgress !== null
                ? `Rendering ${exportProgress}%`
                : 'Export 1080p (.webm)'}
            </span>
          </button>
        </div>
      </header>

      {/* 16:9 Launch Film Player */}
      <section className="space-y-4">
        <div className="relative rounded-2xl overflow-hidden border border-[#E5E7EB] dark:border-white/[0.12] bg-[#0A0C10] shadow-[0_20px_50px_-20px_rgba(15,23,42,0.35)]">
          <div className="relative w-full aspect-video">
            <canvas
              ref={filmCanvasRef}
              className="block w-full h-full"
              aria-label="Classmate AutoMode Introduction Film"
            />
          </div>
        </div>

        {/* User Value & Live Impact Stats Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-[#E5E7EB] dark:border-white/[0.08] bg-white dark:bg-[#11141C] px-4 py-3">
            <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              Time Saved This Assignment
            </p>
            <p className="mt-0.5 font-mono-tabular text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              ~{displayMinutesSaved} min
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] dark:border-white/[0.08] bg-white dark:bg-[#11141C] px-4 py-3">
            <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              Syllabus Bloat Stripped
            </p>
            <p className="mt-0.5 font-mono-tabular text-lg font-semibold text-[#2563EB] dark:text-[#60A5FA]">
              {displayBloatCut}% cut
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] dark:border-white/[0.08] bg-white dark:bg-[#11141C] px-4 py-3">
            <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              Saved Writing Tone
            </p>
            <p className="mt-0.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
              {activeTone.label} · All Tasks
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] dark:border-white/[0.08] bg-white dark:bg-[#11141C] px-4 py-3">
            <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              Comprehension Guarantee
            </p>
            <p className="mt-0.5 text-sm font-semibold text-[#059669] dark:text-[#34D399] truncate">
              Key Takeaways → Notes
            </p>
          </div>
        </div>

        {/* Clean Transport Controls (No raw 38.0/38.0 readout) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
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
                    {timeMs >= AUTO_MODE_DURATION_MS - 20 ? 'Replay' : 'Play'}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleRestartFilm}
              aria-label="Restart AutoMode film"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E5E7EB] dark:border-white/[0.12] bg-white dark:bg-[#11141C] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setSlowMo((s) => !s)}
              className={`px-2.5 py-2 min-h-[38px] rounded-lg border text-xs font-mono-tabular font-medium transition-colors whitespace-nowrap ${
                slowMo
                  ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#2563EB] dark:text-[#60A5FA]'
                  : 'border-[#E5E7EB] dark:border-white/[0.12] bg-white dark:bg-[#11141C] text-[#475569] dark:text-[#94A3B8]'
              }`}
            >
              {slowMo ? '0.5× Pace' : '1.0× Pace'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] bg-[#F3F4F6] dark:bg-white/[0.05]">
            {AUTO_MODE_ACTS.map((act) => {
              const active = currentActIdx === act.index;
              return (
                <button
                  key={act.index}
                  type="button"
                  onClick={() => handleJumpAct(act.jumpMs)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-[#1A1F2C] text-[#0F172A] dark:text-white shadow-sm'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  {act.label}
                </button>
              );
            })}
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={AUTO_MODE_DURATION_MS}
          step={15}
          value={timeMs}
          onChange={(e) => {
            setIsPlaying(false);
            soundscape.resetCues();
            setTimeMs(Number(e.target.value));
          }}
          aria-label="AutoMode film timeline scrubber"
          className="w-full accent-[#2563EB] cursor-pointer"
        />

        {exportError && (
          <p className="text-xs text-[#C24822] dark:text-[#E86A42]">
            {exportError}
          </p>
        )}
      </section>

      {/* Interactive Assignment + Tone & Full Instructions Sandbox */}
      <section className="space-y-4 pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
              Interactive Walkthrough
            </p>
            <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Configure your writing tone &amp; full instructions before AutoMode runs.
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            {simPhase !== 'setup' && (
              <button
                type="button"
                onClick={resetSandbox}
                className="px-3 py-2 min-h-[38px] rounded-lg border border-[#E5E7EB] dark:border-white/[0.12] bg-white dark:bg-[#11141C] text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white transition-colors"
              >
                Edit Setup
              </button>
            )}

            <button
              type="button"
              onClick={runAssignmentAutoMode}
              disabled={
                simPhase === 'reading' ||
                simPhase === 'copying' ||
                simPhase === 'answering'
              }
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[38px] rounded-lg bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap disabled:opacity-60"
            >
              <Play className="w-3.5 h-3.5" />
              <span>
                {simPhase === 'setup' || simPhase === 'idle' || simPhase === 'done'
                  ? 'Start Advanced AutoMode'
                  : 'AutoMode Running…'}
              </span>
            </button>
          </div>
        </div>

        {/* Global Writing Tone + Advanced Task Instructions Setup Card */}
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-white/[0.1] bg-white dark:bg-[#11141C] p-6 space-y-5 shadow-[0_10px_30px_-16px_rgba(15,23,42,0.06)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Saved Writing Tone (applies across every assignment) */}
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Your Full Writing Tone</span>
                </div>
                <span className="text-[11px] font-medium text-[#059669] dark:text-[#34D399]">
                  Saved for every assignment
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {WRITING_TONE_PRESETS.map((preset) => {
                  const selected = preset.id === toneId;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectTone(preset)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        selected
                          ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#2563EB] dark:text-[#60A5FA]'
                          : 'border-[#E5E7EB] dark:border-white/[0.1] bg-[#F9FAFB] dark:bg-[#0B0E14] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <textarea
                value={toneRule}
                onChange={(e) => handleToneRuleChange(e.target.value)}
                rows={2}
                aria-label="Full writing tone profile saved across all assignments"
                className="w-full rounded-xl border border-[#E5E7EB] dark:border-white/[0.1] bg-[#F9FAFB] dark:bg-[#0B0E14] px-3.5 py-2.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-[#2563EB] leading-relaxed resize-none"
                placeholder="Describe exactly how AutoMode should write across every single assignment..."
              />
            </div>

            {/* Required Full Task Instructions before launching Advanced AutoMode */}
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="automode-task-instructions"
                  className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  Full Instructions for This Advanced AutoMode Task
                </label>
                <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                  Required before launch
                </span>
              </div>

              <textarea
                id="automode-task-instructions"
                value={taskInstructions}
                onChange={(e) => {
                  setTaskInstructions(e.target.value);
                  if (instructionsError) setInstructionsError(null);
                }}
                rows={4}
                className="w-full rounded-xl border border-[#E5E7EB] dark:border-white/[0.1] bg-[#F9FAFB] dark:bg-[#0B0E14] px-3.5 py-2.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-[#2563EB] leading-relaxed resize-none"
                placeholder="Tell AutoMode your exact rules, word targets, citations, and formatting before it starts..."
              />

              {instructionsError && (
                <p className="text-xs font-medium text-[#C24822] dark:text-[#E86A42]">
                  {instructionsError}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] dark:border-white/[0.1] bg-white dark:bg-[#11141C] overflow-hidden shadow-[0_14px_40px_-16px_rgba(15,23,42,0.08)]">
          {/* Desktop Titlebar */}
          <div className="h-11 px-4 border-b border-[#E5E7EB] dark:border-white/[0.08] bg-[#F9FAFB] dark:bg-[#161A24] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2" aria-hidden="true">
              <span className="w-3 h-3 rounded-full bg-[#FF5F57] border border-black/10" />
              <span className="w-3 h-3 rounded-full bg-[#FEBC2E] border border-black/10" />
              <span className="w-3 h-3 rounded-full bg-[#28C840] border border-black/10" />
            </div>

            <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8] truncate">
              NEUR 201 · Assigned Reading · Tone: {activeTone.label}
            </span>

            <span
              className={`font-mono-tabular text-[11px] font-medium whitespace-nowrap ${
                simPhase === 'done'
                  ? 'text-[#059669] dark:text-[#34D399]'
                  : simPhase === 'setup' || simPhase === 'idle'
                  ? 'text-[#64748B]'
                  : 'text-[#2563EB] dark:text-[#60A5FA]'
              }`}
            >
              {(simPhase === 'setup' || simPhase === 'idle') &&
                'Awaiting Start'}
              {simPhase === 'reading' && 'Reading through article…'}
              {simPhase === 'copying' && 'Copied prompts · Stripping bloat…'}
              {simPhase === 'answering' &&
                `Typing Q${activeQIndex + 1} (${activeTone.label})…`}
              {simPhase === 'done' && 'Draft Saved · Notes Saved'}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB] dark:divide-white/[0.08]">
            {/* Left: Assignment Portal being auto-completed */}
            <div className="lg:col-span-7 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                  <FileText className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Assignment Portal · Auto-Completion</span>
                </div>

                {simPhase === 'copying' && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#059669] dark:text-[#34D399]">
                    <Copy className="w-3 h-3" />
                    Copied article &amp; prompts
                  </span>
                )}
                {simPhase === 'answering' && (
                  <span className="text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
                    Go take a shower — typing in your voice
                  </span>
                )}
              </div>

              <div className="space-y-3">
                {ASSIGNMENT_PROMPTS.map((prompt, idx) => {
                  const targetAnswer = activeTone.answers[idx];
                  const shown = targetAnswer.slice(0, typedCounts[idx]);
                  const isCurrent =
                    simPhase === 'answering' && activeQIndex === idx;
                  const isComplete = typedCounts[idx] >= targetAnswer.length;
                  return (
                    <div
                      key={prompt}
                      className={`rounded-xl border p-4 space-y-2 transition-colors ${
                        isCurrent
                          ? 'border-[#2563EB] bg-[#2563EB]/[0.03] dark:bg-[#2563EB]/[0.08]'
                          : isComplete
                          ? 'border-[#10B981]/40 bg-[#F0FDF4]/60 dark:bg-[#059669]/[0.08]'
                          : 'border-[#E5E7EB] dark:border-white/[0.08] bg-[#F9FAFB] dark:bg-[#0B0E14]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {prompt}
                        </p>
                        {isComplete && (
                          <Check className="w-4 h-4 text-[#059669] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] min-h-[20px]">
                        {shown || (
                          <span className="text-[#94A3B8]">
                            {simPhase === 'reading'
                              ? 'Reading through article…'
                              : simPhase === 'copying'
                              ? 'Prompt copied — queued…'
                              : `Ready to write in ${activeTone.label} tone…`}
                          </span>
                        )}
                        {isCurrent && (
                          <span className="inline-block w-[2px] h-3.5 align-middle ml-0.5 bg-[#2563EB]" />
                        )}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Classmate Notes ("You still learn stuff") */}
            <div className="lg:col-span-5 p-6 bg-[#FAFAF9] dark:bg-[#0D1017] flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                    <BookOpen className="w-3.5 h-3.5 text-[#D45731] dark:text-[#E86A42]" />
                    <span>Classmate Notes · Key Takeaways</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundscape.playMouseClick();
                      setShowLearnNotes((v) => !v);
                    }}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                      showLearnNotes
                        ? 'bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A]'
                        : 'border border-[#E5E7EB] dark:border-white/[0.14] bg-white dark:bg-[#11141C] text-[#2563EB] dark:text-[#60A5FA]'
                    }`}
                  >
                    You still learn stuff
                  </button>
                </div>

                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                  Assignments are packed with bloat. While AutoMode writes answers using your tone and task instructions, it saves every key takeaway straight into Notes:
                </p>

                <div className="space-y-2.5">
                  {NOTES_TAKEAWAYS.map((tk) => (
                    <div
                      key={tk.num}
                      className={`rounded-xl border p-3.5 transition-all duration-300 ${
                        showLearnNotes
                          ? 'opacity-100 border-[#E5E7EB] dark:border-white/[0.1] bg-white dark:bg-[#141821]'
                          : 'opacity-45 border-dashed border-[#CBD5E1] dark:border-white/[0.08] bg-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular text-[11px] font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                          {tk.num}
                        </span>
                        <h3 className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {tk.title}
                        </h3>
                      </div>
                      <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                        {tk.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#E5E7EB] dark:border-white/[0.08] flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                <span>88% filler removed · ~42 min saved</span>
                <span className="font-medium text-[#059669] dark:text-[#34D399]">
                  {showLearnNotes ? 'Saved in Notes ✓' : 'Waiting to sync'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
