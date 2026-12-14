import React from 'react';
import { Check, ShieldAlert, Sparkles } from 'lucide-react';
import { ClassmateMarkSeal } from './StepSettlementStage';

export type GuardrailDiagramKind = 'chain-rule' | 'ramp-force' | 'complete-square';

export interface GuardrailChoice {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface GuardrailProblem {
  id: string;
  subject: string;
  title: string;
  promptQuestion: string;
  diagramKind: GuardrailDiagramKind;
  guidedSteps: {
    stepNum: number;
    caption: string;
    math: string;
  }[];
  guardrailQuestion: string;
  nudgeCaption: string;
  choices: GuardrailChoice[];
  lockedPreviewMask: string;
  unlockedFinalLine: string;
  unlockedExplanation: string;
}

export const GUARDRAIL_PROBLEMS: GuardrailProblem[] = [
  {
    id: 'chain-rule',
    subject: 'Calculus II',
    title: 'Chain Rule Derivative',
    promptQuestion: 'Differentiate y = e^(x² + 3x)',
    diagramKind: 'chain-rule',
    guidedSteps: [
      {
        stepNum: 1,
        caption: 'Identify outer & inner layers',
        math: 'outer = e^(□),   inner u = x² + 3x',
      },
      {
        stepNum: 2,
        caption: 'Differentiate outer while keeping u inside',
        math: 'd/du [e^u]  →  e^(x² + 3x)',
      },
    ],
    guardrailQuestion:
      'Paused before the final term: what factor peels out from the inner layer?',
    nudgeCaption: 'Multiply by du/dx of (x² + 3x) to finish the chain.',
    choices: [
      {
        id: 'a',
        label: '· (2x + 3)',
        isCorrect: true,
        feedback: 'Exact match — the derivative of x² + 3x completes the chain.',
      },
      {
        id: 'b',
        label: '· (x² + 3x)',
        isCorrect: false,
        feedback:
          'Careful: that repeats the original inner expression instead of its rate of change.',
      },
      {
        id: 'c',
        label: '· 1',
        isCorrect: false,
        feedback:
          'Only a constant or plain x gives derivative 1; differentiate both x² and 3x.',
      },
    ],
    lockedPreviewMask: 'dy/dx = e^(x² + 3x) · [ your turn ]',
    unlockedFinalLine: 'dy/dx = (2x + 3) · e^(x² + 3x)',
    unlockedExplanation:
      'You peeled the inner derivative (2x + 3) yourself instead of skipping the chain rule.',
  },
  {
    id: 'ramp-force',
    subject: 'Physics I',
    title: 'Inclined Plane Force',
    promptQuestion: 'Find parallel gravity component on a 30° ramp (m = 4 kg)',
    diagramKind: 'ramp-force',
    guidedSteps: [
      {
        stepNum: 1,
        caption: 'Compute total weight straight down',
        math: 'Fg = m · g = 4.0 × 9.8 = 39.2 N',
      },
      {
        stepNum: 2,
        caption: 'Tilt axes along and perpendicular to ramp',
        math: 'θ = 30° between Fg and normal axis',
      },
    ],
    guardrailQuestion:
      'Watch the angle test on the right: as θ flattens toward 0°, which trig factor belongs in F_parallel?',
    nudgeCaption: 'Flat ramp (θ = 0°) should produce zero sliding pull.',
    choices: [
      {
        id: 'a',
        label: 'mg · sin(30°)',
        isCorrect: true,
        feedback:
          'Spot on — sin(0°) = 0 vanishes on flat ground, and sin(30°) = 0.5 gives 19.6 N.',
      },
      {
        id: 'b',
        label: 'mg · cos(30°)',
        isCorrect: false,
        feedback:
          'Test θ = 0°: cos(0°) = 1 would claim the block slides sideways at full weight on a flat table.',
      },
      {
        id: 'c',
        label: 'mg · tan(30°)',
        isCorrect: false,
        feedback:
          'tan(θ) grows toward infinity near 90° instead of capping at mg when vertical.',
      },
    ],
    lockedPreviewMask: 'F_parallel = 39.2 N · [ sin or cos? ]',
    unlockedFinalLine: 'F_parallel = 39.2 · sin(30°) = 19.6 N',
    unlockedExplanation:
      'Using the 0° limit test locks the physical meaning so you never guess sin vs cos again.',
  },
  {
    id: 'complete-square',
    subject: 'Algebra II',
    title: 'Completing the Square',
    promptQuestion: 'Complete the square for x² + 6x + 2 = 0',
    diagramKind: 'complete-square',
    guidedSteps: [
      {
        stepNum: 1,
        caption: 'Isolate the x² and 6x terms',
        math: 'x² + 6x = −2',
      },
      {
        stepNum: 2,
        caption: 'Split 6x into two equal 3x strips',
        math: 'x² + 3x + 3x = −2',
      },
    ],
    guardrailQuestion:
      'Look at the missing corner tile (3 × 3): what number completes the square on both sides?',
    nudgeCaption: 'Add (b / 2)² to fill the corner gap symmetrically.',
    choices: [
      {
        id: 'a',
        label: '+ 9  →  (x + 3)² = 7',
        isCorrect: true,
        feedback:
          'Exact tile — adding 3 × 3 = 9 completes (x + 3)² and keeps the equation balanced at 7.',
      },
      {
        id: 'b',
        label: '+ 6  →  (x + 3)² = 4',
        isCorrect: false,
        feedback:
          'Each side strip has width 3, so the missing corner is 3 × 3, not 6.',
      },
      {
        id: 'c',
        label: '+ 3  →  (x + 3)² = 1',
        isCorrect: false,
        feedback:
          '3 is half of 6, the edge length—square it to get the corner tile area.',
      },
    ],
    lockedPreviewMask: '(x + 3)² = −2 + [ missing tile ]',
    unlockedFinalLine: 'x² + 6x + 9 = 7   →   (x + 3)² = 7',
    unlockedExplanation:
      'You filled the 3 × 3 corner tile visually before solving for x = −3 ± √7.',
  },
];

export const GUARDRAIL_DURATION_MS = 2500;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutExpo(t: number): number {
  const x = clamp01(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeOutBackSoft(t: number): number {
  const x = clamp01(t);
  const c1 = 1.25;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface GuardrailPauseStageProps {
  problem: GuardrailProblem;
  timeMs: number;
  darkMode?: boolean;
  unlocked: boolean;
  unlockAnimMs: number;
  deflectPulseMs: number;
  selectedChoice: GuardrailChoice | null;
  onSelectChoice: (choice: GuardrailChoice) => void;
  onAttemptSpoil: () => void;
}

/**
 * Interactive Guardrail Pause Stage:
 * - 0..960ms: Guided steps stream in alongside animated geometric math visuals
 * - 960..1560ms: Guardrail Threshold Gate catches the answer boundary with cushioned recoil
 * - 1560..2150ms: Visual diagram animates the intuitive "why" while paused
 * - 2150..2500ms: "Your Turn" guardrail prompt settles; student solves or tests deflection
 */
export const GuardrailPauseStage: React.FC<GuardrailPauseStageProps> = ({
  problem,
  timeMs,
  darkMode = false,
  unlocked,
  unlockAnimMs,
  deflectPulseMs,
  selectedChoice,
  onSelectChoice,
  onAttemptSpoil,
}) => {
  const t = Math.max(0, Math.min(GUARDRAIL_DURATION_MS, timeMs));

  const step1T = easeOutExpo((t - 80) / 400);
  const step2T = easeOutExpo((t - 460) / 440);
  const gateSweepT = clamp01((t - 960) / 560);
  const gateCatchT = easeOutBackSoft((t - 980) / 480);
  const visualNudgeT = clamp01((t - 1540) / 680);
  const promptT = easeOutExpo((t - 2040) / 420);

  const unlockT = unlocked ? easeOutExpo(unlockAnimMs / 460) : 0;
  const unlockSealT = unlocked ? clamp01((unlockAnimMs - 260) / 620) : 0;

  // Deflection micro-recoil envelope (0..420ms) when user asks for straight answer
  const deflectEnvelope =
    deflectPulseMs > 0 && deflectPulseMs < 420
      ? Math.sin((deflectPulseMs / 420) * Math.PI * 3) *
        (1 - deflectPulseMs / 420) *
        5
      : 0;

  // Cushion vertical recoil right as the stream hits the guardrail boundary
  const boundaryRecoilY =
    t >= 960 && t <= 1460
      ? Math.sin(((t - 960) / 500) * Math.PI) * 5
      : 0;

  const accent = darkMode ? '#60A5FA' : '#2563EB';
  const ink = darkMode ? '#F8FAFC' : '#0F172A';
  const mutedInk = darkMode ? '#94A3B8' : '#475569';
  const emerald = darkMode ? '#34D399' : '#059669';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Left Column: Step-by-Step Cascade + Guardrail Horizon */}
      <div className="lg:col-span-7 flex flex-col justify-between gap-3.5">
        <div className="space-y-2.5">
          {/* Guided Step 1 */}
          <div
            className="rounded-xl border border-[#E5E7EB] dark:border-white/[0.09] bg-[#F9FAFB] dark:bg-[#0B0E15] px-4 py-3"
            style={{
              opacity: step1T,
              transform: `translateY(${(1 - step1T) * 10}px)`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-tabular text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                Step 01 · {problem.guidedSteps[0].caption}
              </span>
              <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                Guided
              </span>
            </div>
            <p className="mt-1 font-mono-tabular text-sm font-medium text-[#0F172A] dark:text-white">
              {problem.guidedSteps[0].math}
            </p>
          </div>

          {/* Guided Step 2 */}
          <div
            className="rounded-xl border border-[#E5E7EB] dark:border-white/[0.09] bg-[#F9FAFB] dark:bg-[#0B0E15] px-4 py-3"
            style={{
              opacity: step2T,
              transform: `translateY(${(1 - step2T) * 10}px)`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-tabular text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                Step 02 · {problem.guidedSteps[1].caption}
              </span>
              <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                Guided
              </span>
            </div>
            <p className="mt-1 font-mono-tabular text-sm font-medium text-[#0F172A] dark:text-white">
              {problem.guidedSteps[1].math}
            </p>
          </div>

          {/* Guardrail Pause Horizon & Locked/Unlocked Step 3 */}
          <div
            className="relative pt-1"
            style={{
              transform: `translate(${deflectEnvelope.toFixed(2)}px, ${boundaryRecoilY.toFixed(2)}px)`,
            }}
          >
            {/* Guardrail Catch Horizon Beam */}
            <div
              className="relative flex items-center gap-3 py-1.5"
              style={{
                opacity: unlocked ? 1 - unlockT * 0.2 : Math.max(0.15, gateCatchT),
              }}
            >
              <div className="relative flex-1 h-[1.5px] bg-[#E5E7EB] dark:bg-white/[0.1] overflow-hidden rounded-full">
                <div
                  className="absolute inset-y-0 left-0 rounded-full"
                  style={{
                    width: `${gateCatchT * 100}%`,
                    background: unlocked ? emerald : accent,
                  }}
                />
                {gateSweepT > 0 && gateSweepT < 1 && !unlocked && (
                  <div
                    className="absolute inset-y-0 w-16"
                    style={{
                      left: `${gateSweepT * 110 - 15}%`,
                      background:
                        'linear-gradient(90deg, transparent, rgba(255,255,255,0.8), transparent)',
                    }}
                  />
                )}
              </div>

              <span
                className={`font-mono-tabular text-[11px] font-semibold tracking-tight whitespace-nowrap ${
                  unlocked
                    ? 'text-[#059669] dark:text-[#34D399]'
                    : 'text-[#2563EB] dark:text-[#60A5FA]'
                }`}
              >
                {unlocked
                  ? 'Guardrail Unlocked · Earned by You'
                  : 'Guardrail Pause · Answer Held'}
              </span>

              <div className="relative flex-1 h-[1.5px] bg-[#E5E7EB] dark:bg-white/[0.1] overflow-hidden rounded-full">
                <div
                  className="absolute inset-y-0 right-0 rounded-full"
                  style={{
                    width: `${gateCatchT * 100}%`,
                    background: unlocked ? emerald : accent,
                  }}
                />
              </div>
            </div>

            {/* Step 3 Card: Frosted Veil while Paused -> Crisp Solved Card when Unlocked */}
            <div
              className={`mt-1.5 rounded-xl border p-4 transition-colors duration-300 ${
                unlocked
                  ? 'border-[#059669]/40 bg-[#059669]/[0.05] dark:bg-[#34D399]/[0.07]'
                  : deflectPulseMs > 0 && deflectPulseMs < 420
                  ? 'border-[#2563EB] bg-[#2563EB]/[0.06] dark:bg-[#3B82F6]/[0.08]'
                  : 'border-[#E5E7EB] dark:border-white/[0.12] bg-white dark:bg-[#11141C]'
              }`}
              style={{
                opacity: gateCatchT > 0.05 ? gateCatchT : 0,
              }}
            >
              {unlocked ? (
                <div
                  className="flex items-start justify-between gap-4"
                  style={{
                    opacity: unlockT,
                    transform: `translateY(${(1 - unlockT) * 6}px)`,
                  }}
                >
                  <div className="min-w-0 space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] font-medium text-[#059669] dark:text-[#34D399]">
                        <Check className="w-3.5 h-3.5" />
                        <span>Step 03 · Solved by you</span>
                      </span>
                    </div>
                    <div className="relative inline-block max-w-full pb-1.5">
                      <p className="font-mono-tabular text-sm sm:text-base font-semibold text-[#0F172A] dark:text-white">
                        {problem.unlockedFinalLine}
                      </p>
                      <div className="absolute left-0 right-0 bottom-0 h-[2px] rounded-full bg-[#E5E7EB] dark:bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${unlockT * 100}%`,
                            background: `linear-gradient(90deg, ${accent}, ${emerald})`,
                          }}
                        />
                      </div>
                    </div>
                    <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                      {problem.unlockedExplanation}
                    </p>
                  </div>
                  <div className="pt-0.5 shrink-0">
                    <ClassmateMarkSeal
                      progress={unlockSealT}
                      darkMode={darkMode}
                      size={32}
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Blurred final-line preview under frosted optical veil */}
                  <div className="flex items-center justify-between gap-3 rounded-lg bg-[#F9FAFB] dark:bg-white/[0.04] border border-[#E5E7EB] dark:border-white/[0.06] px-3 py-2">
                    <span
                      className="font-mono-tabular text-xs text-[#475569] dark:text-[#94A3B8] select-none"
                      style={{ filter: 'blur(0.6px)' }}
                    >
                      {problem.lockedPreviewMask}
                    </span>
                    <span className="font-mono-tabular text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA] whitespace-nowrap">
                      Paused
                    </span>
                  </div>

                  {/* Interactive "Your Turn" Prompt */}
                  <div
                    className="space-y-2.5"
                    style={{
                      opacity: promptT,
                      transform: `translateY(${(1 - promptT) * 6}px)`,
                    }}
                  >
                    <p className="text-xs sm:text-sm font-medium text-[#0F172A] dark:text-white leading-snug">
                      {problem.guardrailQuestion}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {problem.choices.map((choice) => {
                        const isPicked = selectedChoice?.id === choice.id;
                        return (
                          <button
                            key={choice.id}
                            type="button"
                            onClick={() => onSelectChoice(choice)}
                            className={`px-3 py-2 min-h-[40px] rounded-lg border text-left font-mono-tabular text-xs font-medium transition-colors whitespace-nowrap truncate ${
                              isPicked && !choice.isCorrect
                                ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#2563EB] dark:text-[#60A5FA]'
                                : 'border-[#E5E7EB] dark:border-white/12 bg-[#F9FAFB] dark:bg-[#0E1117] hover:border-[#2563EB]/60 text-[#0F172A] dark:text-white'
                            }`}
                          >
                            {choice.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Feedback line or Guardrail Deflection Test */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      {deflectPulseMs > 0 ? (
                        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Guardrail held — Classmate never spoils the final line. Pick a move above.
                          </span>
                        </p>
                      ) : selectedChoice && !selectedChoice.isCorrect ? (
                        <p className="text-xs text-[#2563EB] dark:text-[#60A5FA] leading-snug">
                          {selectedChoice.feedback}
                        </p>
                      ) : (
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                          {problem.nudgeCaption}
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={onAttemptSpoil}
                        className="text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white underline underline-offset-4 whitespace-nowrap"
                      >
                        Just give me the answer
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Visually Stimulating Live Math/Physics Intuition Diagram */}
      <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] dark:border-white/[0.09] bg-[#F9FAFB] dark:bg-[#0B0E15] p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
            <Sparkles className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" />
            <span>Visual Intuition</span>
          </span>
          <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-[#94A3B8]">
            {unlocked ? 'Complete' : t >= 1540 ? 'Paused · Hint Live' : 'Building'}
          </span>
        </div>

        <div className="my-auto py-3">
          <svg
            viewBox="0 0 320 220"
            className="w-full h-auto max-h-[230px] overflow-visible"
            aria-label={`${problem.title} visual intuition diagram`}
          >
            {problem.diagramKind === 'chain-rule' && (
              <ChainRuleDiagram
                step1T={step1T}
                step2T={step2T}
                nudgeT={visualNudgeT}
                unlockT={unlockT}
                unlocked={unlocked}
                ink={ink}
                mutedInk={mutedInk}
                terracotta={accent}
                emerald={emerald}
              />
            )}

            {problem.diagramKind === 'ramp-force' && (
              <RampForceDiagram
                step1T={step1T}
                step2T={step2T}
                nudgeT={visualNudgeT}
                unlockT={unlockT}
                unlocked={unlocked}
                ink={ink}
                mutedInk={mutedInk}
                terracotta={accent}
                emerald={emerald}
              />
            )}

            {problem.diagramKind === 'complete-square' && (
              <CompleteSquareDiagram
                step1T={step1T}
                step2T={step2T}
                nudgeT={visualNudgeT}
                unlockT={unlockT}
                unlocked={unlocked}
                ink={ink}
                mutedInk={mutedInk}
                terracotta={accent}
                emerald={emerald}
              />
            )}
          </svg>
        </div>

        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] text-center">
          {problem.diagramKind === 'chain-rule' &&
            'Outer exponential holds steady while the inner derivative peels out.'}
          {problem.diagramKind === 'ramp-force' &&
            'Watch the parallel arrow shrink as the ramp test angle nears 0°.'}
          {problem.diagramKind === 'complete-square' &&
            'Two 3·x strips leave a 3 × 3 corner tile waiting for your step.'}
        </p>
      </div>
    </div>
  );
};

interface DiagramProps {
  step1T: number;
  step2T: number;
  nudgeT: number;
  unlockT: number;
  unlocked: boolean;
  ink: string;
  mutedInk: string;
  terracotta: string;
  emerald: string;
}

const ChainRuleDiagram: React.FC<DiagramProps> = ({
  step1T,
  step2T,
  nudgeT,
  unlockT,
  unlocked,
  ink,
  mutedInk,
  terracotta,
  emerald,
}) => {
  // Inner shell peels cleanly rightward to multiply during the guardrail pause
  const peelX = lerp(0, 74, easeOutExpo(nudgeT));
  const centerX = 114;
  const centerY = 108;

  return (
    <g>
      {/* Outer exponential shell */}
      <g opacity={step1T}>
        <circle
          cx={centerX}
          cy={centerY}
          r={64}
          fill="none"
          stroke={ink}
          strokeOpacity={0.22}
          strokeWidth={1.6}
          strokeDasharray="4 4"
        />
        <text
          x={centerX}
          y={centerY - 40}
          textAnchor="middle"
          fill={mutedInk}
          style={{ fontFamily: 'var(--font-mono)', fontSize: '10px' }}
        >
          outer: e^(□)
        </text>
      </g>

      {/* Differentiated outer anchor */}
      <g opacity={step2T}>
        <rect
          x={centerX - 46}
          y={centerY - 18}
          width={92}
          height={36}
          rx={10}
          fill="none"
          stroke={ink}
          strokeOpacity={0.45}
          strokeWidth={1.5}
        />
        <text
          x={centerX}
          y={centerY + 4}
          textAnchor="middle"
          fill={ink}
          style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 500 }}
        >
          e^(x²+3x)
        </text>
      </g>

      {/* Peeling inner derivative node */}
      <g
        opacity={Math.max(step1T * 0.65, nudgeT)}
        transform={`translate(${peelX}, 0)`}
      >
        {/* Connecting multiplication trace once peeled */}
        {nudgeT > 0.15 && (
          <line
            x1={centerX + 46 - peelX}
            y1={centerY}
            x2={centerX + 54}
            y2={centerY}
            stroke={unlocked ? emerald : terracotta}
            strokeWidth={1.5}
            strokeDasharray="3 3"
          />
        )}

        <circle
          cx={centerX + 90}
          cy={centerY}
          r={34}
          fill={unlocked ? emerald : terracotta}
          fillOpacity={0.12}
          stroke={unlocked ? emerald : terracotta}
          strokeWidth={1.8}
          strokeDasharray={unlocked ? undefined : '4 3'}
        />

        <text
          x={centerX + 90}
          y={centerY - 4}
          textAnchor="middle"
          fill={unlocked ? emerald : terracotta}
          style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 600 }}
        >
          {unlocked ? '· (2x + 3)' : '· d/dx(?)'}
        </text>
        <text
          x={centerX + 90}
          y={centerY + 13}
          textAnchor="middle"
          fill={mutedInk}
          style={{ fontFamily: 'var(--font-mono)', fontSize: '9.5px' }}
        >
          {unlocked ? 'unlocked' : 'inner peel'}
        </text>
      </g>

      {/* Extra clarity label */}
      <text
        x={160}
        y={196}
        textAnchor="middle"
        fill={unlocked ? emerald : mutedInk}
        opacity={step2T}
        style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px' }}
      >
        {unlocked
          ? `y' = (2x + 3) · e^(x² + 3x)`
          : nudgeT > 0.2
          ? 'dy/dx = e^(x² + 3x) · [ ? ]'
          : 'holding inner u intact...'}
      </text>
    </g>
  );
};

const RampForceDiagram: React.FC<DiagramProps> = ({
  step1T,
  step2T,
  nudgeT,
  unlocked,
  ink,
  mutedInk,
  terracotta,
  emerald,
}) => {
  // Smoothly sweep test angle during the pause: 30° -> 4° -> 30° so student sees F_parallel -> 0
  const testSweep =
    !unlocked && nudgeT > 0.05 ? Math.sin(nudgeT * Math.PI) : 0;
  const angleDeg = unlocked ? 30 : lerp(30, 4, testSweep);
  const rad = (angleDeg * Math.PI) / 180;

  const baseRightX = 272;
  const baseY = 172;
  const rampLen = 210;
  const topX = baseRightX - Math.cos(rad) * rampLen;
  const topY = baseY - Math.sin(rad) * rampLen;

  // Block midpoint on the slope
  const blockX = lerp(topX, baseRightX, 0.44);
  const blockY = lerp(topY, baseY, 0.44);

  // Gravity straight down (length 68)
  const gLen = 68;
  // Parallel component along ramp: mg * sin(theta)
  const fParLen = gLen * Math.sin(rad) * 1.4;
  const parEndX = blockX + Math.cos(rad) * fParLen;
  const parEndY = blockY + Math.sin(rad) * fParLen;

  return (
    <g opacity={step1T}>
      {/* Ground line */}
      <line
        x1={38}
        y1={baseY}
        x2={284}
        y2={baseY}
        stroke={ink}
        strokeOpacity={0.25}
        strokeWidth={1.5}
      />

      {/* Tilted ramp triangle */}
      <polygon
        points={`${topX},${topY} ${baseRightX},${baseY} ${topX},${baseY}`}
        fill={ink}
        fillOpacity={0.04}
        stroke={ink}
        strokeOpacity={0.5}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />

      {/* Angle readout */}
      <text
        x={baseRightX - 38}
        y={baseY - 10}
        textAnchor="end"
        fill={testSweep > 0.2 ? terracotta : mutedInk}
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '10.5px',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        θ = {angleDeg.toFixed(0)}°
      </text>

      {/* Block seated along slope */}
      <g transform={`translate(${blockX}, ${blockY}) rotate(${angleDeg})`}>
        <rect
          x={-15}
          y={-22}
          width={30}
          height={22}
          rx={4}
          fill={ink}
          fillOpacity={0.12}
          stroke={ink}
          strokeWidth={1.6}
        />
      </g>

      {/* Gravity vector straight down */}
      <g opacity={step1T}>
        <line
          x1={blockX}
          y1={blockY - 10}
          x2={blockX}
          y2={blockY - 10 + gLen}
          stroke={ink}
          strokeOpacity={0.65}
          strokeWidth={1.8}
        />
        <circle cx={blockX} cy={blockY - 10 + gLen} r={2.8} fill={ink} opacity={0.65} />
        <text
          x={blockX - 10}
          y={blockY - 10 + gLen - 4}
          textAnchor="end"
          fill={mutedInk}
          style={{ fontFamily: 'var(--font-mono)', fontSize: '10px' }}
        >
          mg
        </text>
      </g>

      {/* Parallel sliding vector (shrinks to ~0 as ramp flattens!) */}
      <g opacity={step2T}>
        <line
          x1={blockX}
          y1={blockY - 10}
          x2={parEndX}
          y2={parEndY - 10}
          stroke={unlocked ? emerald : terracotta}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        <circle
          cx={parEndX}
          cy={parEndY - 10}
          r={3.5}
          fill={unlocked ? emerald : terracotta}
        />
        <text
          x={parEndX + 8}
          y={parEndY - 6}
          fill={unlocked ? emerald : terracotta}
          style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 600 }}
        >
          {unlocked ? 'mg sin(30°)' : 'F_parallel → ?'}
        </text>
      </g>
    </g>
  );
};

const CompleteSquareDiagram: React.FC<DiagramProps> = ({
  step1T,
  step2T,
  nudgeT,
  unlockT,
  unlocked,
  ink,
  mutedInk,
  terracotta,
  emerald,
}) => {
  const originX = 86;
  const originY = 38;
  const xSize = 96;
  const stripW = 46;
  const slideOffset = lerp(18, 0, step2T);

  return (
    <g opacity={step1T}>
      {/* Main x by x square */}
      <rect
        x={originX}
        y={originY}
        width={xSize}
        height={xSize}
        rx={5}
        fill={ink}
        fillOpacity={0.07}
        stroke={ink}
        strokeOpacity={0.45}
        strokeWidth={1.6}
      />
      <text
        x={originX + xSize / 2}
        y={originY + xSize / 2 + 4}
        textAnchor="middle"
        fill={ink}
        style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 600 }}
      >
        x²
      </text>

      {/* Right 3x strip */}
      <g opacity={step2T} transform={`translate(${slideOffset}, 0)`}>
        <rect
          x={originX + xSize + 4}
          y={originY}
          width={stripW}
          height={xSize}
          rx={5}
          fill={ink}
          fillOpacity={0.05}
          stroke={ink}
          strokeOpacity={0.35}
          strokeWidth={1.4}
        />
        <text
          x={originX + xSize + 4 + stripW / 2}
          y={originY + xSize / 2 + 4}
          textAnchor="middle"
          fill={mutedInk}
          style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}
        >
          3x
        </text>
        <text
          x={originX + xSize + 4 + stripW / 2}
          y={originY - 7}
          textAnchor="middle"
          fill={terracotta}
          opacity={nudgeT}
          style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 600 }}
        >
          3
        </text>
      </g>

      {/* Bottom 3x strip */}
      <g opacity={step2T} transform={`translate(0, ${slideOffset})`}>
        <rect
          x={originX}
          y={originY + xSize + 4}
          width={xSize}
          height={stripW}
          rx={5}
          fill={ink}
          fillOpacity={0.05}
          stroke={ink}
          strokeOpacity={0.35}
          strokeWidth={1.4}
        />
        <text
          x={originX + xSize / 2}
          y={originY + xSize + 4 + stripW / 2 + 4}
          textAnchor="middle"
          fill={mutedInk}
          style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}
        >
          3x
        </text>
        <text
          x={originX - 10}
          y={originY + xSize + 4 + stripW / 2 + 4}
          textAnchor="end"
          fill={terracotta}
          opacity={nudgeT}
          style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 600 }}
        >
          3
        </text>
      </g>

      {/* Missing 3x3 Corner Tile */}
      <g
        opacity={Math.max(nudgeT, unlockT)}
        transform={`scale(${unlocked ? lerp(0.92, 1, unlockT) : 1})`}
        style={{ transformOrigin: `${originX + xSize + 27}px ${originY + xSize + 27}px` }}
      >
        <rect
          x={originX + xSize + 4}
          y={originY + xSize + 4}
          width={stripW}
          height={stripW}
          rx={5}
          fill={unlocked ? emerald : terracotta}
          fillOpacity={unlocked ? 0.16 : 0.08}
          stroke={unlocked ? emerald : terracotta}
          strokeWidth={1.8}
          strokeDasharray={unlocked ? undefined : '4 3'}
        />
        <text
          x={originX + xSize + 4 + stripW / 2}
          y={originY + xSize + 4 + stripW / 2 + 4}
          textAnchor="middle"
          fill={unlocked ? emerald : terracotta}
          style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 600 }}
        >
          {unlocked ? '+9' : '?'}
        </text>
      </g>
    </g>
  );
};
