import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Globe,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CLASSMATE_VOICE_DURATION_MS,
  exportClassmateVoiceVideo,
  getVoiceVideoActIndex,
  renderClassmateVoiceFrame,
  VOICE_VIDEO_ACTS,
} from '../animation/classmateVoiceVideo';
import { soundscape } from '../animation/soundscape';

interface ClassmateVoiceStudioProps {
  darkMode: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

type ParakeetModel = 'parakeet-v2' | 'parakeet-v3';

interface WorkspaceDoc {
  id: string;
  label: string;
  title: string;
  spokenCue: string;
  cleanProse: string;
  model: ParakeetModel;
}

const WORKSPACE_DOCS: WorkspaceDoc[] = [
  {
    id: 'q4-review',
    label: 'Product Sync · Executive Brief',
    title: 'Q4 Latency & Voice Rollout',
    spokenCue: '“Summarize today’s product review on latency targets and workspace voice…”',
    cleanProse:
      'We aligned on two priorities for Q4: cutting dictation latency below ninety milliseconds across desktop clients and unifying voice notes directly inside every team workspace.',
    model: 'parakeet-v2',
  },
  {
    id: 'client-memo',
    label: 'Client Call · Strategy Memo',
    title: 'Enterprise Pilot Timeline',
    spokenCue: '“Draft the follow-up memo confirming pilot milestones for Thursday…”',
    cleanProse:
      'Following our morning call, engineering will finalize the enterprise deployment checklist by Thursday afternoon so regional pilot teams can begin onboarding Monday morning.',
    model: 'parakeet-v2',
  },
  {
    id: 'global-sync',
    label: 'Global Team · Bilingual Sync',
    title: 'Madrid & Zurich Expansion',
    spokenCue: '“Capture the rollout update in Spanish and keep the SLA figures in English…”',
    cleanProse:
      'El equipo de Madrid completó la integración inicial esta mañana, maintaining 99.98% uptime across all regional European endpoints.',
    model: 'parakeet-v3',
  },
];

// Parakeet V3 hears 25 European languages (not Chinese or Hindi).
const MULTILINGUAL_CYCLE = ['English', 'Español', 'Français', 'Deutsch', 'Italiano', 'Português'];

export const ClassmateVoiceStudio: React.FC<ClassmateVoiceStudioProps> = ({
  darkMode,
  soundEnabled,
  onToggleSound,
}) => {
  // Launch Film Player & WebM Export State
  const filmCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const filmRafRef = useRef<number | null>(null);
  const filmLastTickRef = useRef<number | null>(null);

  const [timeMs, setTimeMs] = useState<number>(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return 14750;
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

  // Live Interactive Voice Workspace State (Ready immediately—no signup modal)
  const [selectedModel, setSelectedModel] = useState<ParakeetModel>('parakeet-v2');
  const [isSwitchingModel, setIsSwitchingModel] = useState<boolean>(false);
  const [modelProgress, setModelProgress] = useState<number>(100);
  const [activeDocId, setActiveDocId] = useState<string>(WORKSPACE_DOCS[0].id);
  const [dictatedChars, setDictatedChars] = useState<number>(
    WORKSPACE_DOCS[0].cleanProse.length
  );
  const [isDictating, setIsDictating] = useState<boolean>(false);
  const [langIdx, setLangIdx] = useState(0);

  const dockCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const installerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const modelProgressRef = useRef<number>(100);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearInterval(id));
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setLangIdx((i) => (i + 1) % MULTILINGUAL_CYCLE.length);
    }, 1600);
    return () => window.clearInterval(id);
  }, []);

  // 16.0s Launch Film Playback Loop
  useEffect(() => {
    if (!isPlaying) {
      filmLastTickRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (filmLastTickRef.current === null) {
        filmLastTickRef.current = now;
      }
      const speed = slowMo ? 0.45 : 1;
      const delta = (now - filmLastTickRef.current) * speed;
      filmLastTickRef.current = now;

      setTimeMs((prev) => {
        const next = prev + delta;
        soundscape.tickVoiceVideo(next, true);
        if (next >= CLASSMATE_VOICE_DURATION_MS) {
          setIsPlaying(false);
          return CLASSMATE_VOICE_DURATION_MS;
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

  // Retina DPR Canvas Render for Launch Film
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
      renderClassmateVoiceFrame(ctx, targetW, targetH, timeMs, darkMode);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [timeMs, darkMode]);

  // Floating Wispr Flow Chromatic Voice Capsule Wave Loop
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const drawDock = (now: number) => {
      const canvas = dockCanvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.round(rect.width * dpr);
        const h = Math.round(rect.height * dpr);
        if (w > 0 && h > 0) {
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, w, h);
            const t = prefersReduced ? 800 : now;
            const amp = isDictating
              ? 1.0 + 0.28 * Math.sin(t * 0.015)
              : isSwitchingModel
              ? 0.5
              : 0.15;

            const strands = [
              { c1: '#3B82F6', c2: '#93C5FD', freq: 3.0, spd: 0.0085, ph: 0, lw: 1.9, alpha: 0.92 },
              { c1: '#818CF8', c2: '#3B82F6', freq: 4.1, spd: 0.011, ph: 1.5, lw: 1.35, alpha: 0.62 },
              { c1: '#94A3B8', c2: '#64748B', freq: 2.3, spd: 0.0065, ph: 3.0, lw: 1.1, alpha: 0.48 },
            ];

            strands.forEach((st) => {
              const grad = ctx.createLinearGradient(0, h / 2, w, h / 2);
              grad.addColorStop(0, st.c1);
              grad.addColorStop(1, st.c2);
              ctx.save();
              ctx.globalAlpha = st.alpha;
              ctx.strokeStyle = grad;
              ctx.lineWidth = st.lw * dpr;
              ctx.lineCap = 'round';
              ctx.beginPath();
              for (let i = 0; i <= 40; i++) {
                const u = i / 40;
                const env = Math.pow(Math.sin(u * Math.PI), 1.35);
                const x = u * w;
                const y =
                  h / 2 +
                  Math.sin(u * Math.PI * st.freq + t * st.spd + st.ph) *
                    (h * 0.34) *
                    amp *
                    env;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              }
              ctx.stroke();
              ctx.restore();
            });
          }
        }
      }
      if (!prefersReduced) {
        rafId = requestAnimationFrame(drawDock);
      }
    };

    rafId = requestAnimationFrame(drawDock);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isDictating, isSwitchingModel]);

  // Wispr Flow Orbital Ring Canvas during Model Auto-Load
  useEffect(() => {
    if (!isSwitchingModel) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const drawInstaller = (now: number) => {
      const canvas = installerCanvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.round(rect.width * dpr);
        const h = Math.round(rect.height * dpr);
        if (w > 0 && h > 0) {
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, w, h);
            const cx = w / 2;
            const cy = h / 2;
            const r = Math.min(w, h) * 0.38;
            const t = prefersReduced ? 900 : now;
            const pct = Math.max(0.06, Math.min(1, modelProgressRef.current / 100));

            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.strokeStyle = darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)';
            ctx.lineWidth = 3 * dpr;
            ctx.stroke();

            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(t * 0.0022);
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.78, 0, Math.PI * 1.15);
            ctx.strokeStyle = darkMode ? 'rgba(139,92,246,0.45)' : 'rgba(37,99,235,0.34)';
            ctx.lineWidth = 1.4 * dpr;
            ctx.lineCap = 'round';
            ctx.stroke();
            ctx.restore();

            const startAng = -Math.PI / 2;
            const endAng = startAng + pct * Math.PI * 2;
            const arcGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
            arcGrad.addColorStop(0, '#2563EB');
            arcGrad.addColorStop(0.6, '#6366F1');
            arcGrad.addColorStop(1, '#38BDF8');

            ctx.beginPath();
            ctx.arc(cx, cy, r, startAng, endAng);
            ctx.strokeStyle = arcGrad;
            ctx.lineWidth = 3.2 * dpr;
            ctx.lineCap = 'round';
            ctx.stroke();
          }
        }
      }
      if (!prefersReduced) {
        rafId = requestAnimationFrame(drawInstaller);
      }
    };

    rafId = requestAnimationFrame(drawInstaller);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isSwitchingModel, darkMode]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (timeMs >= CLASSMATE_VOICE_DURATION_MS - 20) {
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
      const blob = await exportClassmateVoiceVideo({
        darkMode,
        onProgress: (pct) => setExportProgress(pct),
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'classmate-voice-intro.webm';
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

  const runLiveDictation = (docId: string) => {
    clearTimers();
    const doc =
      WORKSPACE_DOCS.find((d) => d.id === docId) || WORKSPACE_DOCS[0];
    setActiveDocId(doc.id);
    setDictatedChars(0);
    setIsDictating(true);
    soundscape.playVoicePillPop();

    let idx = 0;
    const intervalId = window.setInterval(() => {
      idx += 3;
      if (idx % 9 === 0) {
        soundscape.playTypingKeyClick(idx);
      }
      setDictatedChars(Math.min(doc.cleanProse.length, idx));
      if (idx >= doc.cleanProse.length) {
        window.clearInterval(intervalId);
        setIsDictating(false);
        soundscape.playVoicePillTuck();
      }
    }, 36);
    timersRef.current.push(intervalId);
  };

  const handleSelectModel = (model: ParakeetModel) => {
    clearTimers();
    setSelectedModel(model);
    setIsDictating(false);
    setIsSwitchingModel(true);
    modelProgressRef.current = 12;
    setModelProgress(12);
    soundscape.playConfirmClick();
    soundscape.playFlowDownloadSweep();

    const targetDoc = model === 'parakeet-v3' ? 'global-sync' : 'q4-review';
    const start = performance.now();
    const duration = 900;

    const intervalId = window.setInterval(() => {
      const pct = Math.min(
        100,
        Math.round(((performance.now() - start) / duration) * 100)
      );
      modelProgressRef.current = pct;
      setModelProgress(pct);
      if (pct >= 100) {
        window.clearInterval(intervalId);
        setIsSwitchingModel(false);
        soundscape.playParakeetLock();
        runLiveDictation(targetDoc);
      }
    }, 35);
    timersRef.current.push(intervalId);
  };

  const currentActIdx = getVoiceVideoActIndex(timeMs);
  const activeDoc =
    WORKSPACE_DOCS.find((d) => d.id === activeDocId) || WORKSPACE_DOCS[0];

  return (
    <main className="max-w-6xl mx-auto px-6 py-10 space-y-12">
      {/* 1. Kolly.ai Minimalist Header + Primary Video Export CTA */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
            Classmate Voice · Parakeet V2 &amp; V3
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] text-balance">
            Write 4× faster simply by speaking.
          </h1>
          <p className="text-sm sm:text-base text-[#475569] dark:text-[#94A3B8] leading-relaxed">
            Turn spoken meetings, briefs, and strategy memos into clean, punctuated prose at 165 WPM—built straight into Classmate.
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

      {/* 2. Pure 16:9 Launch Film Stage + Crisp Transport Bar */}
      <section className="space-y-4">
        <div className="relative rounded-2xl overflow-hidden border border-[#E5E7EB] dark:border-white/[0.1] bg-white dark:bg-[#11141C] shadow-[0_14px_40px_-16px_rgba(15,23,42,0.1)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)]">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 z-10 h-[2px] bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#64748B]"
          />
          <div className="relative w-full aspect-video">
            <canvas
              ref={filmCanvasRef}
              className="block w-full h-full"
              aria-label="Classmate Voice Introduction Film"
            />
          </div>
        </div>

        {/* Minimal Single-Row Transport & Chapter Controls */}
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
                    {timeMs >= CLASSMATE_VOICE_DURATION_MS - 20
                      ? 'Replay'
                      : 'Play'}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleRestartFilm}
              aria-label="Restart launch film"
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
              {slowMo ? '0.5×' : '1.0×'}
            </button>

            <span className="font-mono-tabular text-xs text-[#64748B] dark:text-[#94A3B8] pl-1">
              {(timeMs / 1000).toFixed(1)}s /{' '}
              {(CLASSMATE_VOICE_DURATION_MS / 1000).toFixed(1)}s
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] bg-[#F3F4F6] dark:bg-white/[0.05]">
            {VOICE_VIDEO_ACTS.map((act) => {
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
          max={CLASSMATE_VOICE_DURATION_MS}
          step={15}
          value={timeMs}
          onChange={(e) => {
            setIsPlaying(false);
            soundscape.resetCues();
            setTimeMs(Number(e.target.value));
          }}
          aria-label="Classmate Voice film timeline scrubber"
          className="w-full accent-[#2563EB] cursor-pointer"
        />

        {exportError && (
          <p className="text-xs text-[#C24822] dark:text-[#E86A42]">
            {exportError}
          </p>
        )}
      </section>

      {/* 3. Kolly.ai Asymmetric Benchmarks & Model Architecture */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Speed Comparison Card */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E5E7EB] dark:border-white/[0.09] bg-white dark:bg-[#11141C] p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
              Speaking Velocity
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Capture meeting decisions and executive briefs at speaking speed.
            </h2>
            <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              Natural pauses settle automatically into structured paragraphs and crisp punctuation—ready to share immediately.
            </p>
          </div>

          <div className="space-y-4 pt-2 border-t border-[#E5E7EB] dark:border-white/[0.08]">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                  Classmate Voice
                </span>
                <span className="font-mono-tabular font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                  165 WPM · 3.9× faster
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#F1F5F9] dark:bg-white/[0.07] overflow-hidden">
                <div className="h-full w-full rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#38BDF8]" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8]">
                <span>Average keyboard typing</span>
                <span className="font-mono-tabular">42 WPM</span>
              </div>
              <div className="h-2 rounded-full bg-[#F1F5F9] dark:bg-white/[0.07] overflow-hidden">
                <div className="h-full w-[25%] rounded-full bg-[#CBD5E1] dark:bg-white/25" />
              </div>
            </div>
          </div>
        </div>

        {/* Parakeet V2 & V3 Model Selector Card */}
        <div className="lg:col-span-5 rounded-2xl border border-[#E5E7EB] dark:border-white/[0.09] bg-white dark:bg-[#11141C] p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#059669] dark:text-[#34D399]">
              Our Models
            </p>
            <h2 className="font-display text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Parakeet V2 &amp; V3
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
              Parakeet V2 for English speakers and Parakeet V3 for multi-language speakers.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => handleSelectModel('parakeet-v2')}
              className={`w-full text-left rounded-xl border p-3.5 transition-colors flex items-start justify-between gap-3 ${
                selectedModel === 'parakeet-v2'
                  ? 'border-[#2563EB] bg-[#2563EB]/[0.04] dark:bg-[#2563EB]/[0.09]'
                  : 'border-[#E5E7EB] dark:border-white/[0.09] hover:border-[#2563EB]/50'
              }`}
            >
              <div className="space-y-0.5">
                <span className="block font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Parakeet V2 · English
                </span>
                <span className="block text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Peak English precision &amp; low-latency meeting capture.
                </span>
              </div>
              {selectedModel === 'parakeet-v2' ? (
                <Check className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
              ) : (
                <Mic className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSelectModel('parakeet-v3')}
              className={`w-full text-left rounded-xl border p-3.5 transition-colors flex items-start justify-between gap-3 ${
                selectedModel === 'parakeet-v3'
                  ? 'border-[#2563EB] bg-[#2563EB]/[0.04] dark:bg-[#2563EB]/[0.09]'
                  : 'border-[#E5E7EB] dark:border-white/[0.09] hover:border-[#2563EB]/50'
              }`}
            >
              <div className="space-y-0.5">
                <span className="block font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Parakeet V3 · Multi-language
                </span>
                <span className="block text-xs text-[#64748B] dark:text-[#94A3B8]">
                  25 European languages · {MULTILINGUAL_CYCLE[langIdx]}
                </span>
              </div>
              {selectedModel === 'parakeet-v3' ? (
                <Check className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
              ) : (
                <Globe className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
              )}
            </button>
          </div>
        </div>
      </section>

      {/* 4. Open, Ready-to-Use Classmate Voice Workspace (No Signup Wall) */}
      <section className="space-y-4 pb-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
              Live Workspace Preview
            </p>
            <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Try Classmate Voice directly inside a meeting brief.
            </h2>
          </div>

          <button
            type="button"
            onClick={() => runLiveDictation(activeDoc.id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-lg bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Speak Sample</span>
          </button>
        </div>

        <div className="relative rounded-2xl border border-[#E5E7EB] dark:border-white/[0.1] bg-white dark:bg-[#11141C] shadow-[0_14px_40px_-16px_rgba(15,23,42,0.08)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)] overflow-hidden">
          {/* Native macOS Titlebar */}
          <div className="h-12 px-4 border-b border-[#E5E7EB] dark:border-white/[0.08] bg-[#F9FAFB] dark:bg-[#161A24] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 shrink-0" aria-hidden="true">
              <span className="w-3 h-3 rounded-full bg-[#FF5F57] border border-black/10" />
              <span className="w-3 h-3 rounded-full bg-[#FEBC2E] border border-black/10" />
              <span className="w-3 h-3 rounded-full bg-[#28C840] border border-black/10" />
            </div>

            <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8] truncate">
              Classmate · {activeDoc.label}
            </span>

            <div className="flex items-center gap-2 shrink-0">
              {isSwitchingModel ? (
                <div className="flex items-center gap-2">
                  <canvas
                    ref={installerCanvasRef}
                    aria-hidden="true"
                    className="w-5 h-5"
                  />
                  <span className="font-mono-tabular text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA] whitespace-nowrap">
                    Loading {selectedModel === 'parakeet-v2' ? 'V2' : 'V3'} · {modelProgress}%
                  </span>
                </div>
              ) : (
                <span className="font-mono-tabular text-[11px] font-medium text-[#059669] dark:text-[#34D399] whitespace-nowrap">
                  {selectedModel === 'parakeet-v2'
                    ? 'Parakeet V2 · English'
                    : 'Parakeet V3 · Multi-language'}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[380px]">
            {/* Study Notes Sidebar */}
            <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E5E7EB] dark:border-white/[0.08] bg-[#F9FAFB] dark:bg-[#0E1118] p-4 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <p className="px-2 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                  Meeting &amp; Memo Briefs
                </p>
                <div className="space-y-1">
                  {WORKSPACE_DOCS.map((doc) => {
                    const active = doc.id === activeDoc.id;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => {
                          setSelectedModel(doc.model);
                          runLiveDictation(doc.id);
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                          active
                            ? 'bg-white dark:bg-white/[0.07] border border-[#E5E7EB] dark:border-white/[0.1] text-[#0F172A] dark:text-white'
                            : 'border border-transparent text-[#64748B] dark:text-[#94A3B8] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                        }`}
                      >
                        <span className="block text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
                          {doc.label}
                        </span>
                        <span className="block text-xs font-medium truncate">
                          {doc.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="px-2 pt-3 border-t border-[#E5E7EB] dark:border-white/[0.07] flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                <span>Shortcut</span>
                <kbd className="font-mono-tabular font-medium text-[#0F172A] dark:text-white">
                  ⌥ ⇧ Space
                </kbd>
              </div>
            </aside>

            {/* Clean Kolly Editorial Sheet + Flow Voice Capsule */}
            <div className="lg:col-span-8 p-6 sm:p-10 flex flex-col justify-between gap-8 bg-white dark:bg-[#11141C]">
              <div className="space-y-5 max-w-2xl">
                <div className="space-y-1">
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {activeDoc.label}
                  </p>
                  <h3 className="font-display text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                    {activeDoc.title}
                  </h3>
                </div>

                <p className="text-xs sm:text-sm italic text-[#64748B] dark:text-[#94A3B8]">
                  Spoken: {activeDoc.spokenCue}
                </p>

                <p className="font-display text-lg sm:text-xl font-medium leading-relaxed text-[#0F172A] dark:text-[#F8FAFC] min-h-[112px]">
                  {activeDoc.cleanProse.slice(0, dictatedChars)}
                  <span className="inline-block w-[2px] h-5 align-middle ml-1 bg-gradient-to-b from-[#2563EB] via-[#6366F1] to-[#64748B]" />
                </p>
              </div>

              {/* Floating Flow Voice Capsule: compact at rest -> pops out & enlarges while speaking -> shrinks back small */}
              <div className="min-h-[64px] flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#E5E7EB] dark:border-white/[0.08]">
                <span className="font-mono-tabular text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {isSwitchingModel
                    ? `Preparing ${selectedModel === 'parakeet-v2' ? 'Parakeet V2' : 'Parakeet V3'}…`
                    : isDictating
                    ? 'Streaming clean prose…'
                    : '165 wpm · 3.9× faster than keyboard'}
                </span>

                <button
                  type="button"
                  onClick={() => runLiveDictation(activeDoc.id)}
                  aria-label={isDictating ? 'Classmate Voice listening' : 'Click to pop out and speak sample'}
                  className={`relative overflow-hidden rounded-full flex items-center justify-between transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    isDictating
                      ? 'w-[336px] max-w-full h-14 px-5 scale-[1.03] bg-[#0D1017] border border-[#3B82F6]/45 shadow-[0_0_24px_rgba(37,99,235,0.24),0_12px_28px_rgba(15,23,42,0.22)]'
                      : 'w-[164px] h-8 px-3 scale-95 bg-[#0F131C] border border-white/15 shadow-sm hover:scale-100 hover:border-white/25'
                  }`}
                >
                  {isDictating && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#2563EB]/14 via-[#6366F1]/10 to-[#64748B]/14"
                    />
                  )}

                  <svg
                    viewBox="120 75 160 110"
                    className={`relative z-10 shrink-0 text-[#F8FAFC] transition-all duration-500 ${
                      isDictating ? 'w-6 h-4' : 'w-4 h-3'
                    }`}
                    aria-hidden="true"
                  >
                    <path
                      d="M 148 92 C 135 112 135 148 152 168"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 188 92 C 174 114 176 146 196 168"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 224 92 L 254 92 L 254 124"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M 222 142 C 234 148 242 158 248 168"
                      fill="none"
                      stroke="#E86A42"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <circle cx="256" cy="144" r="6.5" fill="#E86A42" />
                  </svg>

                  <canvas
                    ref={dockCanvasRef}
                    aria-hidden="true"
                    className={`relative z-10 transition-all duration-500 ${
                      isDictating ? 'w-36 h-8 opacity-100' : 'w-9 h-3.5 opacity-65'
                    }`}
                  />

                  <span
                    className={`relative z-10 font-mono-tabular whitespace-nowrap transition-all duration-300 ${
                      isDictating
                        ? 'text-xs font-medium text-white'
                        : 'text-[11px] font-medium text-white/80'
                    }`}
                  >
                    {isDictating ? 'Listening · 165' : 'Speak'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
