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
    <main className="max-w-6xl mx-auto px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
            Active Presence · “Hey, Classmate”
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] text-balance">
            Sleek, compact, and anchored wherever you work.
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSlowMo((s) => !s)}
            className={`px-3 py-2 min-h-[38px] rounded-lg border text-xs font-mono-tabular font-medium transition-colors whitespace-nowrap shrink-0 ${
              slowMo
                ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#2563EB] dark:text-[#60A5FA]'
                : 'border-[#E5E7EB] dark:border-white/[0.12] bg-white dark:bg-[#11141C] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            {slowMo ? '0.5× Dissolve' : '1.0× Realtime'}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-[#E5E7EB] dark:border-white/[0.12] bg-white dark:bg-[#11141C] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F3F4F6] dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-[#64748B]" />
            )}
            <span>{soundEnabled ? 'Chime On' : 'Chime Off'}</span>
          </button>

          <button
            type="button"
            onClick={handleTrigger}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[38px] rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0"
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
        <div className="lg:col-span-4 rounded-2xl border border-[#E5E7EB] dark:border-white/[0.09] bg-white dark:bg-[#11141C] p-5 space-y-5 shadow-[0_14px_40px_-16px_rgba(15,23,42,0.06)] dark:shadow-none">
          {/* 6-Anchor Visual Screen Map */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Screen Position
              </p>
              <span className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                {PLACEMENT_OPTIONS.find((p) => p.id === settings.placement)?.label}
              </span>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] dark:border-white/[0.08] bg-[#F9FAFB] dark:bg-[#0B0E15] p-2.5">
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
                          ? 'border-[#2563EB] bg-[#2563EB]/[0.08] dark:border-[#3B82F6] dark:bg-[#3B82F6]/[0.12]'
                          : 'border-[#E5E7EB] dark:border-white/[0.06] bg-white dark:bg-[#11141C] hover:border-[#2563EB]/40'
                      }`}
                    >
                      <span
                        className={`h-2 rounded-full transition-colors ${
                          opt.id.endsWith('center') ? 'w-7' : 'w-4'
                        } ${
                          active
                            ? 'bg-[#2563EB] dark:bg-[#60A5FA]'
                            : 'bg-[#CBD5E1] dark:bg-white/20'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              Pick any corner or edge so Classmate stays clear of your work.
            </p>
          </div>

          {/* Idle Footprint */}
          <div className="space-y-2 pt-3 border-t border-[#E5E7EB] dark:border-white/[0.08]">
            <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Resting Footprint
            </p>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] bg-[#F3F4F6] dark:bg-white/[0.05]">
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
                      ? 'bg-white dark:bg-[#1A1F2C] text-[#0F172A] dark:text-white shadow-sm'
                      : 'text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mac Keyboard Shortcut */}
          <div className="space-y-2 pt-3 border-t border-[#E5E7EB] dark:border-white/[0.08]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Mac Keybind
              </p>
              <span className="text-[11px] font-mono-tabular font-medium text-[#2563EB] dark:text-[#60A5FA]">
                Conflict-free
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] bg-[#F3F4F6] dark:bg-white/[0.05]">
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
                        ? 'bg-white dark:bg-[#1A1F2C] text-[#0F172A] dark:text-white shadow-sm'
                        : 'text-[#475569] dark:text-[#94A3B8]'
                    }`}
                  >
                    {kb.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              {
                MAC_KEYBINDS.find(
                  (k) => k.id === (settings.keybind ?? 'opt-shift-space')
                )?.hint
              }
            </p>
          </div>

          {/* Voice Reactivity */}
          <div className="space-y-2 pt-3 border-t border-[#E5E7EB] dark:border-white/[0.08]">
            <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Voice Wave Input
            </p>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] bg-[#F3F4F6] dark:bg-white/[0.05]">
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
                      ? 'bg-white dark:bg-[#1A1F2C] text-[#0F172A] dark:text-white shadow-sm'
                      : 'text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Phase Inspector */}
          <div className="space-y-2 pt-3 border-t border-[#E5E7EB] dark:border-white/[0.08]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Inspect State
              </p>
              <span className="text-xs font-mono-tabular font-medium text-[#2563EB] dark:text-[#60A5FA]">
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
                        ? 'border-[#2563EB] bg-[#2563EB]/[0.08] text-[#2563EB] dark:text-[#60A5FA]'
                        : 'border-[#E5E7EB] dark:border-white/[0.09] text-[#475569] dark:text-[#94A3B8] hover:border-[#2563EB]/40'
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
            <div className="flex items-center gap-1 p-1 rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] bg-[#F3F4F6] dark:bg-white/[0.05]">
              {WAKE_SCENARIOS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectScenario(s)}
                  className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    scenario.id === s.id
                      ? 'bg-white dark:bg-[#1A1F2C] text-[#0F172A] dark:text-white shadow-sm'
                      : 'text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Toggle 0.5× Dissolve to inspect the mark-to-field transition
            </span>
          </div>

          <div className="relative flex-1 min-h-[480px] rounded-2xl border border-[#E5E7EB] dark:border-white/[0.1] bg-[#F9FAFB] dark:bg-[#090B10] shadow-[0_18px_48px_-16px_rgba(15,23,42,0.08)] dark:shadow-none overflow-hidden flex flex-col">
            <div className="h-[2px] w-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#64748B]" />
            <div className="px-4 py-2.5 border-b border-[#E5E7EB] dark:border-white/[0.08] bg-white dark:bg-[#11141C] flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8]">
              <span>Classmate Workspace · {scenario.course}</span>
              <span>Non-crowding floating capsule</span>
            </div>

            <div className="flex-1 px-6 sm:px-10 py-16 flex items-center justify-center">
              <div className="w-full max-w-xl rounded-2xl border border-[#E5E7EB] dark:border-white/[0.09] bg-white dark:bg-[#11141C] p-6 sm:p-8 space-y-3.5 shadow-sm">
                <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                  {scenario.course}
                </p>
                <h2 className="font-display text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                  {scenario.pageTitle}
                </h2>
                <div className="space-y-2.5 pt-1">
                  {scenario.pageLines.map((line, i) => (
                    <p
                      key={i}
                      className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed"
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
