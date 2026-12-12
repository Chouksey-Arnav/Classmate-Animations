import React, { useState } from 'react';
import { Mic, Volume2, VolumeX } from 'lucide-react';
import {
  HeyClassmatePresence,
  MAC_KEYBINDS,
  MacKeybindId,
  WakeAudioMode,
  WakeIdleStyle,
  WakePlacement,
  WakeSettings,
} from './HeyClassmatePresence';
import { WakePhase } from './WakeLogoRibbon';

interface WakeScenario {
  id: string;
  label: string;
  course: string;
  pageTitle: string;
  pageLines: string[];
  transcript: string;
  reply: string;
  cameraDefault: boolean;
}

const WAKE_SCENARIOS: WakeScenario[] = [
  {
    id: 'calc',
    label: 'Calculus Question',
    course: 'MATH 122 · Homework 6',
    pageTitle: 'Problem 4 — Integration by Parts',
    pageLines: [
      'Evaluate ∫ x · e^(2x) dx using u and dv.',
      'Attempted: let u = e^(2x), dv = x dx → got x²/2 · e^(2x) − ∫ x² · e^(2x) dx',
      'Wait—why did the integral get more complicated instead of simpler?',
    ],
    transcript: 'Hey, Classmate — why did my integral get harder here?',
    reply:
      'Picking u = e^(2x) raised the power of x. Try swapping u = x so du drops to 1.',
    cameraDefault: false,
  },
  {
    id: 'geo',
    label: 'Camera Page Check',
    course: 'GEOM 104 · Notebook',
    pageTitle: 'Right Triangle Altitude Sketch',
    pageLines: [
      'Hypotenuse split into segments p = 4 and q = 9.',
      'Drawn altitude h from the right angle down to the base.',
      'Looking for the cleanest theorem that links p, q, and h.',
    ],
    transcript: 'Hey, Classmate — look at this triangle on my desk.',
    reply:
      'I see p = 4 and q = 9 on your sketch. Compare the two inner triangles—both share p / h = h / q.',
    cameraDefault: true,
  },
  {
    id: 'essay',
    label: 'Essay Flow',
    course: 'HIST 201 · Draft 2',
    pageTitle: 'Post-War Urban Transit Thesis',
    pageLines: [
      'Between 1952 and 1964, municipal rail budgets shifted toward highway corridors.',
      'Ridership fell across twelve midwestern districts during the same decade.',
      'Draft note: Make sure the opening paragraph states a clear causal claim.',
    ],
    transcript: 'Hey, Classmate — is my thesis clear enough at the end?',
    reply:
      'Your first two lines set strong context. State what changed directly because of that funding shift in your closing sentence.',
    cameraDefault: false,
  },
];

const PLACEMENT_OPTIONS: { id: WakePlacement; label: string }[] = [
  { id: 'top-left', label: 'Top Left' },
  { id: 'top-center', label: 'Top Center' },
  { id: 'top-right', label: 'Top Right' },
  { id: 'bottom-left', label: 'Bottom Left' },
  { id: 'bottom-center', label: 'Bottom Center' },
  { id: 'bottom-right', label: 'Bottom Right' },
];

interface WakePresenceStudioProps {
  settings: WakeSettings;
  onUpdateSettings: (next: WakeSettings) => void;
  darkMode: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export const WakePresenceStudio: React.FC<WakePresenceStudioProps> = ({
  settings,
  onUpdateSettings,
  darkMode,
  soundEnabled,
  onToggleSound,
}) => {
  const [scenarioId, setScenarioId] = useState<string>('calc');
  const [triggerCount, setTriggerCount] = useState(0);
  const [cameraLinked, setCameraLinked] = useState(false);
  const [forcedPhase, setForcedPhase] = useState<WakePhase | null>(null);
  const [livePhase, setLivePhase] = useState<WakePhase>('dormant');
  const [slowMo, setSlowMo] = useState(false);

  const scenario =
    WAKE_SCENARIOS.find((s) => s.id === scenarioId) || WAKE_SCENARIOS[0];

  const handleSelectScenario = (s: WakeScenario) => {
    setScenarioId(s.id);
    setCameraLinked(s.cameraDefault);
    setForcedPhase(null);
    setTriggerCount((c) => c + 1);
  };

  const handleTrigger = () => {
    setForcedPhase(null);
    setTriggerCount((c) => c + 1);
  };

  return (
    <main className="max-w-7xl mx-auto px-6 py-6 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C24822] dark:text-[#E86A42]">
            Active Presence · “Hey, Classmate”
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
            Sleek, compact, and anchored wherever you want it.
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
            {slowMo ? '0.5x Dissolve' : '1.0x Realtime'}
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
            <span>{soundEnabled ? 'Chime On' : 'Chime Off'}</span>
          </button>

          <button
            type="button"
            onClick={handleTrigger}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-[#C24822] hover:bg-[#AE3F1C] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>
              Say “Hey, Classmate” ·{' '}
              {MAC_KEYBINDS.find((k) => k.id === (settings.keybind ?? 'opt-shift-space'))?.label}
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Controls */}
        <div className="lg:col-span-4 rounded-xl border border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#12151C] p-5 space-y-5">
          {/* 6-Anchor Visual Screen Map */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#7A8088] dark:text-[#8E95A2]">
                Screen Position
              </p>
              <span className="text-xs font-medium text-[#C24822] dark:text-[#E86A42]">
                {PLACEMENT_OPTIONS.find((p) => p.id === settings.placement)?.label}
              </span>
            </div>

            <div className="rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-[#F6F6F3] dark:bg-[#0B0C0F] p-2.5">
              <div className="grid grid-cols-3 grid-rows-2 gap-2 h-24">
                {PLACEMENT_OPTIONS.map((opt) => {
                  const active = settings.placement === opt.id;
                  const isTop = opt.id.startsWith('top');
                  const isLeft = opt.id.endsWith('left');
                  const isRight = opt.id.endsWith('right');
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ ...settings, placement: opt.id })
                      }
                      aria-label={`Place at ${opt.label}`}
                      className={`relative rounded-lg border transition-colors p-1.5 flex ${
                        isTop ? 'items-start' : 'items-end'
                      } ${
                        isLeft
                          ? 'justify-start'
                          : isRight
                          ? 'justify-end'
                          : 'justify-center'
                      } ${
                        active
                          ? 'border-[#D85A34] bg-[#D85A34]/[0.08]'
                          : 'border-black/[0.06] dark:border-white/[0.06] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <span
                        className={`h-2 rounded-full transition-colors ${
                          opt.id.endsWith('center') ? 'w-7' : 'w-4'
                        } ${
                          active
                            ? 'bg-[#D85A34] dark:bg-[#E86A42]'
                            : 'bg-black/20 dark:bg-white/25'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
            <p className="text-[11px] text-[#7A8088] dark:text-[#8E95A2]">
              Pick any corner or edge so Classmate stays clear of your work.
            </p>
          </div>

          {/* Idle Footprint */}
          <div className="space-y-2 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
            <p className="text-xs font-medium text-[#7A8088] dark:text-[#8E95A2]">
              Resting Footprint
            </p>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.06]">
              {(
                [
                  { id: 'minimal' as WakeIdleStyle, label: 'Minimal Mark' },
                  { id: 'bar' as WakeIdleStyle, label: 'Quiet Bar' },
                ]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, idleStyle: opt.id })
                  }
                  className={`py-2 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    settings.idleStyle === opt.id
                      ? 'bg-white dark:bg-[#1E2430] text-[#1E2226] dark:text-white shadow-sm'
                      : 'text-[#5B626B] dark:text-[#9CA3AF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mac Keyboard Shortcut */}
          <div className="space-y-2 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#7A8088] dark:text-[#8E95A2]">
                Mac Keybind
              </p>
              <span className="text-[11px] font-mono-tabular text-[#C24822] dark:text-[#E86A42]">
                Conflict-free
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.06]">
              {MAC_KEYBINDS.map((kb) => {
                const active = (settings.keybind ?? 'opt-shift-space') === kb.id;
                return (
                  <button
                    key={kb.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        keybind: kb.id as MacKeybindId,
                      })
                    }
                    className={`py-2 px-2 rounded-md font-mono-tabular text-[11px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-[#1E2430] text-[#1E2226] dark:text-white shadow-sm'
                        : 'text-[#5B626B] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {kb.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#7A8088] dark:text-[#8E95A2]">
              {
                MAC_KEYBINDS.find(
                  (k) => k.id === (settings.keybind ?? 'opt-shift-space')
                )?.hint
              }
            </p>
          </div>

          {/* Voice Reactivity */}
          <div className="space-y-2 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
            <p className="text-xs font-medium text-[#7A8088] dark:text-[#8E95A2]">
              Voice Wave Input
            </p>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.06]">
              {(
                [
                  { id: 'simulated' as WakeAudioMode, label: 'Simulated' },
                  { id: 'microphone' as WakeAudioMode, label: 'Live Mic' },
                ]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, audioMode: opt.id })
                  }
                  className={`py-2 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    settings.audioMode === opt.id
                      ? 'bg-white dark:bg-[#1E2430] text-[#1E2226] dark:text-white shadow-sm'
                      : 'text-[#5B626B] dark:text-[#9CA3AF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Phase Inspector */}
          <div className="space-y-2 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#7A8088] dark:text-[#8E95A2]">
                Inspect State
              </p>
              <span className="text-xs font-mono-tabular text-[#C24822] dark:text-[#E86A42]">
                {forcedPhase ?? livePhase}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: null, label: 'Auto Dissolve' },
                  { id: 'waking' as WakePhase, label: 'Logo Lock' },
                  { id: 'listening' as WakePhase, label: 'Voice Field' },
                  { id: 'guiding' as WakePhase, label: 'Guided Step' },
                ] as const
              ).map((item) => {
                const active = forcedPhase === item.id;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setForcedPhase(item.id)}
                    className={`py-2 px-3 min-h-[38px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#D85A34] bg-[#D85A34]/[0.06] text-[#C24822] dark:text-[#E86A42]'
                        : 'border-black/[0.08] dark:border-white/[0.09] hover:bg-black/[0.02] dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Simulated Screen Frame */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 p-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.06]">
              {WAKE_SCENARIOS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectScenario(s)}
                  className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    scenario.id === s.id
                      ? 'bg-white dark:bg-[#1E2430] text-[#1E2226] dark:text-white shadow-sm'
                      : 'text-[#5B626B] dark:text-[#9CA3AF]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <span className="text-xs text-[#7A8088] dark:text-[#8E95A2]">
              Toggle 0.5x Dissolve to watch the mark melt into the voice field
            </span>
          </div>

          <div className="relative flex-1 min-h-[470px] rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F5F5F2] dark:bg-[#090A0D] overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-black/[0.06] dark:border-white/[0.07] bg-white/80 dark:bg-[#111319]/80 flex items-center justify-between text-xs text-[#7A8088] dark:text-[#8E95A2]">
              <span>Student Desk · {scenario.course}</span>
              <span>Non-crowding screen overlay</span>
            </div>

            <div className="flex-1 px-6 sm:px-10 py-16 flex items-center justify-center">
              <div className="w-full max-w-xl rounded-xl border border-black/[0.07] dark:border-white/[0.08] bg-white dark:bg-[#12151C] p-6 sm:p-8 space-y-3.5">
                <p className="text-xs font-medium text-[#7A8088] dark:text-[#8E95A2]">
                  {scenario.course}
                </p>
                <h2 className="font-display text-xl font-semibold tracking-tight">
                  {scenario.pageTitle}
                </h2>
                <div className="space-y-2.5 pt-1">
                  {scenario.pageLines.map((line, i) => (
                    <p
                      key={i}
                      className="text-sm text-[#4A5058] dark:text-[#B3B9C4] leading-relaxed"
                    >
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            </div>

            <HeyClassmatePresence
              settings={settings}
              darkMode={darkMode}
              cameraLinked={cameraLinked}
              onToggleCamera={() => setCameraLinked((c) => !c)}
              sampleTranscript={scenario.transcript}
              guidedReply={scenario.reply}
              externalTriggerCount={triggerCount}
              forcedPhase={forcedPhase}
              slowMo={slowMo}
              contained={true}
              onPhaseChange={setLivePhase}
            />
          </div>
        </div>
      </div>
    </main>
  );
};
