import React from 'react';

export interface WorksheetLine {
  id: string;
  lineNumber: number;
  text: string;
  /** Optional term inside `text` that gets the surgical pinpoint underline */
  pinpointToken?: string;
  isError?: boolean;
}

export interface OpticalWorksheet {
  id: string;
  subject: string;
  title: string;
  promptQuestion: string;
  lines: WorksheetLine[];
  errorLineIndex: number; // 0-based index into lines
  pinpointDiagnosis: string;
  guardrailHint: string;
  /** Normalized horizontal focus position [0..1] along the error line */
  pinpointXRatio: number;
  pinpointWidthRatio: number;
}

export const OPTICAL_WORKSHEETS: OpticalWorksheet[] = [
  {
    id: 'calculus',
    subject: 'Calculus II',
    title: 'Chain Rule Derivative',
    promptQuestion: 'Find dy/dx for y = e^(x² + 3x)',
    lines: [
      { id: 'c1', lineNumber: 1, text: 'y = e^(x² + 3x)' },
      { id: 'c2', lineNumber: 2, text: 'u = x² + 3x' },
      {
        id: 'c3',
        lineNumber: 3,
        text: 'dy/dx = e^(x² + 3x)',
        pinpointToken: 'e^(x² + 3x)',
        isError: true,
      },
      { id: 'c4', lineNumber: 4, text: 'dy/dx(1) = e^4' },
    ],
    errorLineIndex: 2,
    pinpointDiagnosis: 'Line 3 stopped after the outer exponential.',
    guardrailHint:
      'What happens when you multiply by du/dx for the inner exponent (x² + 3x)?',
    pinpointXRatio: 0.54,
    pinpointWidthRatio: 0.34,
  },
  {
    id: 'physics',
    subject: 'Physics I',
    title: 'Inclined Plane Component',
    promptQuestion: 'Find acceleration down a 30° frictionless ramp',
    lines: [
      { id: 'p1', lineNumber: 1, text: 'm = 4.0 kg,   θ = 30°' },
      { id: 'p2', lineNumber: 2, text: 'Fg = m · g = 39.2 N' },
      {
        id: 'p3',
        lineNumber: 3,
        text: 'F_parallel = m · g · cos(30°)',
        pinpointToken: 'cos(30°)',
        isError: true,
      },
      { id: 'p4', lineNumber: 4, text: 'a = F_parallel / m' },
    ],
    errorLineIndex: 2,
    pinpointDiagnosis: 'Line 3 uses cos(30°) along the ramp axis.',
    guardrailHint:
      'Test θ = 0° (flat ground): should the sliding force along the ramp be m·g or 0?',
    pinpointXRatio: 0.67,
    pinpointWidthRatio: 0.22,
  },
  {
    id: 'chemistry',
    subject: 'Chemistry',
    title: 'Combustion Balancing',
    promptQuestion: 'Balance: C₂H₆ + O₂ → CO₂ + H₂O',
    lines: [
      { id: 'ch1', lineNumber: 1, text: 'C₂H₆ + O₂  →  CO₂ + H₂O' },
      { id: 'ch2', lineNumber: 2, text: 'C: 2 left  →  2 CO₂' },
      { id: 'ch3', lineNumber: 3, text: 'H: 6 left  →  3 H₂O' },
      {
        id: 'ch4',
        lineNumber: 4,
        text: 'O: 7 right  →  7 O₂',
        pinpointToken: '7 O₂',
        isError: true,
      },
    ],
    errorLineIndex: 3,
    pinpointDiagnosis: 'Line 4 counts O₂ as 1 oxygen atom instead of 2.',
    guardrailHint:
      'If 7 O₂ gives 14 oxygen atoms on the left, how can you match 7 atoms—or double the whole equation?',
    pinpointXRatio: 0.62,
    pinpointWidthRatio: 0.16,
  },
];

export const CAMERA_LOCK_DURATION_MS = 1650;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutExpo(t: number): number {
  const x = clamp01(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface CameraOpticalLockStageProps {
  worksheet: OpticalWorksheet;
  timeMs: number;
  darkMode?: boolean;
  liveVideoRef?: React.RefObject<HTMLVideoElement | null>;
  liveCameraActive?: boolean;
  onClickStage?: () => void;
  onRequestHint?: () => void;
  hintRevealed?: boolean;
}

/**
 * High-precision macOS Camera Optical Lock & In-Line Pinpoint stage:
 * - 0..360ms: Viewfinder brackets glide inward from page perimeter to frame problem block
 * - 360..880ms: Single razor-thin optical scan pass inspects lines 1..4 top-to-bottom
 * - 880..1220ms: Brackets snap a tighter millimeter directly around the exact mistake line
 * - 1220..1650ms: Surgical terracotta underline + Classmate Focus Dot draw onto the slipped term
 */
export const CameraOpticalLockStage: React.FC<CameraOpticalLockStageProps> = ({
  worksheet,
  timeMs,
  darkMode = false,
  liveVideoRef,
  liveCameraActive = false,
  onClickStage,
  onRequestHint,
  hintRevealed = false,
}) => {
  const t = Math.max(0, Math.min(CAMERA_LOCK_DURATION_MS, timeMs));

  // Phase 1: Outer brackets glide inward onto problem block (0..360ms)
  const acquireT = easeOutExpo(t / 360);
  // Phase 2: Single optical pass across lines (360..880ms)
  const scanT = clamp01((t - 360) / 520);
  const scanActive = t > 360 && t < 900;
  // Phase 3: Millimeter bracket snap onto exact error line (880..1220ms)
  const lockT = easeOutExpo((t - 880) / 340);
  // Phase 4: Surgical in-line pinpoint underline draw-in & popover (1180..1650ms)
  const pinpointT = easeOutExpo((t - 1180) / 340);
  const cardT = easeOutExpo((t - 1320) / 300);

  // Page coordinate geometry (inside a clean 480x270 paper canvas)
  // Lines sit vertically at y = 66, 108, 150, 192 (42px row pitch)
  const rowPitch = 42;
  const firstRowY = 66;
  const targetRowCenterY = firstRowY + worksheet.errorLineIndex * rowPitch;

  // Frame bounding box interpolates:
  // Wide idle -> Problem block -> Tight single-line optical lock
  const wideBox = { x: 24, y: 20, w: 432, h: 226 };
  const problemBox = { x: 48, y: 38, w: 384, h: 184 };
  const lineBox = {
    x: 56,
    y: targetRowCenterY - 21,
    w: 368,
    h: 42,
  };

  let boxX = lerp(wideBox.x, problemBox.x, acquireT);
  let boxY = lerp(wideBox.y, problemBox.y, acquireT);
  let boxW = lerp(wideBox.w, problemBox.w, acquireT);
  let boxH = lerp(wideBox.h, problemBox.h, acquireT);

  if (t > 880) {
    boxX = lerp(problemBox.x, lineBox.x, lockT);
    boxY = lerp(problemBox.y, lineBox.y, lockT);
    boxW = lerp(problemBox.w, lineBox.w, lockT);
    boxH = lerp(problemBox.h, lineBox.h, lockT);
  }

  const bracketArm = lerp(22, 14, lockT);
  const bracketOpacity = t === 0 ? 0.35 : lerp(0.35, 1, acquireT);

  const scanY = lerp(problemBox.y + 8, problemBox.y + problemBox.h - 8, easeInOutCubic(scanT));

  // Pinpoint coordinates on the error line
  const textAreaLeft = 104;
  const textAreaWidth = 304;
  const tokenCenterX = textAreaLeft + textAreaWidth * worksheet.pinpointXRatio;
  const tokenHalfW = (textAreaWidth * worksheet.pinpointWidthRatio) / 2;
  const underlineStartX = tokenCenterX - tokenHalfW;
  const underlineEndX = tokenCenterX + tokenHalfW;
  const underlineY = targetRowCenterY + 11;

  // Focus blur-to-sharp settle mimicking macOS Continuity Camera autofocus
  const opticalBlur =
    t > 40 && t < 320 ? Math.sin(((t - 40) / 280) * Math.PI) * 1.1 : 0;

  const terracotta = darkMode ? '#E86A42' : '#D85A34';
  const ink = darkMode ? '#F3F4F6' : '#1E2226';

  // Position the macOS inline popover neatly below (or above if line 4) the locked line
  const popoverAbove = worksheet.errorLineIndex >= 3;

  return (
    <div
      onClick={onClickStage}
      className={`relative w-full aspect-[16/9] min-h-[280px] rounded-xl overflow-hidden border border-black/[0.08] dark:border-white/[0.1] select-none ${
        onClickStage ? 'cursor-pointer' : ''
      } ${
        darkMode
          ? 'bg-[#101218]'
          : 'bg-[#FCFBF8]'
      }`}
    >
      {/* Subtle Paper Ruled Lines (or Live Webcam Background) */}
      {liveCameraActive ? (
        <video
          ref={liveVideoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 w-full h-full object-cover opacity-85"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: darkMode
              ? 'linear-gradient(to bottom, transparent 41px, rgba(255,255,255,0.035) 42px)'
              : 'linear-gradient(to bottom, transparent 41px, rgba(30,34,38,0.045) 42px)',
            backgroundSize: '100% 42px',
            backgroundPosition: '0 24px',
          }}
        />
      )}

      {/* Handwritten-feel Notebook Ink Overlay + Optical Vector Layer */}
      <svg
        viewBox="0 0 480 270"
        className="relative z-10 w-full h-full overflow-visible"
        style={{
          filter: opticalBlur > 0.05 ? `blur(${opticalBlur.toFixed(2)}px)` : 'none',
        }}
      >
        <defs>
          <linearGradient id="scanBeamGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={terracotta} stopOpacity="0" />
            <stop offset="85%" stopColor={terracotta} stopOpacity="0.16" />
            <stop offset="100%" stopColor={terracotta} stopOpacity="0.55" />
          </linearGradient>
        </defs>

        {/* Notebook Margin Rule */}
        {!liveCameraActive && (
          <line
            x1={84}
            y1={0}
            x2={84}
            y2={270}
            stroke={terracotta}
            strokeOpacity={0.18}
            strokeWidth={1}
          />
        )}

        {/* Worksheet Lines (hidden if live camera is showing real desk paper) */}
        {!liveCameraActive &&
          worksheet.lines.map((line, idx) => {
            const y = firstRowY + idx * rowPitch;
            const isTarget = idx === worksheet.errorLineIndex;

            // Scan proximity highlight
            const scanDist = scanActive ? Math.abs(scanY - y) : 999;
            const scanGlow = scanDist < 24 ? 1 - scanDist / 24 : 0;

            // Dim non-target lines gently once optical lock narrows onto error line
            const lineOpacity =
              t > 880 && !isTarget ? lerp(1, 0.36, lockT) : 1;

            return (
              <g key={line.id} opacity={lineOpacity}>
                {/* Subtle row highlight when locked */}
                {isTarget && lockT > 0.05 && (
                  <rect
                    x={boxX + 4}
                    y={y - 17}
                    width={boxW - 8}
                    height={34}
                    rx={6}
                    fill={terracotta}
                    opacity={lockT * 0.075}
                  />
                )}

                {/* Line index */}
                <text
                  x={70}
                  y={y + 4}
                  textAnchor="end"
                  fill={isTarget && lockT > 0.5 ? terracotta : ink}
                  opacity={isTarget && lockT > 0.5 ? 0.95 : 0.35}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '10px',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {line.lineNumber}
                </text>

                {/* Handwritten-style problem expression */}
                <text
                  x={textAreaLeft}
                  y={y + 5}
                  fill={ink}
                  opacity={0.86 + scanGlow * 0.14}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '14.5px',
                    fontWeight: isTarget && lockT > 0.4 ? 500 : 400,
                    letterSpacing: '-0.01em',
                  }}
                >
                  {line.text}
                </text>
              </g>
            );
          })}

        {/* Live Camera Crosshair Hint when using real webcam */}
        {liveCameraActive && t === 0 && (
          <text
            x={240}
            y={138}
            textAnchor="middle"
            fill="#FFFFFF"
            opacity={0.75}
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: '12px',
            }}
          >
            Hold a problem inside the frame and trigger Optical Lock
          </text>
        )}

        {/* Phase 2: Single Optical Scan Beam */}
        {scanActive && (
          <g opacity={Math.sin(scanT * Math.PI)}>
            <rect
              x={boxX + 6}
              y={scanY - 24}
              width={boxW - 12}
              height={24}
              fill="url(#scanBeamGrad)"
            />
            <line
              x1={boxX + 4}
              y1={scanY}
              x2={boxX + boxW - 4}
              y2={scanY}
              stroke={terracotta}
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Classmate Logo Viewfinder Brackets (3 corners matching the brand mark!) */}
        <g opacity={bracketOpacity} strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Top-Left Terracotta Bracket (Wake Arc heritage) */}
          <path
            d={`M ${boxX} ${boxY + bracketArm} L ${boxX} ${boxY + 5} Q ${boxX} ${boxY} ${
              boxX + 5
            } ${boxY} L ${boxX + bracketArm} ${boxY}`}
            stroke={terracotta}
            strokeWidth={3}
          />

          {/* Top-Right Charcoal Bracket (Right Corner heritage) */}
          <path
            d={`M ${boxX + boxW - bracketArm} ${boxY} L ${boxX + boxW - 5} ${boxY} Q ${
              boxX + boxW
            } ${boxY} ${boxX + boxW} ${boxY + 5} L ${boxX + boxW} ${boxY + bracketArm}`}
            stroke={ink}
            strokeWidth={3}
          />

          {/* Bottom-Left Charcoal Bracket (Left Cradle heritage) */}
          <path
            d={`M ${boxX} ${boxY + boxH - bracketArm} L ${boxX} ${
              boxY + boxH - 5
            } Q ${boxX} ${boxY + boxH} ${boxX + 5} ${boxY + boxH} L ${
              boxX + bracketArm
            } ${boxY + boxH}`}
            stroke={ink}
            strokeWidth={3}
          />
        </g>

        {/* Phase 4: Surgical In-Line Pinpoint Underline & Focus Dot */}
        {pinpointT > 0.01 && (
          <g>
            {/* Precision underline drawing left-to-right under the exact term */}
            <line
              x1={underlineStartX}
              y1={underlineY}
              x2={lerp(underlineStartX, underlineEndX, pinpointT)}
              y2={underlineY}
              stroke={terracotta}
              strokeWidth={2.4}
              strokeLinecap="round"
            />

            {/* Focus Dot anchor right at the end of the pinpoint */}
            <circle
              cx={lerp(underlineStartX, underlineEndX + 8, pinpointT)}
              cy={underlineY}
              r={3.5 * Math.min(1, pinpointT * 1.4)}
              fill={terracotta}
            />

            {/* Subtle single focus pulse ring on lock */}
            {pinpointT > 0.35 && pinpointT < 0.99 && (
              <circle
                cx={underlineEndX + 8}
                cy={underlineY}
                r={4 + ((pinpointT - 0.35) / 0.65) * 14}
                fill="none"
                stroke={terracotta}
                strokeWidth={1.2}
                opacity={(1 - (pinpointT - 0.35) / 0.65) * 0.55}
              />
            )}
          </g>
        )}
      </svg>

      {/* Native macOS Floating Inline Pinpoint Popover */}
      {cardT > 0.05 && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute right-4 z-20 max-w-[300px] rounded-xl bg-[#14161B]/95 text-[#F4F5F7] backdrop-blur-xl border border-white/[0.14] shadow-[0_14px_34px_rgba(0,0,0,0.3)] p-3.5 transition-all duration-200"
          style={{
            top: popoverAbove ? '14px' : undefined,
            bottom: popoverAbove ? undefined : '14px',
            opacity: cardT,
            transform: `translateY(${(1 - cardT) * (popoverAbove ? -6 : 6)}px)`,
          }}
        >
          <div className="min-w-0 space-y-1.5">
            <p className="font-mono-tabular text-[11px] font-medium text-[#E86A42]">
              Line {worksheet.errorLineIndex + 1} · Pinpoint
            </p>
            <p className="text-xs font-medium text-white leading-snug">
              {worksheet.pinpointDiagnosis}
            </p>
            {hintRevealed ? (
              <p className="text-xs text-white/75 leading-relaxed">
                {worksheet.guardrailHint}
              </p>
            ) : (
              onRequestHint && (
                <button
                  type="button"
                  onClick={onRequestHint}
                  className="text-xs font-medium text-[#E86A42] hover:underline py-0.5"
                >
                  Ask for guided nudge →
                </button>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};
