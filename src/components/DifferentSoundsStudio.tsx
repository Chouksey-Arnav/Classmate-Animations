import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Play,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  buildPresetSpecSnippet,
  DEFAULT_TINKER,
  differentSoundsEngine,
  exportPresetToWav,
  SOUND_CATEGORIES,
  SOUND_PRESETS,
  SoundCategoryId,
  SoundPreset,
  TinkerParams,
} from '../animation/differentSoundsEngine';

interface DifferentSoundsStudioProps {
  darkMode: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

type TurnPhaseStep =
  | null
  | 'wake'
  | 'commit'
  | 'think'
  | 'answer'
  | 'handoff';

export const DifferentSoundsStudio: React.FC<DifferentSoundsStudioProps> = ({
  darkMode,
  soundEnabled,
  onToggleSound,
}) => {
  const [activeCategory, setActiveCategory] = useState<SoundCategoryId | 'all'>(
    'all'
  );
  const [selectedId, setSelectedId] = useState<string>(SOUND_PRESETS[0].id);
  const [paramsById, setParamsById] = useState<Record<string, TinkerParams>>(
    () =>
      Object.fromEntries(
        SOUND_PRESETS.map((p) => [p.id, { ...p.defaultParams }])
      )
  );
  const [loopingId, setLoopingId] = useState<string | null>(null);
  const [playingFlashId, setPlayingFlashId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [exportingWav, setExportingWav] = useState(false);

  // Turn-Timing Sequencer state
  const [wakePresetId, setWakePresetId] = useState('wake-studio-fifth');
  const [commitPresetId, setCommitPresetId] = useState('listen-soft-commit');
  const [thinkPresetId, setThinkPresetId] = useState('think-crystalline-pendulum');
  const [answerPresetId, setAnswerPresetId] = useState('answer-air-pickup');
  const [handoffPresetId, setHandoffPresetId] = useState('answer-open-handoff');

  const [postSpeechGapMs, setPostSpeechGapMs] = useState(180);
  const [thinkingHoldMs, setThinkingHoldMs] = useState(1500);
  const [preAnswerBreathMs, setPreAnswerBreathMs] = useState(60);
  const [handoffGapMs, setHandoffGapMs] = useState(520);
  const [turnPhase, setTurnPhase] = useState<TurnPhaseStep>(null);

  const scopeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const paramsRef = useRef(paramsById);
  paramsRef.current = paramsById;

  const selectedPreset =
    SOUND_PRESETS.find((p) => p.id === selectedId) || SOUND_PRESETS[0];
  const selectedParams =
    paramsById[selectedPreset.id] || selectedPreset.defaultParams;

  // Cleanup all audio loops/sequences on unmount
  useEffect(() => {
    return () => {
      differentSoundsEngine.stopAll();
    };
  }, []);

  // Real-time 60fps AnalyserNode oscilloscope + 25-band spectrum
  useEffect(() => {
    let rafId = 0;
    const draw = () => {
      const canvas = scopeCanvasRef.current;
      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(240, Math.round(rect.width * dpr));
        const h = Math.max(120, Math.round(rect.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          const bg = darkMode ? '#090B10' : '#F6F5F1';
          const gridLine = darkMode
            ? 'rgba(255,255,255,0.06)'
            : 'rgba(30,34,38,0.07)';
          const terracotta = darkMode ? '#E86A42' : '#D85A34';
          const ink = darkMode ? '#F3F4F6' : '#1E2226';

          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          // Subtle center reticle
          ctx.strokeStyle = gridLine;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, h / 2);
          ctx.lineTo(w, h / 2);
          ctx.stroke();

          const analyser = differentSoundsEngine.getAnalyser();
          if (analyser) {
            const freqData = new Uint8Array(analyser.frequencyBinCount);
            const timeData = new Uint8Array(analyser.fftSize);
            analyser.getByteFrequencyData(freqData);
            analyser.getByteTimeDomainData(timeData);

            // 25 subtle spectrum bars across background
            const bars = 25;
            const barSpan = w * 0.84;
            const startX = (w - barSpan) / 2;
            const barW = Math.max(2, Math.round(barSpan / bars - 5));
            for (let i = 0; i < bars; i++) {
              const bin = Math.min(freqData.length - 1, i * 2 + 1);
              const val = freqData[bin] / 255;
              const bh = Math.max(3 * dpr, val * (h * 0.72));
              const bx = startX + i * (barSpan / (bars - 1)) - barW / 2;
              ctx.fillStyle =
                Math.abs(i - 12) < 5
                  ? darkMode
                    ? 'rgba(232,106,66,0.45)'
                    : 'rgba(216,90,52,0.35)'
                  : darkMode
                  ? 'rgba(243,244,246,0.14)'
                  : 'rgba(30,34,38,0.12)';
              ctx.fillRect(bx, h / 2 - bh / 2, barW, bh);
            }

            // Crisp live oscilloscope trace
            ctx.strokeStyle = terracotta;
            ctx.lineWidth = 2 * dpr;
            ctx.lineJoin = 'round';
            ctx.beginPath();
            const slice = w / timeData.length;
            for (let i = 0; i < timeData.length; i++) {
              const v = (timeData[i] - 128) / 128;
              const y = h / 2 + v * (h * 0.42);
              const x = i * slice;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          } else {
            // Clean silent flatline before first play
            ctx.strokeStyle = ink;
            ctx.globalAlpha = 0.25;
            ctx.lineWidth = 1.5 * dpr;
            ctx.beginPath();
            ctx.moveTo(16 * dpr, h / 2);
            ctx.lineTo(w - 16 * dpr, h / 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [darkMode]);

  const ensureAudioReady = () => {
    if (!soundEnabled) {
      onToggleSound();
    }
  };

  const stopAllPlayback = () => {
    differentSoundsEngine.stopAll();
    setLoopingId(null);
    setTurnPhase(null);
  };

  const handlePlayOrTogglePreset = (preset: SoundPreset) => {
    ensureAudioReady();
    setSelectedId(preset.id);
    differentSoundsEngine.stopSequence();
    setTurnPhase(null);

    if (preset.isLoop) {
      if (loopingId === preset.id) {
        differentSoundsEngine.stopLoop();
        setLoopingId(null);
        return;
      }
      setLoopingId(preset.id);
      differentSoundsEngine.startLoop(preset, () => {
        return paramsRef.current[preset.id] || preset.defaultParams;
      });
      return;
    }

    differentSoundsEngine.stopLoop();
    setLoopingId(null);
    const p = paramsRef.current[preset.id] || preset.defaultParams;
    differentSoundsEngine.playPreset(preset, p);
    setPlayingFlashId(preset.id);
    window.setTimeout(() => {
      setPlayingFlashId((cur) => (cur === preset.id ? null : cur));
    }, Math.min(900, preset.durationMs));
  };

  const handlePlayTurnFlow = () => {
    ensureAudioReady();
    if (turnPhase !== null) {
      stopAllPlayback();
      return;
    }

    stopAllPlayback();

    const getPreset = (id: string) =>
      SOUND_PRESETS.find((p) => p.id === id) || SOUND_PRESETS[0];
    const playId = (id: string) => {
      const preset = getPreset(id);
      const params = paramsRef.current[id] || preset.defaultParams;
      differentSoundsEngine.playPreset(preset, params);
    };

    // 1. Wake
    setTurnPhase('wake');
    playId(wakePresetId);

    // Simulate ~850ms student voice utterance before postSpeechGapMs + Commit
    const commitAt = 850 + postSpeechGapMs;
    differentSoundsEngine.scheduleTimeout(() => {
      setTurnPhase('commit');
      playId(commitPresetId);
    }, commitAt);

    // 3. Thinking loop starts cleanly after commit
    const thinkAt = commitAt + 220;
    differentSoundsEngine.scheduleTimeout(() => {
      setTurnPhase('think');
      const thinkPreset = getPreset(thinkPresetId);
      differentSoundsEngine.startLoop(thinkPreset, () => {
        return paramsRef.current[thinkPresetId] || thinkPreset.defaultParams;
      });
    }, thinkAt);

    // 4. Thinking stops -> preAnswerBreathMs -> Answer Pick-Up & Cadence
    const thinkEndAt = thinkAt + thinkingHoldMs;
    differentSoundsEngine.scheduleTimeout(() => {
      differentSoundsEngine.stopLoop();
      setTurnPhase('answer');
    }, thinkEndAt);

    const answerSoundAt = thinkEndAt + preAnswerBreathMs;
    differentSoundsEngine.scheduleTimeout(() => {
      playId(answerPresetId);
    }, answerSoundAt);

    // 5. Open Hand-Off after brief simulated answer
    const handoffAt = answerSoundAt + 650 + handoffGapMs;
    differentSoundsEngine.scheduleTimeout(() => {
      setTurnPhase('handoff');
      playId(handoffPresetId);
    }, handoffAt);

    differentSoundsEngine.scheduleTimeout(() => {
      setTurnPhase(null);
    }, handoffAt + 750);
  };

  const updateSelectedParam = <K extends keyof TinkerParams>(
    key: K,
    value: TinkerParams[K]
  ) => {
    setParamsById((prev) => ({
      ...prev,
      [selectedPreset.id]: {
        ...(prev[selectedPreset.id] || selectedPreset.defaultParams),
        [key]: value,
      },
    }));
  };

  const resetSelectedParams = () => {
    setParamsById((prev) => ({
      ...prev,
      [selectedPreset.id]: { ...selectedPreset.defaultParams },
    }));
  };

  const handleDownloadWav = async () => {
    if (exportingWav) return;
    setExportingWav(true);
    try {
      const blob = await exportPresetToWav(selectedPreset, selectedParams);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `classmate-${selectedPreset.id}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setExportingWav(false);
    }
  };

  const handleCopySpec = async () => {
    const snippet = buildPresetSpecSnippet(selectedPreset, selectedParams);
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedId(selectedPreset.id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === selectedPreset.id ? null : cur));
      }, 1800);
    } catch {
      // Clipboard blocked in restricted frame
    }
  };

  const visiblePresets =
    activeCategory === 'all'
      ? SOUND_PRESETS
      : SOUND_PRESETS.filter((p) => p.category === activeCategory);

  const wakingOptions = SOUND_PRESETS.filter((p) => p.category === 'waking');
  const commitOptions = SOUND_PRESETS.filter((p) => p.category === 'listening');
  const thinkOptions = SOUND_PRESETS.filter((p) => p.category === 'thinking');
  const answerOptions = SOUND_PRESETS.filter((p) => p.category === 'answering');

  return (
    <main className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C24822] dark:text-[#E86A42]">
            Acoustic & Timing Sandbox · 21 Chimes & Thinking Loops
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
            Experiment with Classmate’s different sounds and turn timings.
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {(loopingId || turnPhase) && (
            <button
              type="button"
              onClick={stopAllPlayback}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-[#D85A34]/40 bg-[#D85A34]/10 text-[#C24822] dark:text-[#E86A42] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop Audio</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-black/10 dark:border-white/12 text-xs font-medium hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span>{soundEnabled ? 'Audio On' : 'Audio Muted'}</span>
          </button>
        </div>
      </div>

      {/* Turn-Timing Sequencer Bar */}
      <section className="rounded-xl border border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#12151C] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#7A8088] dark:text-[#8E95A2]">
              Turn-Timing Sequencer · Chain Sounds & Gaps Together
            </p>
            <p className="mt-0.5 text-sm font-medium text-[#1E2226] dark:text-[#F3F4F6]">
              Hear how Wake, Speech Commit, Thinking Loop, Answer Pick-Up, and Hand-Off flow back-to-back.
            </p>
          </div>

          <button
            type="button"
            onClick={handlePlayTurnFlow}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-[#C24822] hover:bg-[#AE3F1C] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            {turnPhase ? (
              <>
                <Square className="w-3.5 h-3.5" />
                <span>Stop Sequence</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Play Full Turn Flow</span>
              </>
            )}
          </button>
        </div>

        {/* 5 Live Sequence Steps with Chooseable Takes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            {
              step: 'wake' as TurnPhaseStep,
              num: '01 · Wake',
              value: wakePresetId,
              onChange: setWakePresetId,
              options: wakingOptions,
            },
            {
              step: 'commit' as TurnPhaseStep,
              num: '02 · Commit',
              value: commitPresetId,
              onChange: setCommitPresetId,
              options: commitOptions,
            },
            {
              step: 'think' as TurnPhaseStep,
              num: '03 · Thinking',
              value: thinkPresetId,
              onChange: setThinkPresetId,
              options: thinkOptions,
            },
            {
              step: 'answer' as TurnPhaseStep,
              num: '04 · Answer Start',
              value: answerPresetId,
              onChange: setAnswerPresetId,
              options: answerOptions,
            },
            {
              step: 'handoff' as TurnPhaseStep,
              num: '05 · Hand-Off',
              value: handoffPresetId,
              onChange: setHandoffPresetId,
              options: answerOptions,
            },
          ].map((item) => {
            const active = turnPhase === item.step;
            return (
              <div
                key={item.num}
                className={`rounded-lg border p-3 space-y-2 transition-colors ${
                  active
                    ? 'border-[#D85A34] bg-[#D85A34]/[0.07] dark:border-[#E86A42] dark:bg-[#E86A42]/[0.1]'
                    : 'border-black/[0.08] dark:border-white/[0.08] bg-[#FBFBF9] dark:bg-[#0E1015]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                  <span
                    className={
                      active
                        ? 'font-semibold text-[#C24822] dark:text-[#E86A42]'
                        : 'text-[#5B626B] dark:text-[#9CA3AF]'
                    }
                  >
                    {item.num}
                  </span>
                  {active && (
                    <span className="text-[#C24822] dark:text-[#E86A42] font-semibold">
                      Playing
                    </span>
                  )}
                </div>
                <select
                  value={item.value}
                  onChange={(e) => item.onChange(e.target.value)}
                  aria-label={`${item.num} sound choice`}
                  className="w-full rounded-md border border-black/10 dark:border-white/12 bg-white dark:bg-[#171B24] px-2.5 py-1.5 text-xs font-medium text-[#1E2226] dark:text-[#F3F4F6]"
                >
                  {item.options.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.name}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>

        {/* 4 Editable Timing Gap Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#5B626B] dark:text-[#9CA3AF]">
                Post-Speech Tail
              </span>
              <span className="font-mono-tabular font-medium">
                {postSpeechGapMs} ms
              </span>
            </div>
            <input
              type="range"
              min={80}
              max={500}
              step={20}
              value={postSpeechGapMs}
              onChange={(e) => setPostSpeechGapMs(Number(e.target.value))}
              aria-label="Post-Speech Tail milliseconds"
              className="w-full accent-[#D85A34] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#5B626B] dark:text-[#9CA3AF]">
                Thinking Loop Hold
              </span>
              <span className="font-mono-tabular font-medium">
                {thinkingHoldMs} ms
              </span>
            </div>
            <input
              type="range"
              min={600}
              max={3200}
              step={100}
              value={thinkingHoldMs}
              onChange={(e) => setThinkingHoldMs(Number(e.target.value))}
              aria-label="Thinking Loop Hold milliseconds"
              className="w-full accent-[#D85A34] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#5B626B] dark:text-[#9CA3AF]">
                Pre-Answer Breath
              </span>
              <span className="font-mono-tabular font-medium">
                {preAnswerBreathMs} ms
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={240}
              step={10}
              value={preAnswerBreathMs}
              onChange={(e) => setPreAnswerBreathMs(Number(e.target.value))}
              aria-label="Pre-Answer Breath milliseconds"
              className="w-full accent-[#D85A34] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#5B626B] dark:text-[#9CA3AF]">
                Hand-Off Pause
              </span>
              <span className="font-mono-tabular font-medium">
                {handoffGapMs} ms
              </span>
            </div>
            <input
              type="range"
              min={200}
              max={1000}
              step={40}
              value={handoffGapMs}
              onChange={(e) => setHandoffGapMs(Number(e.target.value))}
              aria-label="Hand-Off Pause milliseconds"
              className="w-full accent-[#D85A34] cursor-pointer"
            />
          </div>
        </div>
      </section>

      {/* Main Two-Zone Acoustic Sandbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Main Zone: Category Filter + 21 Sound Cards */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] overflow-x-auto">
            {SOUND_CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white dark:bg-[#1E2430] text-[#1E2226] dark:text-white shadow-sm'
                      : 'text-[#5B626B] dark:text-[#9CA3AF] hover:text-[#1E2226] dark:hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {visiblePresets.map((preset) => {
              const isSelected = selectedPreset.id === preset.id;
              const isLooping = loopingId === preset.id;
              const isFlashing = playingFlashId === preset.id;
              const presetParams =
                paramsById[preset.id] || preset.defaultParams;
              const tunedDuration = Math.round(
                preset.durationMs / Math.max(0.4, presetParams.tightness)
              );

              return (
                <div
                  key={preset.id}
                  onClick={() => setSelectedId(preset.id)}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-[#D85A34] dark:border-[#E86A42] bg-white dark:bg-[#141822]'
                      : 'border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#12151C] hover:border-black/20 dark:hover:border-white/20'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#7A8088] dark:text-[#8E95A2]">
                      <span className="text-[#C24822] dark:text-[#E86A42] font-medium">
                        {preset.categoryLabel} · {preset.takeLabel}
                      </span>
                      <span>
                        {preset.isLoop
                          ? `Loop ${Math.round((preset.loopIntervalMs ?? 1100) / presetParams.tightness)} ms`
                          : `${tunedDuration} ms`}
                      </span>
                    </div>

                    <h2 className="font-display text-base font-semibold tracking-tight text-[#1E2226] dark:text-[#F3F4F6]">
                      {preset.name}
                    </h2>

                    <p className="text-xs text-[#5B626B] dark:text-[#9CA3AF] leading-relaxed">
                      {preset.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between gap-3">
                    <span className="text-[11px] text-[#7A8088] dark:text-[#8E95A2] truncate">
                      {preset.whenUsed}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlayOrTogglePreset(preset);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        isLooping || isFlashing
                          ? 'bg-[#C24822] text-white'
                          : 'bg-[#1E2226] dark:bg-white text-white dark:text-[#0B0C0F] hover:opacity-90'
                      }`}
                    >
                      {isLooping ? (
                        <>
                          <Square className="w-3 h-3" />
                          <span>Stop Loop</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3" />
                          <span>{preset.isLoop ? 'Loop' : 'Play'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Zone: Live Oscilloscope + Tinker Deck + Export */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 rounded-xl border border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#12151C] p-5 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-mono-tabular font-medium text-[#C24822] dark:text-[#E86A42]">
                Selected Sound · {selectedPreset.categoryLabel}
              </p>
              <h2 className="mt-0.5 font-display text-xl font-semibold tracking-tight">
                {selectedPreset.name}
              </h2>
              <p className="mt-1 text-xs text-[#5B626B] dark:text-[#9CA3AF]">
                {selectedPreset.whenUsed}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handlePlayOrTogglePreset(selectedPreset)}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#C24822] hover:bg-[#AE3F1C] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {loopingId === selectedPreset.id ? (
                <>
                  <Square className="w-3.5 h-3.5" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>{selectedPreset.isLoop ? 'Start Loop' : 'Play Sound'}</span>
                </>
              )}
            </button>
          </div>

          {/* Live Web Audio Oscilloscope + 25-Band FFT */}
          <div className="rounded-lg overflow-hidden border border-black/[0.08] dark:border-white/[0.08]">
            <canvas
              ref={scopeCanvasRef}
              className="w-full h-32 block"
              aria-label="Real-time sound waveform and frequency bars"
            />
          </div>

          {/* 5 Precision Tinker Sliders */}
          <div className="space-y-3.5 pt-1">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#7A8088] dark:text-[#8E95A2]">
                Tinker Controls
              </p>
              <button
                type="button"
                onClick={resetSelectedParams}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#5B626B] dark:text-[#9CA3AF] hover:text-[#1E2226] dark:hover:text-white transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Defaults</span>
              </button>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#5B626B] dark:text-[#9CA3AF]">
                  Pitch Shift
                </span>
                <span className="font-mono-tabular font-medium">
                  {selectedParams.semitones > 0
                    ? `+${selectedParams.semitones}`
                    : selectedParams.semitones}{' '}
                  st
                </span>
              </div>
              <input
                type="range"
                min={-6}
                max={6}
                step={1}
                value={selectedParams.semitones}
                onChange={(e) =>
                  updateSelectedParam('semitones', Number(e.target.value))
                }
                aria-label="Pitch shift in semitones"
                className="w-full accent-[#D85A34] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#5B626B] dark:text-[#9CA3AF]">
                  Warmth (Low-Pass Cutoff)
                </span>
                <span className="font-mono-tabular font-medium">
                  {selectedParams.cutoffHz} Hz
                </span>
              </div>
              <input
                type="range"
                min={600}
                max={3600}
                step={50}
                value={selectedParams.cutoffHz}
                onChange={(e) =>
                  updateSelectedParam('cutoffHz', Number(e.target.value))
                }
                aria-label="Warmth low-pass filter cutoff frequency in Hertz"
                className="w-full accent-[#D85A34] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#5B626B] dark:text-[#9CA3AF]">
                  Studio Air (Spatial Tail)
                </span>
                <span className="font-mono-tabular font-medium">
                  {Math.round(selectedParams.airMix * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={0.85}
                step={0.02}
                value={selectedParams.airMix}
                onChange={(e) =>
                  updateSelectedParam('airMix', Number(e.target.value))
                }
                aria-label="Studio air spatial delay percentage"
                className="w-full accent-[#D85A34] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#5B626B] dark:text-[#9CA3AF]">
                  Envelope Tightness
                </span>
                <span className="font-mono-tabular font-medium">
                  {selectedParams.tightness.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.4}
                step={0.05}
                value={selectedParams.tightness}
                onChange={(e) =>
                  updateSelectedParam('tightness', Number(e.target.value))
                }
                aria-label="Envelope tightness speed multiplier"
                className="w-full accent-[#D85A34] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#5B626B] dark:text-[#9CA3AF]">
                  Output Level
                </span>
                <span className="font-mono-tabular font-medium">
                  {selectedParams.gainDb > 0
                    ? `+${selectedParams.gainDb}`
                    : selectedParams.gainDb}{' '}
                  dB
                </span>
              </div>
              <input
                type="range"
                min={-12}
                max={3}
                step={1}
                value={selectedParams.gainDb}
                onChange={(e) =>
                  updateSelectedParam('gainDb', Number(e.target.value))
                }
                aria-label="Output level in decibels"
                className="w-full accent-[#D85A34] cursor-pointer"
              />
            </div>
          </div>

          {/* Export Actions for Production Repo */}
          <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadWav}
              disabled={exportingWav}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[40px] rounded-lg bg-[#1E2226] dark:bg-white text-white dark:text-[#0B0C0F] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportingWav ? 'Rendering...' : 'Download .wav'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopySpec}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[40px] rounded-lg border border-black/10 dark:border-white/12 text-xs font-semibold hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap"
            >
              {copiedId === selectedPreset.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
                  <span>Copied Spec</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Sound Spec</span>
                </>
              )}
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
};

// Keep DEFAULT_TINKER referenced if external consumers want defaults
export { DEFAULT_TINKER };
