import {
  ASSEMBLED_CENTER_SWEEP,
  ASSEMBLED_DOT,
  ASSEMBLED_LEFT_CRADLE,
  ASSEMBLED_RIGHT_CORNER,
  ASSEMBLED_WAKE_ARC,
  SplinePath,
} from './logoGeometry';

export const CLASSMATE_VOICE_DURATION_MS = 24000;

export interface VoiceVideoActInfo {
  index: number;
  label: string;
  title: string;
  subtitle: string;
  jumpMs: number;
}

export const VOICE_VIDEO_ACTS: VoiceVideoActInfo[] = [
  {
    index: 0,
    label: '01 · Introduction',
    title: 'Classmate Voice',
    subtitle: 'Think at the speed of speech—designed for clarity.',
    jumpMs: 2400,
  },
  {
    index: 1,
    label: '02 · Live Dictation',
    title: '165 WPM Synthesis',
    subtitle: 'Unfiltered spoken thought refined into structured prose.',
    jumpMs: 10200,
  },
  {
    index: 2,
    label: '03 · Parakeet V2 & V3',
    title: 'Dual Acoustic Architecture',
    subtitle: 'Dedicated Parakeet V2 (English) and Parakeet V3 (25+ languages).',
    jumpMs: 16800,
  },
  {
    index: 3,
    label: '04 · Classmate Voice',
    title: 'Built Into Classmate',
    subtitle: 'Speak naturally. Think clearly. Write 4× faster.',
    jumpMs: 22200,
  },
];

// Composed executive sapphire-slate palette with restrained Classmate accent
const ANTIGRAVITY_SPECTRUM = [
  '#2563EB', // Sapphire
  '#4F46E5', // Indigo
  '#64748B', // Cool Slate
  '#38BDF8', // Ice Cobalt
  '#E86A42', // Classmate Accent
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutExpo(t: number): number {
  const x = clamp01(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeOutQuart(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 4);
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.65;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawAuroraWash(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  innerColor: string,
  outerColor: string
) {
  const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(1, outerColor);
  ctx.save();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function splitCubicSegment(
  p0: { x: number; y: number },
  c1: { x: number; y: number },
  c2: { x: number; y: number },
  p3: { x: number; y: number },
  u: number
) {
  const m = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
    x: a.x + (b.x - a.x) * u,
    y: a.y + (b.y - a.y) * u,
  });
  const p01 = m(p0, c1);
  const p12 = m(c1, c2);
  const p23 = m(c2, p3);
  const p012 = m(p01, p12);
  const p123 = m(p12, p23);
  const p0123 = m(p012, p123);
  return { c1: p01, c2: p012, end: p0123 };
}

function drawSpline(
  ctx: CanvasRenderingContext2D,
  spline: SplinePath,
  color: string,
  width: number,
  progress: number,
  opacity = 1
) {
  const p = clamp01(progress);
  if (p <= 0.005 || opacity <= 0.01) return;

  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(spline.start.x, spline.start.y);

  const totalSegs = spline.segments.length;
  const scaled = p * totalSegs;
  let prev = spline.start;

  for (let i = 0; i < totalSegs; i++) {
    const seg = spline.segments[i];
    if (scaled >= i + 1) {
      ctx.bezierCurveTo(seg.c1.x, seg.c1.y, seg.c2.x, seg.c2.y, seg.end.x, seg.end.y);
      prev = seg.end;
    } else if (scaled > i) {
      const localU = scaled - i;
      const sub = splitCubicSegment(prev, seg.c1, seg.c2, seg.end, localU);
      ctx.bezierCurveTo(sub.c1.x, sub.c1.y, sub.c2.x, sub.c2.y, sub.end.x, sub.end.y);
      break;
    } else {
      break;
    }
  }
  ctx.stroke();
  ctx.restore();
}

function drawClassmateMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  ink: string,
  accent: string,
  opacity = 1,
  reveal = 1
) {
  if (opacity <= 0.01) return;
  const r1 = clamp01(reveal * 1.6);
  const r2 = clamp01((reveal - 0.14) * 1.65);
  const r3 = clamp01((reveal - 0.28) * 1.7);
  const r4 = clamp01((reveal - 0.42) * 1.85);
  const dotPop = easeOutQuart(clamp01((reveal - 0.65) * 3.0));

  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-200, -130);

  drawSpline(ctx, ASSEMBLED_LEFT_CRADLE, ink, 11, r1, 1);
  drawSpline(ctx, ASSEMBLED_CENTER_SWEEP, ink, 11, r2, 1);
  drawSpline(ctx, ASSEMBLED_RIGHT_CORNER, ink, 11, r3, 1);
  drawSpline(ctx, ASSEMBLED_WAKE_ARC, accent, 11, r4, 1);

  if (dotPop > 0.02) {
    ctx.save();
    ctx.globalAlpha *= dotPop;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(ASSEMBLED_DOT.x, ASSEMBLED_DOT.y, 6.4 * (0.25 + 0.75 * dotPop), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Restrained Google Antigravity silk ribbons: architectural, poised, and clean.
 */
function drawAntigravityRibbons(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  energy: number,
  opacity: number,
  centerYOffset = 0
) {
  if (opacity <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= opacity;

  const ribbonConfigs = [
    { amp: 16, freq: 1.65, speed: 0.0018, phase: 0.0, width: 1.55, c1: '#2563EB', c2: '#6366F1', alpha: 0.28 },
    { amp: 12, freq: 2.2, speed: 0.0022, phase: 1.6, width: 1.2, c1: '#64748B', c2: '#2563EB', alpha: 0.24 },
    { amp: 9, freq: 2.7, speed: 0.0016, phase: 3.1, width: 1.0, c1: '#4F46E5', c2: '#94A3B8', alpha: 0.18 },
  ];

  const left = 110;
  const width = W - 220;
  const baseY = H / 2 + centerYOffset;

  ribbonConfigs.forEach((cfg) => {
    const grad = ctx.createLinearGradient(left, baseY, left + width, baseY);
    grad.addColorStop(0, 'rgba(37,99,235,0)');
    grad.addColorStop(0.24, cfg.c1);
    grad.addColorStop(0.76, cfg.c2);
    grad.addColorStop(1, 'rgba(232,106,66,0)');

    ctx.save();
    ctx.globalAlpha *= cfg.alpha;
    ctx.strokeStyle = grad;
    ctx.lineWidth = cfg.width;
    ctx.lineCap = 'round';
    ctx.beginPath();

    const steps = 84;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const envelope = Math.pow(Math.sin(u * Math.PI), 1.75);
      const y =
        baseY +
        Math.sin(u * Math.PI * cfg.freq + t * cfg.speed + cfg.phase) *
          cfg.amp *
          energy *
          envelope;
      const x = left + u * width;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  });

  // 4 subtle luminous nodes gliding gently along the central wave plane
  for (let i = 0; i < 4; i++) {
    const u = ((i / 4 + t * 0.000038) % 0.68) + 0.16;
    const envelope = Math.pow(Math.sin(u * Math.PI), 1.75);
    const px = left + u * width;
    const py =
      baseY +
      Math.sin(u * Math.PI * 1.9 + t * 0.002 + i * 1.3) *
        16 *
        energy *
        envelope;
    const color = ANTIGRAVITY_SPECTRUM[i % ANTIGRAVITY_SPECTRUM.length];
    ctx.save();
    ctx.globalAlpha *= 0.38 * envelope;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px, py, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Sleek Wispr Flow continuous silk soundwave inside the floating voice capsule
 */
function drawSilkVoiceWave(
  ctx: CanvasRenderingContext2D,
  left: number,
  centerY: number,
  width: number,
  timeMs: number,
  amplitude: number
) {
  ctx.save();

  const strands = [
    { c1: '#3B82F6', c2: '#93C5FD', freq: 3.0, speed: 0.0105, phase: 0, alpha: 0.92, lw: 1.9 },
    { c1: '#818CF8', c2: '#3B82F6', freq: 4.2, speed: 0.013, phase: 1.7, alpha: 0.62, lw: 1.35 },
    { c1: '#94A3B8', c2: '#64748B', freq: 2.4, speed: 0.0085, phase: 3.1, alpha: 0.48, lw: 1.1 },
  ];

  strands.forEach((st) => {
    const grad = ctx.createLinearGradient(left, centerY, left + width, centerY);
    grad.addColorStop(0, st.c1);
    grad.addColorStop(1, st.c2);

    ctx.save();
    ctx.globalAlpha *= st.alpha;
    ctx.strokeStyle = grad;
    ctx.lineWidth = st.lw;
    ctx.lineCap = 'round';
    ctx.beginPath();

    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const env = Math.pow(Math.sin(u * Math.PI), 1.4);
      const y =
        centerY +
        Math.sin(u * Math.PI * st.freq + timeMs * st.speed + st.phase) *
          9.5 *
          amplitude *
          env;
      const x = left + u * width;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  });

  ctx.restore();
}

/**
 * Subtle Swiss architectural drafting backdrop: corner optical registration ticks
 * and faint calibrated horizon rules for a keynote presentation aesthetic.
 */
function drawStudioBackdropGrid(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  darkMode: boolean
) {
  ctx.save();
  const ruleColor = darkMode ? 'rgba(255,255,255,0.032)' : 'rgba(15,23,42,0.032)';
  const tickColor = darkMode ? 'rgba(148,163,184,0.2)' : 'rgba(100,116,139,0.22)';

  // Outer optical margin frame
  const mx = 42;
  const my = 32;
  ctx.strokeStyle = ruleColor;
  ctx.lineWidth = 1;
  ctx.strokeRect(mx, my, W - mx * 2, H - my * 2 - 14);

  // Subtle corner registration crosshairs
  const corners = [
    [mx, my],
    [W - mx, my],
    [mx, H - my - 14],
    [W - mx, H - my - 14],
  ];
  ctx.strokeStyle = tickColor;
  ctx.lineWidth = 1;
  corners.forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy);
    ctx.lineTo(cx + 5, cy);
    ctx.moveTo(cx, cy - 5);
    ctx.lineTo(cx, cy + 5);
    ctx.stroke();
  });

  ctx.restore();
}

/**
 * Keynote chapter index & razor-thin progress hairline anchored quietly at bottom edge.
 */
function drawKeynoteFooterTrack(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  durationMs: number,
  actIdx: number,
  muted: string,
  cobalt: string,
  border: string
) {
  const chapterNames = [
    '01 / 04   Voice Capture',
    '02 / 04   Real-Time Synthesis',
    '03 / 04   Dual Acoustic Engine',
    '04 / 04   Classmate Voice',
  ];
  const left = 42;
  const right = W - 42;
  const span = right - left;
  const trackY = H - 20;
  const progress = clamp01(t / durationMs);

  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.font = '500 10.5px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = muted;
  ctx.fillText(chapterNames[actIdx] || chapterNames[0], left, trackY - 7);

  ctx.textAlign = 'right';
  ctx.fillText('Classmate · Design & Strategy Brief', right, trackY - 7);

  // Base hairline track
  ctx.fillStyle = border;
  ctx.fillRect(left, trackY, span, 1.5);

  // Active gradient sweep
  const pGrad = ctx.createLinearGradient(left, trackY, right, trackY);
  pGrad.addColorStop(0, cobalt);
  pGrad.addColorStop(0.6, '#6366F1');
  pGrad.addColorStop(1, '#38BDF8');
  ctx.fillStyle = pGrad;
  ctx.fillRect(left, trackY, span * progress, 1.5);
  ctx.restore();
}

export function getVoiceVideoActIndex(timeMs: number): number {
  if (timeMs < 5200) return 0;
  if (timeMs < 12400) return 1;
  if (timeMs < 19600) return 2;
  return 3;
}

/**
 * Gallery-grade 24.0s 16:9 Keynote Introduction Film for Classmate Voice.
 * Tailored for executive design and strategy reviews with Kolly.ai minimalism,
 * restrained Google Antigravity motion, and Wispr Flow's tactile voice capsule.
 */
export function renderClassmateVoiceFrame(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  rawTimeMs: number,
  darkMode: boolean
) {
  const t = Math.max(0, Math.min(CLASSMATE_VOICE_DURATION_MS, rawTimeMs));
  const W = 960;
  const H = 540;

  // Kolly.ai clean neutral palette (Light: crisp porcelain & pure white cards; Dark: obsidian slate)
  const bg = darkMode ? '#090B10' : '#F9FAFB';
  const sheetBg = darkMode ? '#11141C' : '#FFFFFF';
  const softSurface = darkMode ? '#181C26' : '#F3F4F6';
  const border = darkMode ? 'rgba(255,255,255,0.095)' : 'rgba(15,23,42,0.09)';
  const ink = darkMode ? '#F8FAFC' : '#0F172A';
  const muted = darkMode ? '#94A3B8' : '#64748B';
  const cobalt = darkMode ? '#3B82F6' : '#2563EB';
  const terracotta = darkMode ? '#E86A42' : '#D45731';
  const emerald = darkMode ? '#34D399' : '#059669';

  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  const s = Math.min(canvasWidth / W, canvasHeight / H);
  ctx.translate((canvasWidth - W * s) / 2, (canvasHeight - H * s) / 2);
  ctx.scale(s, s);

  // Subtle top studio directional ambient wash
  const studioGlow = ctx.createLinearGradient(0, 0, 0, H);
  studioGlow.addColorStop(0, darkMode ? 'rgba(37,99,235,0.05)' : 'rgba(255,255,255,0.65)');
  studioGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = studioGlow;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural ambient glow (restrained Antigravity warmth, never noisy)
  drawAuroraWash(
    ctx,
    310 + Math.sin(t * 0.00055) * 28,
    210,
    290,
    darkMode ? 'rgba(37,99,235,0.095)' : 'rgba(37,99,235,0.045)',
    'rgba(37,99,235,0)'
  );
  drawAuroraWash(
    ctx,
    660 + Math.cos(t * 0.0005) * 28,
    320,
    280,
    darkMode ? 'rgba(139,92,246,0.075)' : 'rgba(139,92,246,0.035)',
    'rgba(139,92,246,0)'
  );

  // Swiss architectural registration frame
  drawStudioBackdropGrid(ctx, W, H, darkMode);

  // =========================================================================
  // ACT I (0 .. 5200ms): Keynote Opener + Strategic Thesis + Flow Capsule
  // =========================================================================
  if (t < 5200) {
    const breathIn = easeOutExpo(clamp01(t / 1350));
    const markReveal = easeOutQuart(clamp01((t - 140) / 1080));
    const titleT = easeOutExpo(clamp01((t - 780) / 860));
    const subT = easeOutExpo(clamp01((t - 1240) / 820));
    const capT = easeOutExpo(clamp01((t - 1780) / 760));
    const exitT = easeInOutCubic(clamp01((t - 4680) / 520));
    const alpha = 1 - exitT;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Restrained Antigravity silk ribbons breathing cleanly behind the mark
    drawAntigravityRibbons(
      ctx,
      W,
      H,
      t,
      lerp(1.05, 0.62, titleT),
      breathIn * 0.76,
      lerp(-28, -74, titleT)
    );

    // Subtle horizontal optical axis sweep as the mark locks
    const axisP = easeOutExpo(clamp01((t - 280) / 1100));
    if (axisP > 0.01 && titleT < 0.96) {
      const axisGrad = ctx.createLinearGradient(W / 2 - 220, 0, W / 2 + 220, 0);
      axisGrad.addColorStop(0, 'rgba(37,99,235,0)');
      axisGrad.addColorStop(0.5, darkMode ? 'rgba(96,165,250,0.22)' : 'rgba(37,99,235,0.18)');
      axisGrad.addColorStop(1, 'rgba(37,99,235,0)');
      ctx.save();
      ctx.globalAlpha *= (1 - titleT) * 0.9;
      ctx.strokeStyle = axisGrad;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 220 * axisP, lerp(234, 174, titleT));
      ctx.lineTo(W / 2 + 220 * axisP, lerp(234, 174, titleT));
      ctx.stroke();
      ctx.restore();
    }

    // Single crisp halo ring as the Classmate mark locks
    const ringP = clamp01((t - 340) / 1600);
    if (ringP > 0.01 && ringP < 0.99) {
      const rGrad = ctx.createLinearGradient(W / 2 - 80, 0, W / 2 + 80, 0);
      rGrad.addColorStop(0, cobalt);
      rGrad.addColorStop(0.55, '#8B5CF6');
      rGrad.addColorStop(1, terracotta);
      ctx.save();
      ctx.strokeStyle = rGrad;
      ctx.lineWidth = 1.4;
      ctx.globalAlpha *= (1 - ringP) * 0.36;
      ctx.beginPath();
      ctx.arc(W / 2, lerp(234, 174, titleT), 46 + ringP * 76, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawClassmateMark(
      ctx,
      W / 2,
      lerp(234, 174, titleT),
      lerp(0.84, 0.94, markReveal),
      ink,
      terracotta,
      1,
      markReveal
    );

    // Authoritative solid editorial headline: "Classmate Voice"
    if (titleT > 0.01) {
      ctx.save();
      ctx.globalAlpha *= titleT;
      ctx.textAlign = 'center';
      ctx.font = '700 48px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = ink;
      ctx.fillText('Classmate Voice', W / 2, 276 + (1 - titleT) * 12);
      ctx.restore();
    }

    if (subT > 0.01) {
      ctx.save();
      ctx.globalAlpha *= subT;
      ctx.textAlign = 'center';
      ctx.font = '500 18.5px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = ink;
      ctx.fillText(
        'Think at the speed of speech—write 4× faster.',
        W / 2,
        318 + (1 - subT) * 9
      );

      ctx.font = '400 13.5px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = muted;
      ctx.fillText(
        'Turn spoken reviews, briefs, and strategy into polished prose at 165 WPM.',
        W / 2,
        345 + (1 - subT) * 9
      );
      ctx.restore();
    }

    // Subtle Kolly capability breadth row
    if (capT > 0.01) {
      ctx.save();
      ctx.globalAlpha *= capT * 0.92;
      ctx.textAlign = 'center';
      ctx.font = '500 11.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = cobalt;
      ctx.fillText(
        'Live Synthesis   ·   Filler Removal   ·   Parakeet V2 & V3   ·   25+ Languages',
        W / 2,
        378 + (1 - capT) * 6
      );
      ctx.restore();
    }

    // Wispr Flow Voice Pill: pops out -> enlarges -> holds cleanly -> shrinks small
    if (t > 120 && t < 4420) {
      const expandT = easeOutBack(clamp01((t - 160) / 680));
      const shrinkT = easeInOutCubic(clamp01((t - 2920) / 720));
      const sizeMorph = expandT * (1 - shrinkT * 0.72);
      const pw = lerp(86, 294, sizeMorph);
      const ph = lerp(22, 46, sizeMorph);
      const px = W / 2 - pw / 2;
      const py = 414 + (1 - sizeMorph) * 9;
      const fadeOutPill = 1 - clamp01((t - 3940) / 480);

      ctx.save();
      ctx.globalAlpha *= clamp01((t - 120) / 220) * fadeOutPill;
      if (sizeMorph > 0.35) {
        ctx.shadowColor = 'rgba(37,99,235,0.22)';
        ctx.shadowBlur = 18 * sizeMorph;
      }
      drawRoundedRectPath(ctx, px, py, pw, ph, ph / 2);
      ctx.fillStyle = '#0F131C';
      ctx.fill();
      ctx.shadowColor = 'transparent';

      const pillRim = ctx.createLinearGradient(px, py, px + pw, py);
      pillRim.addColorStop(0, 'rgba(59,130,246,0.55)');
      pillRim.addColorStop(0.5, 'rgba(139,92,246,0.45)');
      pillRim.addColorStop(1, 'rgba(232,106,66,0.55)');
      ctx.strokeStyle = pillRim;
      ctx.lineWidth = 1.15;
      ctx.stroke();

      if (pw > 150) {
        drawSilkVoiceWave(
          ctx,
          px + 24,
          py + ph / 2,
          pw - 48,
          t,
          sizeMorph * 0.88
        );
      } else {
        ctx.fillStyle = cobalt;
        ctx.beginPath();
        ctx.arc(W / 2, py + ph / 2, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // =========================================================================
  // ACT II (5200 .. 12400ms): Live Dictation Showcase — Design Strategy Review
  // =========================================================================
  if (t >= 5200 && t < 12400) {
    const local = t - 5200; // 0 .. 7200ms
    const sheetIn = easeOutExpo(clamp01(local / 640));
    const exitT = easeInOutCubic(clamp01((local - 6640) / 560));
    const alpha = 1 - exitT;

    ctx.save();
    ctx.globalAlpha = alpha;

    drawAntigravityRibbons(ctx, W, H, t, 0.38, sheetIn * 0.28, 118);

    // Executive Design Review brief (500ms .. 4750ms -> 2+ full seconds of reading dwell)
    const lines = [
      'We aligned on three design priorities: cutting',
      'dictation latency below ninety milliseconds and',
      'shipping unified voice briefs across every studio.',
    ];
    const fullText = lines.join('\n');
    const typeProgress = clamp01((local - 500) / 4250);
    const charsFloat = typeProgress * fullText.length;
    const charsVisible = Math.floor(charsFloat);
    const typedSlice = fullText.slice(0, charsVisible);
    const typedLines = typedSlice.split('\n');

    // Wispr Flow Voice Pill timing
    const popGrow = easeOutBack(clamp01((local - 140) / 580));
    const tuckShrink = easeInOutCubic(clamp01((local - 6140) / 480));
    const pillOpen = clamp01(popGrow * (1 - tuckShrink));

    const dockW = lerp(92, 376, pillOpen);
    const dockH = lerp(26, 52, pillOpen);
    const dockX = W / 2 - dockW / 2;
    const dockY = lerp(444, 422, pillOpen);

    // Flagship Kolly.ai Editorial Sheet
    const docX = 100;
    const docY = 38 + (1 - sheetIn) * 12;
    const docW = 760;
    const docH = 350;

    // Subtle rising acoustic energy bridge connecting Voice Capsule -> Note Card
    if (pillOpen > 0.25) {
      const bridgeTop = docY + docH;
      const bridgeBottom = dockY;
      const bridgeAlpha = clamp01((pillOpen - 0.25) / 0.5) * sheetIn;

      const beamGrad = ctx.createLinearGradient(W / 2, bridgeBottom, W / 2, bridgeTop);
      beamGrad.addColorStop(0, 'rgba(37,99,235,0.42)');
      beamGrad.addColorStop(0.55, 'rgba(99,102,241,0.22)');
      beamGrad.addColorStop(1, 'rgba(56,189,248,0)');

      ctx.save();
      ctx.globalAlpha *= bridgeAlpha;
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(W / 2, bridgeBottom);
      ctx.lineTo(W / 2, bridgeTop);
      ctx.stroke();

      for (let pIdx = 0; pIdx < 3; pIdx++) {
        const cycle = (t * 0.0012 + pIdx / 3) % 1;
        const py = lerp(bridgeBottom - 4, bridgeTop + 2, cycle);
        const pAlpha = Math.sin(cycle * Math.PI) * 0.85;
        ctx.save();
        ctx.globalAlpha *= pAlpha;
        ctx.fillStyle = pIdx === 1 ? '#818CF8' : '#38BDF8';
        ctx.beginPath();
        ctx.arc(W / 2 + Math.sin(cycle * Math.PI * 2 + pIdx) * 3, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha *= sheetIn;
    ctx.shadowColor = darkMode
      ? 'rgba(0,0,0,0.48)'
      : 'rgba(15,23,42,0.075)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    drawRoundedRectPath(ctx, docX, docY, docW, docH, 14);
    ctx.fillStyle = sheetBg;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Subtle specular top glass highlight & 2px spectrum sweep inside card border
    ctx.save();
    drawRoundedRectPath(ctx, docX, docY, docW, docH, 14);
    ctx.clip();
    const topSweep = easeOutExpo(clamp01((local - 100) / 900));
    const topBarGrad = ctx.createLinearGradient(docX, docY, docX + docW, docY);
    topBarGrad.addColorStop(0, cobalt);
    topBarGrad.addColorStop(0.55, '#6366F1');
    topBarGrad.addColorStop(1, '#38BDF8');
    ctx.fillStyle = topBarGrad;
    ctx.fillRect(docX, docY, docW * topSweep, 2.2);
    ctx.restore();

    // Header row: Design Strategy Review + live acoustic equalizer bars
    ctx.font = '500 12.5px "DM Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = muted;
    ctx.fillText('Design Strategy Review · Voice Brief', docX + 34, docY + 34);

    const liveStatusText = 'Live Dictation · 165 WPM';
    ctx.font = '600 12px "IBM Plex Mono", monospace';
    const liveStatusW = ctx.measureText(liveStatusText).width;
    const eqStartX = docX + docW - 34 - liveStatusW - 26;
    const isActivelyStreaming = typeProgress > 0.01 && typeProgress < 0.995;
    for (let b = 0; b < 4; b++) {
      const barH = isActivelyStreaming
        ? 4 + 9 * Math.abs(Math.sin(t * 0.014 + b * 1.15))
        : 4;
      const bx = eqStartX + b * 4.5;
      ctx.fillStyle = isActivelyStreaming ? cobalt : muted;
      drawRoundedRectPath(ctx, bx, docY + 30 - barH / 2, 2.2, barH, 1.1);
      ctx.fill();
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = cobalt;
    ctx.fillText(liveStatusText, docX + docW - 34, docY + 34);

    ctx.strokeStyle = border;
    ctx.beginPath();
    ctx.moveTo(docX + 34, docY + 49);
    ctx.lineTo(docX + docW - 34, docY + 49);
    ctx.stroke();

    // Spoken Acoustic Context Strip with live visual filler-cleanup cue
    const cueOpacity = clamp01((local - 220) / 520);
    const fillerFade = easeOutExpo(clamp01((local - 1350) / 560));
    ctx.save();
    ctx.globalAlpha *= cueOpacity;
    drawRoundedRectPath(ctx, docX + 34, docY + 59, docW - 68, 30, 8);
    ctx.fillStyle = softSurface;
    ctx.fill();

    ctx.font = '500 11.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = cobalt;
    ctx.fillText('Spoken', docX + 46, docY + 78);

    const rawFiller = '“Um, yeah—';
    const rawCore = 'let’s align on three design priorities, get latency under ninety ms, and unify studio briefs…”';
    ctx.font = '400 12px "DM Sans", system-ui, sans-serif';
    const fillerW = ctx.measureText(rawFiller).width;

    // Show "Um, yeah—" subtly dim + strike cleanly to demonstrate automatic filler pruning
    ctx.save();
    ctx.globalAlpha *= 1 - fillerFade * 0.55;
    ctx.fillStyle = muted;
    ctx.fillText(rawFiller, docX + 104, docY + 78);
    if (fillerFade > 0.05) {
      ctx.strokeStyle = terracotta;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(docX + 109, docY + 74);
      ctx.lineTo(docX + 104 + fillerW * fillerFade, docY + 74);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = muted;
    ctx.fillText(rawCore, docX + 104 + fillerW, docY + 78);
    ctx.restore();

    // Key structured phrase highlights
    const line1Text = lines[0];
    const line2Text = lines[1];
    const line2Done = charsVisible >= line1Text.length + 1 + line2Text.length - 4;
    const line3Done = charsVisible >= fullText.length - 1;

    ctx.font = '600 20.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';

    if (line2Done) {
      const hl1Progress = easeOutExpo(clamp01((typeProgress - 0.56) / 0.14));
      const prefixW = ctx.measureText('dictation latency ').width;
      const phraseW = ctx.measureText('below ninety milliseconds').width;
      const ux = docX + 34 + prefixW;
      const uy = docY + 172;
      const uGrad = ctx.createLinearGradient(ux, uy, ux + phraseW, uy);
      uGrad.addColorStop(0, cobalt);
      uGrad.addColorStop(1, '#38BDF8');
      ctx.save();
      ctx.fillStyle = darkMode ? 'rgba(59,130,246,0.12)' : 'rgba(37,99,235,0.08)';
      drawRoundedRectPath(ctx, ux - 4, uy - 21, (phraseW + 8) * hl1Progress, 25, 5);
      ctx.fill();
      ctx.fillStyle = uGrad;
      ctx.fillRect(ux, uy + 2, phraseW * hl1Progress, 2);
      ctx.restore();
    }

    if (line3Done) {
      const hl2Progress = easeOutExpo(clamp01((typeProgress - 0.86) / 0.14));
      const prefixW = ctx.measureText('shipping unified voice briefs across ').width;
      const phraseW = ctx.measureText('every studio').width;
      const ux = docX + 34 + prefixW;
      const uy = docY + 211;
      const uGrad2 = ctx.createLinearGradient(ux, uy, ux + phraseW, uy);
      uGrad2.addColorStop(0, '#6366F1');
      uGrad2.addColorStop(1, emerald);
      ctx.save();
      ctx.fillStyle = darkMode ? 'rgba(52,211,153,0.1)' : 'rgba(5,150,105,0.07)';
      drawRoundedRectPath(ctx, ux - 4, uy - 21, (phraseW + 8) * hl2Progress, 25, 5);
      ctx.fill();
      ctx.fillStyle = uGrad2;
      ctx.fillRect(ux, uy + 2, phraseW * hl2Progress, 2);
      ctx.restore();
    }

    // Kinetic word-by-word typed text rendering
    typedLines.forEach((lineStr, lineIdx) => {
      const ly = docY + 129 + lineIdx * 39;
      const isActiveLine = lineIdx === typedLines.length - 1;

      if (!isActiveLine || lineStr.length === 0) {
        ctx.fillStyle = ink;
        ctx.fillText(lineStr, docX + 34, ly);
      } else {
        const lastSpace = lineStr.lastIndexOf(' ');
        const settledPart = lastSpace > 0 ? lineStr.slice(0, lastSpace + 1) : '';
        const freshWord = lastSpace > 0 ? lineStr.slice(lastSpace + 1) : lineStr;

        ctx.fillStyle = ink;
        if (settledPart) {
          ctx.fillText(settledPart, docX + 34, ly);
        }
        const settledW = settledPart ? ctx.measureText(settledPart).width : 0;
        const wordBloom = clamp01(1 - (charsFloat % 4) / 4);
        ctx.save();
        ctx.fillStyle = typeProgress < 0.99 && wordBloom > 0.22 ? cobalt : ink;
        ctx.fillText(freshWord, docX + 34 + settledW, ly + wordBloom * 1.4);
        ctx.restore();

        const textWidth = ctx.measureText(lineStr).width;
        const cxCaret = docX + 37 + textWidth;
        const caretGrad = ctx.createLinearGradient(cxCaret, ly - 20, cxCaret, ly + 5);
        caretGrad.addColorStop(0, cobalt);
        caretGrad.addColorStop(0.55, '#6366F1');
        caretGrad.addColorStop(1, '#38BDF8');

        ctx.save();
        ctx.shadowColor = 'rgba(37,99,235,0.45)';
        ctx.shadowBlur = 8;
        ctx.fillStyle = caretGrad;
        drawRoundedRectPath(ctx, cxCaret, ly - 19, 2.5, 24, 1.25);
        ctx.fill();
        ctx.restore();
      }
    });

    // Editorial capability telemetry strip
    const capItems = [
      { label: 'Filler words removed', delay: 1900, color: emerald },
      { label: 'Punctuation locked', delay: 3100, color: cobalt },
      { label: 'Executive brief ready', delay: 4250, color: '#6366F1' },
    ];
    ctx.save();
    const stripY = docY + 245;
    capItems.forEach((item, idx) => {
      const reveal = easeOutExpo(clamp01((local - item.delay) / 460));
      if (reveal <= 0.01) return;
      const ix = docX + 34 + idx * 224;
      ctx.save();
      ctx.globalAlpha *= reveal;
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.arc(ix + 4, stripY - 4, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '500 11.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = muted;
      ctx.fillText(item.label, ix + 13, stripY);
      ctx.restore();
    });
    ctx.restore();

    // Live Dual Velocity Bar Footer
    const footerTop = docY + 266;
    ctx.strokeStyle = border;
    ctx.beginPath();
    ctx.moveTo(docX + 34, footerTop);
    ctx.lineTo(docX + docW - 34, footerTop);
    ctx.stroke();

    const barStart = docX + 184;
    const barMaxW = 368;

    const voiceBarFill = clamp01(0.12 + easeOutExpo(typeProgress) * 0.88);
    const currentWpm = Math.round(lerp(42, 165, easeOutExpo(typeProgress)));
    const row1Y = footerTop + 26;

    ctx.font = '600 12.5px "DM Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = ink;
    ctx.fillText('Classmate Voice', docX + 34, row1Y + 4);

    drawRoundedRectPath(ctx, barStart, row1Y - 3, barMaxW, 6, 3);
    ctx.fillStyle = softSurface;
    ctx.fill();

    const voiceGrad = ctx.createLinearGradient(barStart, row1Y, barStart + barMaxW, row1Y);
    voiceGrad.addColorStop(0, cobalt);
    voiceGrad.addColorStop(0.6, '#6366F1');
    voiceGrad.addColorStop(1, '#38BDF8');
    drawRoundedRectPath(ctx, barStart, row1Y - 3, Math.max(12, barMaxW * voiceBarFill), 6, 3);
    ctx.fillStyle = voiceGrad;
    ctx.fill();

    if (typeProgress > 0.02) {
      const tipX = barStart + barMaxW * voiceBarFill;
      ctx.save();
      ctx.fillStyle = '#38BDF8';
      ctx.shadowColor = 'rgba(56,189,248,0.65)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(tipX, row1Y, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.font = '600 12px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = cobalt;
    ctx.fillText(`${currentWpm} wpm · 3.9× faster`, docX + docW - 34, row1Y + 4);

    const row2Y = footerTop + 53;
    const kbBarFill = clamp01(0.08 + typeProgress * 0.17);

    ctx.font = '400 12px "DM Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = muted;
    ctx.fillText('Keyboard typing', docX + 34, row2Y + 4);

    drawRoundedRectPath(ctx, barStart, row2Y - 2.5, barMaxW, 5, 2.5);
    ctx.fillStyle = softSurface;
    ctx.fill();

    drawRoundedRectPath(ctx, barStart, row2Y - 2.5, barMaxW * kbBarFill, 5, 2.5);
    ctx.fillStyle = darkMode ? 'rgba(148,163,184,0.35)' : '#CBD5E1';
    ctx.fill();

    ctx.font = '500 11.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = muted;
    ctx.fillText('42 wpm', docX + docW - 34, row2Y + 4);

    ctx.restore();

    // Wispr Flow Voice Pill
    ctx.save();
    ctx.globalAlpha *= clamp01(local / 220);

    if (pillOpen > 0.2) {
      const auraGrad = ctx.createLinearGradient(dockX, dockY, dockX + dockW, dockY);
      auraGrad.addColorStop(0, 'rgba(37,99,235,0.34)');
      auraGrad.addColorStop(0.5, 'rgba(99,102,241,0.28)');
      auraGrad.addColorStop(1, 'rgba(56,189,248,0.32)');
      ctx.save();
      ctx.globalAlpha *= pillOpen * 0.65;
      ctx.strokeStyle = auraGrad;
      ctx.lineWidth = 5.5 * pillOpen;
      drawRoundedRectPath(ctx, dockX - 2, dockY - 2, dockW + 4, dockH + 4, (dockH + 4) / 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.shadowColor = darkMode
      ? 'rgba(0,0,0,0.52)'
      : 'rgba(15,23,42,0.18)';
    ctx.shadowBlur = lerp(8, 24, pillOpen);
    ctx.shadowOffsetY = lerp(3, 8, pillOpen);
    drawRoundedRectPath(ctx, dockX, dockY, dockW, dockH, dockH / 2);
    ctx.fillStyle = '#0D1017';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle =
      pillOpen > 0.3 ? 'rgba(96,165,250,0.45)' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    if (pillOpen > 0.28) {
      ctx.save();
      ctx.globalAlpha *= clamp01((pillOpen - 0.28) / 0.45);
      drawClassmateMark(
        ctx,
        dockX + 28,
        dockY + dockH / 2,
        0.24 * lerp(0.7, 1, pillOpen),
        '#F8FAFC',
        '#E86A42',
        1,
        1
      );

      const speechBurst =
        0.82 + 0.38 * Math.sin(t * 0.014) * Math.cos(t * 0.006);
      const waveAmp =
        typeProgress > 0.01 && typeProgress < 0.99 ? speechBurst : 0.44;
      drawSilkVoiceWave(
        ctx,
        dockX + 58,
        dockY + dockH / 2,
        dockW - 172,
        t,
        waveAmp * pillOpen
      );

      ctx.font = '500 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(248,250,252,0.92)';
      ctx.fillText(
        typeProgress >= 0.99 ? 'Formatted' : 'Listening',
        dockX + dockW - 24,
        dockY + dockH / 2 + 4
      );
      ctx.restore();
    } else {
      ctx.fillStyle = cobalt;
      ctx.beginPath();
      ctx.arc(W / 2 - 12, dockY + dockH / 2, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(248,250,252,0.62)';
      ctx.beginPath();
      ctx.arc(W / 2, dockY + dockH / 2, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = terracotta;
      ctx.beginPath();
      ctx.arc(W / 2 + 12, dockY + dockH / 2, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  // =========================================================================
  // ACT III (12400 .. 19600ms): Animated Parakeet V2 & V3 Dual Architecture
  // =========================================================================
  if (t >= 12400 && t < 19600) {
    const local = t - 12400; // 0 .. 7200ms
    const headerIn = easeOutExpo(clamp01(local / 560));
    const exitT = easeInOutCubic(clamp01((local - 6640) / 560));
    const alpha = 1 - exitT;

    ctx.save();
    ctx.globalAlpha = alpha;

    ctx.save();
    ctx.globalAlpha *= headerIn;
    ctx.textAlign = 'center';
    ctx.font = '500 12.5px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = cobalt;
    ctx.fillText('Dual Acoustic Architecture', W / 2, 56);

    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = ink;
    ctx.fillText(
      'Parakeet V2 for English · Parakeet V3 for 25+ languages',
      W / 2,
      86
    );
    ctx.restore();

    // Stage 3A (local 0 .. 2350ms): Built-in Parakeet Engine initializing + branching out
    if (local < 2350) {
      const cardIn = easeOutExpo(clamp01(local / 500));
      const fade3A = local > 1950 ? 1 - easeInOutCubic((local - 1950) / 400) : 1;
      const dlProgress = easeOutExpo(clamp01((local - 180) / 1450));
      const splitOut = easeOutExpo(clamp01((local - 1650) / 620));

      const cw = 486;
      const ch = 256;
      const cx = W / 2 - cw / 2;
      const cy = 136 + (1 - cardIn) * 10;

      if (splitOut > 0.01) {
        ctx.save();
        ctx.globalAlpha *= splitOut * fade3A;
        const leftEnd = lerp(W / 2, 286, splitOut);
        const rightEnd = lerp(W / 2, 674, splitOut);

        const branchGradL = ctx.createLinearGradient(W / 2, 264, leftEnd, 264);
        branchGradL.addColorStop(0, cobalt);
        branchGradL.addColorStop(1, '#38BDF8');
        ctx.strokeStyle = branchGradL;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(W / 2, 264);
        ctx.lineTo(leftEnd, 264);
        ctx.stroke();

        const branchGradR = ctx.createLinearGradient(W / 2, 264, rightEnd, 264);
        branchGradR.addColorStop(0, '#6366F1');
        branchGradR.addColorStop(1, '#38BDF8');
        ctx.strokeStyle = branchGradR;
        ctx.beginPath();
        ctx.moveTo(W / 2, 264);
        ctx.lineTo(rightEnd, 264);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha *= cardIn * fade3A;
      ctx.shadowColor = darkMode
        ? 'rgba(0,0,0,0.44)'
        : 'rgba(15,23,42,0.065)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 10;
      drawRoundedRectPath(ctx, cx, cy, cw, ch, 14);
      ctx.fillStyle = sheetBg;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.save();
      drawRoundedRectPath(ctx, cx, cy, cw, ch, 14);
      ctx.clip();
      const topGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy);
      topGrad.addColorStop(0, cobalt);
      topGrad.addColorStop(0.6, '#6366F1');
      topGrad.addColorStop(1, '#38BDF8');
      ctx.fillStyle = topGrad;
      ctx.fillRect(cx, cy, cw, 2.2);
      ctx.restore();

      const ringCx = W / 2;
      const ringCy = cy + 92;
      const ringR = 38;

      ctx.beginPath();
      ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = softSurface;
      ctx.lineWidth = 3.8;
      ctx.stroke();

      ctx.save();
      ctx.translate(ringCx, ringCy);
      ctx.rotate(t * 0.0022);
      ctx.beginPath();
      ctx.arc(0, 0, ringR - 7, 0, Math.PI * 1.15);
      ctx.strokeStyle = darkMode ? 'rgba(99,102,241,0.48)' : 'rgba(37,99,235,0.32)';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();

      const startAng = -Math.PI / 2;
      const endAng = startAng + Math.max(0.06, dlProgress) * Math.PI * 2;
      const arcGrad = ctx.createLinearGradient(ringCx - ringR, ringCy - ringR, ringCx + ringR, ringCy + ringR);
      arcGrad.addColorStop(0, cobalt);
      arcGrad.addColorStop(0.6, '#6366F1');
      arcGrad.addColorStop(1, dlProgress >= 0.98 ? emerald : '#38BDF8');

      ctx.beginPath();
      ctx.arc(ringCx, ringCy, ringR, startAng, endAng);
      ctx.strokeStyle = arcGrad;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.font = '600 13.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = dlProgress >= 0.98 ? emerald : ink;
      ctx.fillText(`${Math.round(dlProgress * 100)}%`, ringCx, ringCy + 5);

      ctx.font = '600 18.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = ink;
      ctx.fillText(
        dlProgress >= 0.98
          ? 'Parakeet dual core ready'
          : dlProgress < 0.45
          ? 'Initializing Parakeet core…'
          : 'Calibrating acoustic models…',
        W / 2,
        cy + 164
      );

      ctx.font = '400 13px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = muted;
      ctx.fillText(
        'Built directly into Classmate—zero external setup required.',
        W / 2,
        cy + 188
      );

      const barX = cx + 64;
      const barY = cy + 214;
      const barW = cw - 128;
      const barH = 5;
      drawRoundedRectPath(ctx, barX, barY, barW, barH, 2.5);
      ctx.fillStyle = softSurface;
      ctx.fill();

      const fillW = Math.max(12, barW * dlProgress);
      const barGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
      barGrad.addColorStop(0, cobalt);
      barGrad.addColorStop(0.6, '#6366F1');
      barGrad.addColorStop(1, dlProgress >= 0.98 ? emerald : '#38BDF8');
      drawRoundedRectPath(ctx, barX, barY, fillW, barH, 2.5);
      ctx.fillStyle = barGrad;
      ctx.fill();

      ctx.restore();
    }

    // Stage 3B (local 2050 .. 7200ms): Unhurried Parakeet V2 & V3 Dual-Engine Showcase
    if (local >= 2050) {
      const subT = local - 2050; // 0 .. 5150ms
      const splitIn = easeOutExpo(clamp01(subT / 560));
      const card1In = easeOutExpo(clamp01(subT / 520));
      const card2In = easeOutExpo(clamp01((subT - 160) / 540));

      const cardW = 352;
      const cardH = 270;
      const leftX = 110;
      const rightX = 498;
      const card1CenterX = leftX + cardW / 2;
      const card2CenterX = rightX + cardW / 2;
      const cyCard1 = 162 + (1 - card1In) * 14;
      const cyCard2 = 162 + (1 - card2In) * 14;

      // Central Classmate Signal Hub + Animated Dual Bus Routing into V2 & V3
      const busT = easeOutExpo(clamp01((subT - 140) / 680));
      ctx.save();
      ctx.globalAlpha *= splitIn;

      const hubY = 116;
      ctx.fillStyle = cobalt;
      ctx.beginPath();
      ctx.arc(W / 2, hubY, 4.5, 0, Math.PI * 2);
      ctx.fill();

      const drawBusPath = (targetX: number, targetY: number, colorStart: string, colorEnd: string, phaseShift: number) => {
        const curX = lerp(W / 2, targetX, busT);
        const curY = lerp(hubY, targetY, busT);

        const grad = ctx.createLinearGradient(W / 2, hubY, targetX, targetY);
        grad.addColorStop(0, colorStart);
        grad.addColorStop(1, colorEnd);

        ctx.save();
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.globalAlpha *= 0.55;
        ctx.beginPath();
        ctx.moveTo(W / 2, hubY);
        ctx.bezierCurveTo(
          W / 2,
          hubY + 26,
          curX,
          hubY + 12,
          curX,
          curY
        );
        ctx.stroke();
        ctx.restore();

        if (busT > 0.7) {
          const u = (t * 0.00095 + phaseShift) % 1;
          const mu = 1 - u;
          const p0 = { x: W / 2, y: hubY };
          const p1 = { x: W / 2, y: hubY + 26 };
          const p2 = { x: targetX, y: hubY + 12 };
          const p3 = { x: targetX, y: targetY };
          const px =
            mu * mu * mu * p0.x +
            3 * mu * mu * u * p1.x +
            3 * mu * u * u * p2.x +
            u * u * u * p3.x;
          const py =
            mu * mu * mu * p0.y +
            3 * mu * mu * u * p1.y +
            3 * mu * u * u * p2.y +
            u * u * u * p3.y;

          ctx.save();
          ctx.globalAlpha *= Math.sin(u * Math.PI) * 0.95;
          ctx.fillStyle = colorEnd;
          ctx.shadowColor = colorEnd;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(px, py, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      };

      drawBusPath(card1CenterX, cyCard1, cobalt, '#38BDF8', 0);
      drawBusPath(card2CenterX, cyCard2, '#6366F1', '#818CF8', 0.5);
      ctx.restore();

      // =====================================================================
      // LEFT CARD: Parakeet V2 (English Precision + Live Stream + Latency Lock)
      // =====================================================================
      ctx.save();
      ctx.globalAlpha *= card1In;
      ctx.shadowColor = darkMode
        ? 'rgba(0,0,0,0.46)'
        : 'rgba(15,23,42,0.07)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 10;
      drawRoundedRectPath(ctx, leftX, cyCard1, cardW, cardH, 14);
      ctx.fillStyle = sheetBg;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.save();
      drawRoundedRectPath(ctx, leftX, cyCard1, cardW, cardH, 14);
      ctx.clip();
      const v2TopSweep = easeOutExpo(clamp01((subT - 200) / 760));
      const v2TopGrad = ctx.createLinearGradient(leftX, cyCard1, leftX + cardW, cyCard1);
      v2TopGrad.addColorStop(0, cobalt);
      v2TopGrad.addColorStop(1, '#38BDF8');
      ctx.fillStyle = v2TopGrad;
      ctx.fillRect(leftX, cyCard1, cardW * v2TopSweep, 2.4);

      const sheen1 = clamp01((subT - 400) / 1200);
      if (sheen1 > 0.01 && sheen1 < 0.99) {
        const sx = lerp(leftX - 140, leftX + cardW + 140, sheen1);
        const sGrad = ctx.createLinearGradient(sx - 60, cyCard1, sx + 60, cyCard1 + cardH);
        sGrad.addColorStop(0, 'rgba(255,255,255,0)');
        sGrad.addColorStop(0.5, darkMode ? 'rgba(96,165,250,0.08)' : 'rgba(37,99,235,0.06)');
        sGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sGrad;
        ctx.fillRect(leftX, cyCard1, cardW, cardH);
      }
      ctx.restore();

      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = cobalt;
      ctx.fillText('ENGINE 01 · ENGLISH', leftX + 26, cyCard1 + 33);

      // Live telemetry beacon dot in top-right corner of V2 card
      const beaconPulse = 0.45 + 0.55 * Math.sin(t * 0.006);
      ctx.save();
      ctx.globalAlpha *= beaconPulse;
      ctx.fillStyle = emerald;
      ctx.beginPath();
      ctx.arc(leftX + cardW - 32, cyCard1 + 30, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = ink;
      ctx.fillText('Parakeet V2', leftX + 26, cyCard1 + 65);

      ctx.font = '400 13px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = muted;
      ctx.fillText('Engineered for rapid English meetings,', leftX + 26, cyCard1 + 93);
      ctx.fillText('technical terminology, and clean prose.', leftX + 26, cyCard1 + 112);

      // Live Animated English Acoustic Telemetry Panel inside V2 card
      const v2BoxX = leftX + 26;
      const v2BoxY = cyCard1 + 131;
      const v2BoxW = cardW - 52;
      const v2BoxH = 76;
      drawRoundedRectPath(ctx, v2BoxX, v2BoxY, v2BoxW, v2BoxH, 10);
      ctx.fillStyle = softSurface;
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Subtle vertical reference ticks behind the waveform
      ctx.save();
      ctx.strokeStyle = darkMode ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.05)';
      ctx.lineWidth = 1;
      for (let g = 1; g <= 5; g++) {
        const gx = v2BoxX + (v2BoxW / 6) * g;
        ctx.beginPath();
        ctx.moveTo(gx, v2BoxY + 8);
        ctx.lineTo(gx, v2BoxY + 40);
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      const waveGradV2 = ctx.createLinearGradient(v2BoxX + 14, v2BoxY, v2BoxX + v2BoxW - 14, v2BoxY);
      waveGradV2.addColorStop(0, cobalt);
      waveGradV2.addColorStop(0.6, '#6366F1');
      waveGradV2.addColorStop(1, '#38BDF8');
      ctx.strokeStyle = waveGradV2;
      ctx.lineWidth = 1.75;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const wLeft = v2BoxX + 14;
      const wSpan = v2BoxW - 28;
      const wMidY = v2BoxY + 25;
      for (let i = 0; i <= 42; i++) {
        const u = i / 42;
        const env = Math.pow(Math.sin(u * Math.PI), 1.3);
        const y =
          wMidY +
          (Math.sin(u * Math.PI * 5 - t * 0.011) * 8 +
            Math.cos(u * Math.PI * 9 + t * 0.0085) * 4) *
            env;
        const x = wLeft + u * wSpan;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      const latFill = easeOutExpo(clamp01((subT - 340) / 1400));
      const latMs = Math.round(lerp(135, 78, latFill));
      const latBarX = v2BoxX + 14;
      const latBarY = v2BoxY + 55;
      const latBarW = v2BoxW - 118;

      drawRoundedRectPath(ctx, latBarX, latBarY, latBarW, 4, 2);
      ctx.fillStyle = darkMode ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
      ctx.fill();

      drawRoundedRectPath(ctx, latBarX, latBarY, Math.max(8, latBarW * (0.25 + 0.62 * latFill)), 4, 2);
      ctx.fillStyle = latFill > 0.8 ? emerald : cobalt;
      ctx.fill();

      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = latFill > 0.8 ? emerald : cobalt;
      ctx.fillText(`${latMs} ms lock`, v2BoxX + v2BoxW - 14, v2BoxY + 60);

      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.moveTo(leftX + 26, cyCard1 + 225);
      ctx.lineTo(leftX + cardW - 26, cyCard1 + 225);
      ctx.stroke();

      ctx.font = '500 11.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = ink;
      ctx.fillText('English · Sub-100ms stream', leftX + 26, cyCard1 + 248);

      ctx.textAlign = 'right';
      ctx.fillStyle = emerald;
      ctx.fillText('Ready', leftX + cardW - 26, cyCard1 + 248);
      ctx.restore();

      // =====================================================================
      // RIGHT CARD: Parakeet V3 (Rotating Meridian Globe + Multilingual Stream)
      // =====================================================================
      ctx.save();
      ctx.globalAlpha *= card2In;
      ctx.shadowColor = darkMode
        ? 'rgba(0,0,0,0.46)'
        : 'rgba(15,23,42,0.07)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 10;
      drawRoundedRectPath(ctx, rightX, cyCard2, cardW, cardH, 14);
      ctx.fillStyle = sheetBg;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.save();
      drawRoundedRectPath(ctx, rightX, cyCard2, cardW, cardH, 14);
      ctx.clip();
      const v3TopSweep = easeOutExpo(clamp01((subT - 340) / 760));
      const v3TopGrad = ctx.createLinearGradient(rightX, cyCard2, rightX + cardW, cyCard2);
      v3TopGrad.addColorStop(0, '#6366F1');
      v3TopGrad.addColorStop(1, '#38BDF8');
      ctx.fillStyle = v3TopGrad;
      ctx.fillRect(rightX, cyCard2, cardW * v3TopSweep, 2.4);

      const sheen2 = clamp01((subT - 1080) / 1200);
      if (sheen2 > 0.01 && sheen2 < 0.99) {
        const sx = lerp(rightX - 140, rightX + cardW + 140, sheen2);
        const sGrad = ctx.createLinearGradient(sx - 60, cyCard2, sx + 60, cyCard2 + cardH);
        sGrad.addColorStop(0, 'rgba(255,255,255,0)');
        sGrad.addColorStop(0.5, darkMode ? 'rgba(129,140,248,0.09)' : 'rgba(99,102,241,0.065)');
        sGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sGrad;
        ctx.fillRect(rightX, cyCard2, cardW, cardH);
      }
      ctx.restore();

      // Animated Rotating Meridian Wireframe Globe in top-right corner of V3 card
      const gCx = rightX + cardW - 42;
      const gCy = cyCard2 + 44;
      const gR = 16;
      ctx.save();
      ctx.strokeStyle = '#6366F1';
      ctx.lineWidth = 1.2;
      ctx.globalAlpha *= 0.82;
      ctx.beginPath();
      ctx.arc(gCx, gCy, gR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(gCx, gCy, gR, gR * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();

      const m1Phase = Math.cos(t * 0.002);
      const m2Phase = Math.sin(t * 0.002);
      ctx.beginPath();
      ctx.ellipse(gCx, gCy, Math.max(1.5, Math.abs(m1Phase) * gR), gR, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(gCx, gCy, Math.max(1.5, Math.abs(m2Phase) * gR), gR, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#38BDF8';
      ctx.stroke();
      ctx.restore();

      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6366F1';
      ctx.fillText('ENGINE 02 · MULTI-LANGUAGE', rightX + 26, cyCard2 + 33);

      ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = ink;
      ctx.fillText('Parakeet V3', rightX + 26, cyCard2 + 65);

      ctx.font = '400 13px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = muted;
      ctx.fillText('Seamless recognition across 25+ global', rightX + 26, cyCard2 + 93);
      ctx.fillText('languages inside a single stream.', rightX + 26, cyCard2 + 112);

      // Live Animated Multilingual Script Carousel
      const v3BoxX = rightX + 26;
      const v3BoxY = cyCard2 + 131;
      const v3BoxW = cardW - 52;
      const v3BoxH = 76;
      drawRoundedRectPath(ctx, v3BoxX, v3BoxY, v3BoxW, v3BoxH, 10);
      ctx.fillStyle = softSurface;
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.stroke();

      const langSamples = [
        { lang: 'Español', code: 'ES · Auto', sample: '“Integración completada hoy”' },
        { lang: 'Français', code: 'FR · Auto', sample: '“Priorités du quatrième trimestre”' },
        { lang: 'Deutsch', code: 'DE · Auto', sample: '“Latenz unter neunzig Millisekunden”' },
        { lang: '日本語', code: 'JA · Auto', sample: '「音声メモをワークスペースに統合」' },
        { lang: 'English', code: 'EN · Auto', sample: '“Unified across every studio brief”' },
      ];
      const slotMs = 960;
      const rawSlot = subT / slotMs;
      const slotIdx = Math.floor(rawSlot) % langSamples.length;
      const slotFrac = rawSlot - Math.floor(rawSlot);
      const slideIn = easeOutExpo(clamp01(slotFrac / 0.25));
      const slideOut = slotFrac > 0.86 ? clamp01((slotFrac - 0.86) / 0.14) : 0;
      const itemAlpha = slideIn * (1 - slideOut);
      const activeLang = langSamples[slotIdx];

      ctx.save();
      ctx.globalAlpha *= itemAlpha;
      const dy = (1 - slideIn) * 6 - slideOut * 5;
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6366F1';
      ctx.fillText(activeLang.lang, v3BoxX + 14, v3BoxY + 24 + dy);

      ctx.textAlign = 'right';
      ctx.fillStyle = muted;
      ctx.fillText(activeLang.code, v3BoxX + v3BoxW - 14, v3BoxY + 24 + dy);

      ctx.textAlign = 'left';
      ctx.font = '500 13px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = ink;
      ctx.fillText(activeLang.sample, v3BoxX + 14, v3BoxY + 46 + dy);
      ctx.restore();

      const segW = (v3BoxW - 28 - 4 * 5) / 5;
      for (let i = 0; i < 5; i++) {
        const sx = v3BoxX + 14 + i * (segW + 5);
        const sy = v3BoxY + 60;
        drawRoundedRectPath(ctx, sx, sy, segW, 3, 1.5);
        ctx.fillStyle = darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.09)';
        ctx.fill();

        if (i === slotIdx) {
          drawRoundedRectPath(ctx, sx, sy, Math.max(4, segW * clamp01(slotFrac)), 3, 1.5);
          ctx.fillStyle = '#6366F1';
          ctx.fill();
        }
      }

      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.moveTo(rightX + 26, cyCard2 + 225);
      ctx.lineTo(rightX + cardW - 26, cyCard2 + 225);
      ctx.stroke();

      ctx.font = '500 11.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = ink;
      ctx.fillText('25+ Languages · Auto-detect', rightX + 26, cyCard2 + 248);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#6366F1';
      ctx.fillText('Synced', rightX + cardW - 26, cyCard2 + 248);
      ctx.restore();

      // Quiet Architectural Footer Summary below both cards
      const captionIn = easeOutExpo(clamp01((subT - 650) / 620));
      if (captionIn > 0.01) {
        ctx.save();
        ctx.globalAlpha *= captionIn;
        ctx.font = '400 12.5px "DM Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = muted;
        ctx.fillText(
          'Automatic engine routing  ·  Context-aware formatting  ·  Built into Classmate',
          W / 2,
          470 + (1 - captionIn) * 6
        );
        ctx.restore();
      }
    }

    ctx.restore();
  }

  // =========================================================================
  // ACT IV (19600 .. 24000ms): Authoritative Executive Finale & Impact Metrics
  // =========================================================================
  if (t >= 19600) {
    const local = t - 19600; // 0 .. 4400ms
    const markIn = easeOutExpo(clamp01(local / 820));
    const textT = easeOutExpo(clamp01((local - 420) / 760));
    const metricsT = easeOutExpo(clamp01((local - 1040) / 760));

    drawAntigravityRibbons(ctx, W, H, t, 0.5, markIn * 0.72, -64);

    const rp = clamp01((local - 240) / 1600);
    if (rp > 0.01 && rp < 0.99) {
      const rGrad = ctx.createLinearGradient(W / 2 - 100, 0, W / 2 + 100, 0);
      rGrad.addColorStop(0, cobalt);
      rGrad.addColorStop(0.55, '#6366F1');
      rGrad.addColorStop(1, '#64748B');
      ctx.save();
      ctx.strokeStyle = rGrad;
      ctx.lineWidth = 1.3;
      ctx.globalAlpha = (1 - rp) * 0.34;
      ctx.beginPath();
      ctx.arc(W / 2, 166, 48 + rp * 82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawClassmateMark(
      ctx,
      W / 2,
      lerp(194, 164, textT),
      lerp(0.82, 0.96, markIn),
      ink,
      terracotta,
      markIn,
      1
    );

    if (textT > 0.01) {
      ctx.save();
      ctx.globalAlpha = textT;
      ctx.textAlign = 'center';

      ctx.font = '700 48px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = ink;
      ctx.fillText('Classmate Voice', W / 2, 268 + (1 - textT) * 12);

      ctx.font = '500 17.5px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = muted;
      ctx.fillText(
        'Speak naturally. Think clearly. Write 4× faster.',
        W / 2,
        308 + (1 - textT) * 10
      );

      const uGrad = ctx.createLinearGradient(W / 2 - 84, 0, W / 2 + 84, 0);
      uGrad.addColorStop(0, cobalt);
      uGrad.addColorStop(0.6, '#6366F1');
      uGrad.addColorStop(1, '#64748B');
      ctx.fillStyle = uGrad;
      drawRoundedRectPath(
        ctx,
        W / 2 - 84 * textT,
        332,
        168 * textT,
        2,
        1
      );
      ctx.fill();

      ctx.restore();
    }

    // Authoritative 3-column architectural metric strip
    if (metricsT > 0.01) {
      const specs = [
        { val: '165 WPM', desc: '3.9× faster than typing', x: 266, accent: cobalt },
        { val: '78 ms lock', desc: 'Parakeet V2 English precision', x: 480, accent: emerald },
        { val: '25+ Languages', desc: 'Parakeet V3 auto-detection', x: 694, accent: '#6366F1' },
      ];

      ctx.save();
      ctx.globalAlpha = metricsT;

      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      [373, 587].forEach((dx) => {
        ctx.beginPath();
        ctx.moveTo(dx, 372);
        ctx.lineTo(dx, 420);
        ctx.stroke();
      });

      specs.forEach((sp, idx) => {
        const itemT = easeOutExpo(clamp01((local - (1040 + idx * 140)) / 560));
        ctx.save();
        ctx.globalAlpha *= itemT;
        ctx.textAlign = 'center';
        ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillStyle = ink;
        ctx.fillText(sp.val, sp.x, 392 + (1 - itemT) * 8);

        ctx.font = '400 12px "DM Sans", system-ui, sans-serif';
        ctx.fillStyle = sp.accent;
        ctx.fillText(sp.desc, sp.x, 414 + (1 - itemT) * 8);
        ctx.restore();
      });

      ctx.restore();
    }
  }

  // Persistent quiet keynote chapter & timeline hairline
  drawKeynoteFooterTrack(
    ctx,
    W,
    H,
    t,
    CLASSMATE_VOICE_DURATION_MS,
    getVoiceVideoActIndex(t),
    muted,
    cobalt,
    border
  );

  ctx.restore();
}

/**
 * Exports the 24.0s Classmate Voice Launch Film directly as 1920x1080 60fps .webm
 */
export async function exportClassmateVoiceVideo(options: {
  darkMode: boolean;
  onProgress: (pct: number) => void;
}): Promise<Blob> {
  const width = 1920;
  const height = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas for video export.');
  }

  const mimeCandidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const supportedMime =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

  const stream = canvas.captureStream(60);
  const recorder = new MediaRecorder(stream, {
    mimeType: supportedMime,
    videoBitsPerSecond: 8_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  const recordingDone = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: supportedMime }));
    };
    recorder.onerror = () => {
      reject(new Error('Classmate Voice video export encountered an error.'));
    };
  });

  recorder.start();

  const durationMs = CLASSMATE_VOICE_DURATION_MS;
  const holdAtEndMs = 1100;
  const totalRenderMs = durationMs + holdAtEndMs;
  const startWall = performance.now();

  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsed = performance.now() - startWall;
      const clampedMs = Math.min(durationMs, elapsed);
      renderClassmateVoiceFrame(ctx, width, height, clampedMs, options.darkMode);

      options.onProgress(
        Math.min(99, Math.round((elapsed / totalRenderMs) * 100))
      );

      if (elapsed < totalRenderMs) {
        requestAnimationFrame(step);
      } else {
        options.onProgress(100);
        recorder.stop();
        resolve();
      }
    };
    requestAnimationFrame(step);
  });

  return recordingDone;
}
