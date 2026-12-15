import {
  ASSEMBLED_CENTER_SWEEP,
  ASSEMBLED_DOT,
  ASSEMBLED_LEFT_CRADLE,
  ASSEMBLED_RIGHT_CORNER,
  ASSEMBLED_WAKE_ARC,
  SplinePath,
} from './logoGeometry';

export const AUTO_MODE_DURATION_MS = 38000;

export interface AutoModeActInfo {
  index: number;
  label: string;
  title: string;
  subtitle: string;
  jumpMs: number;
}

export const AUTO_MODE_ACTS: AutoModeActInfo[] = [
  {
    index: 0,
    label: '01 · Tone & Setup',
    title: 'Your Voice & Full Instructions',
    subtitle:
      'Set your writing tone once for every assignment and confirm full task instructions.',
    jumpMs: 6800,
  },
  {
    index: 1,
    label: '02 · Read & Copy',
    title: 'Reads Through Article',
    subtitle:
      'AutoMode scans the reading, copies prompts, and strips syllabus bloat.',
    jumpMs: 12600,
  },
  {
    index: 2,
    label: '03 · Auto-Complete',
    title: 'Writes in Your Tone',
    subtitle:
      'Completes and submits every answer hands-free—even while you step away.',
    jumpMs: 21000,
  },
  {
    index: 3,
    label: '04 · Notes & Takeaways',
    title: 'You Still Learn Stuff',
    subtitle:
      'All key takeaways and core concepts distilled neatly inside Notes.',
    jumpMs: 29400,
  },
  {
    index: 4,
    label: '05 · Impact',
    title: 'Zero Bloat. Full Mastery.',
    subtitle:
      'Skip the busywork, write in your own tone, keep the learning.',
    jumpMs: 35600,
  },
];

export function getAutoModeActIndex(timeMs: number): number {
  if (timeMs < 10800) return 0;
  if (timeMs < 18400) return 1;
  if (timeMs < 27800) return 2;
  if (timeMs < 34500) return 3;
  return 4;
}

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
  const c1 = 1.5;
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
  const rad = Math.min(r, Math.max(0, w / 2), Math.max(0, h / 2));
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
      ctx.bezierCurveTo(
        seg.c1.x,
        seg.c1.y,
        seg.c2.x,
        seg.c2.y,
        seg.end.x,
        seg.end.y
      );
      prev = seg.end;
    } else if (scaled > i) {
      const localU = scaled - i;
      const sub = splitCubicSegment(prev, seg.c1, seg.c2, seg.end, localU);
      ctx.bezierCurveTo(
        sub.c1.x,
        sub.c1.y,
        sub.c2.x,
        sub.c2.y,
        sub.end.x,
        sub.end.y
      );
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
  const r1 = clamp01(reveal * 1.5);
  const r2 = clamp01((reveal - 0.14) * 1.65);
  const r3 = clamp01((reveal - 0.28) * 1.7);
  const r4 = clamp01((reveal - 0.42) * 1.85);
  const dotPop = easeOutQuart(clamp01((reveal - 0.65) * 3.0));

  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-200, -130);

  drawSpline(ctx, ASSEMBLED_WAKE_ARC, accent, 11, r1, 1);
  drawSpline(ctx, ASSEMBLED_CENTER_SWEEP, ink, 11, r2, 1);
  drawSpline(ctx, ASSEMBLED_LEFT_CRADLE, ink, 11, r3, 1);
  drawSpline(ctx, ASSEMBLED_RIGHT_CORNER, ink, 11, r4, 1);

  if (dotPop > 0.02) {
    ctx.save();
    ctx.globalAlpha *= dotPop;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(
      ASSEMBLED_DOT.x,
      ASSEMBLED_DOT.y,
      6.4 * (0.25 + 0.75 * dotPop),
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

interface CursorState {
  x: number;
  y: number;
  trail?: { x: number; y: number }[];
  opacity: number;
  scale: number;
  mode: 'arrow' | 'ibeam';
  clickRipple: number;
  badgeText?: string;
}

function quadBezierPoint(
  p0: { x: number; y: number },
  ctrl: { x: number; y: number },
  p1: { x: number; y: number },
  t: number
): { x: number; y: number } {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * ctrl.x + t * t * p1.x,
    y: u * u * p0.y + 2 * u * t * ctrl.y + t * t * p1.y,
  };
}

function sampleCursorTrail(
  evalPos: (ms: number) => { x: number; y: number },
  t: number,
  minMs: number
): { x: number; y: number }[] {
  const offsets = [96, 68, 44, 22];
  return offsets.map((dt) => evalPos(Math.max(minMs, t - dt)));
}

function evalClickEnvelope(
  t: number,
  clickTime: number
): { scale: number; ripple: number } {
  const dt = t - clickTime;
  if (dt < -85 || dt > 680) return { scale: 1, ripple: 0 };
  if (dt < 140) {
    const press = 1 - Math.abs(dt) / 140;
    return {
      scale: 1 - 0.24 * Math.max(0, press),
      ripple: dt > 0 ? dt / 680 : 0,
    };
  }
  return { scale: 1, ripple: clamp01(dt / 680) };
}

/**
 * Radial spark burst on key interactive moments (button clicks, completions, learn confirmations)
 */
function drawSparkBurst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  progress: number,
  colors: string[],
  count = 8,
  radius = 34
) {
  if (progress <= 0.01 || progress >= 0.99) return;
  const p = easeOutExpo(progress);
  const fade = 1 - clamp01((progress - 0.35) / 0.65);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (i % 2) * 0.25;
    const dist = 6 + p * radius * (0.7 + (i % 3) * 0.22);
    const sx = x + Math.cos(angle) * dist;
    const sy = y + Math.sin(angle) * dist;
    const len = (1 - progress * 0.7) * 5.5;
    ctx.strokeStyle = colors[i % colors.length];
    ctx.globalAlpha = fade * 0.85;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - Math.cos(angle) * len, sy - Math.sin(angle) * len);
    ctx.lineTo(sx, sy);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCursor(
  ctx: CanvasRenderingContext2D,
  cursor: CursorState,
  accentColor: string
) {
  if (cursor.opacity <= 0.01) return;

  ctx.save();
  ctx.globalAlpha *= cursor.opacity;

  // Fluid multi-segment Bezier velocity ribbon behind moving cursor
  if (cursor.trail && cursor.trail.length > 0) {
    const pts = [...cursor.trail, { x: cursor.x, y: cursor.y }];
    for (let i = 1; i < pts.length; i++) {
      const segA = pts[i - 1];
      const segB = pts[i];
      const dist = Math.hypot(segB.x - segA.x, segB.y - segA.y);
      if (dist > 0.6) {
        const ratio = i / (pts.length - 1);
        ctx.save();
        ctx.strokeStyle = accentColor;
        ctx.globalAlpha *= 0.1 + ratio * 0.38;
        ctx.lineWidth = 1.2 + ratio * 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(segA.x, segA.y);
        ctx.lineTo(segB.x, segB.y);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Luminous spotlight aura beneath cursor tip
  const tipGlow = ctx.createRadialGradient(
    cursor.x + 2,
    cursor.y + 2,
    1,
    cursor.x + 2,
    cursor.y + 2,
    28
  );
  tipGlow.addColorStop(0, 'rgba(59, 130, 246, 0.28)');
  tipGlow.addColorStop(0.5, 'rgba(232, 106, 66, 0.08)');
  tipGlow.addColorStop(1, 'rgba(37, 99, 235, 0)');
  ctx.fillStyle = tipGlow;
  ctx.beginPath();
  ctx.arc(cursor.x + 2, cursor.y + 2, 28, 0, Math.PI * 2);
  ctx.fill();

  // Tactile double-ring click ripple + radial micro-sparks
  if (cursor.clickRipple > 0.01 && cursor.clickRipple < 0.99) {
    const p = easeOutQuart(cursor.clickRipple);
    ctx.save();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.4;
    ctx.globalAlpha *= (1 - cursor.clickRipple) * 0.92;
    ctx.beginPath();
    ctx.arc(cursor.x, cursor.y, 4 + p * 32, 0, Math.PI * 2);
    ctx.stroke();

    if (cursor.clickRipple > 0.1) {
      const p2 = easeOutQuart(clamp01((cursor.clickRipple - 0.1) / 0.9));
      ctx.lineWidth = 1.3;
      ctx.globalAlpha *= (1 - cursor.clickRipple) * 0.56;
      ctx.beginPath();
      ctx.arc(cursor.x, cursor.y, 3 + p2 * 20, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    drawSparkBurst(
      ctx,
      cursor.x,
      cursor.y,
      cursor.clickRipple,
      [accentColor, '#E86A42', '#F8FAFC'],
      6,
      24
    );
  }

  // Floating glass action pill next to cursor
  if (cursor.badgeText) {
    ctx.save();
    ctx.font = '600 10px "JetBrains Mono", monospace';
    const textW = ctx.measureText(cursor.badgeText).width;
    const pillW = textW + 22;
    const px = cursor.x + 18;
    const py = cursor.y + 15;

    ctx.shadowColor = 'rgba(0,0,0,0.42)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#0F172A';
    drawRoundedRectPath(ctx, px, py, pillW, 24, 7);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.25;
    drawRoundedRectPath(ctx, px, py, pillW, 24, 7);
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'left';
    ctx.fillText(cursor.badgeText, px + 11, py + 15.5);
    ctx.restore();
  }

  ctx.translate(cursor.x, cursor.y);
  ctx.scale(cursor.scale * 1.1, cursor.scale * 1.1);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 1.5;
  ctx.shadowOffsetY = 4;

  if (cursor.mode === 'ibeam') {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -9);
    ctx.lineTo(4, -9);
    ctx.moveTo(0, -9);
    ctx.lineTo(0, 9);
    ctx.moveTo(-4, 9);
    ctx.lineTo(4, 9);
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#0B0F19';
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.moveTo(-4, -9);
    ctx.lineTo(4, -9);
    ctx.moveTo(0, -9);
    ctx.lineTo(0, 9);
    ctx.moveTo(-4, 9);
    ctx.lineTo(4, 9);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 19.5);
    ctx.lineTo(4.7, 15.2);
    ctx.lineTo(8.1, 22.0);
    ctx.lineTo(10.8, 20.6);
    ctx.lineTo(7.4, 13.8);
    ctx.lineTo(13.8, 13.6);
    ctx.closePath();

    ctx.fillStyle = '#0B0F19';
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 1.9;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Dimensional multi-layer animated studio backdrop:
 * - Dynamic cobalt / terracotta / emerald ambient washes shifting smoothly per Act
 * - Subtle architectural precision dot grid masked with soft radial vignette
 * - 22 deterministic floating bokeh motes for subtle motion depth
 */
function drawStageBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number
) {
  const actIdx = getAutoModeActIndex(t);
  const pulse = Math.sin(t * 0.0012);
  const driftX = Math.sin(t * 0.00045) * 75;
  const driftY = Math.cos(t * 0.00038) * 36;

  // 1. Primary ambient wash (Cobalt key light)
  const keyX = W * 0.5 + driftX;
  const keyY = actIdx === 0 || actIdx === 4 ? 190 + driftY : 120 + driftY;
  const blueIntensity =
    actIdx === 1 ? 0.2 : actIdx === 2 ? 0.16 : actIdx === 4 ? 0.22 : 0.14;
  const keyGrad = ctx.createRadialGradient(keyX, keyY, 15, keyX, keyY, 560);
  keyGrad.addColorStop(
    0,
    `rgba(37, 99, 235, ${blueIntensity + pulse * 0.025})`
  );
  keyGrad.addColorStop(0.5, 'rgba(30, 58, 138, 0.09)');
  keyGrad.addColorStop(1, 'rgba(10, 12, 16, 0)');
  ctx.fillStyle = keyGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Warm terracotta Classmate fill light (sweeps left-to-right across chapters)
  const warmX = W * (0.24 + 0.52 * (0.5 + 0.5 * Math.sin(t * 0.00028)));
  const warmY = H * 0.62 - driftY * 0.7;
  const warmAlpha = actIdx === 3 || actIdx === 4 ? 0.14 : 0.085;
  const warmGrad = ctx.createRadialGradient(warmX, warmY, 10, warmX, warmY, 410);
  warmGrad.addColorStop(0, `rgba(232, 106, 66, ${warmAlpha})`);
  warmGrad.addColorStop(0.6, 'rgba(212, 87, 49, 0.03)');
  warmGrad.addColorStop(1, 'rgba(10, 12, 16, 0)');
  ctx.fillStyle = warmGrad;
  ctx.fillRect(0, 0, W, H);

  // 3. Emerald mastery light (emerges in Acts 3, 4, 5)
  const emeraldBlend = clamp01((t - 21000) / 5000);
  if (emeraldBlend > 0.01) {
    const emX = W * 0.76 - driftX * 0.6;
    const emY = H * 0.3 + driftY * 0.5;
    const emGrad = ctx.createRadialGradient(emX, emY, 10, emX, emY, 390);
    emGrad.addColorStop(0, `rgba(16, 185, 129, ${0.13 * emeraldBlend})`);
    emGrad.addColorStop(1, 'rgba(10, 12, 16, 0)');
    ctx.fillStyle = emGrad;
    ctx.fillRect(0, 0, W, H);
  }

  // 4. Precision subtle architectural dot-matrix with soft vignette fade
  ctx.save();
  const spacing = 36;
  const gridShiftX = ((t * 0.008) % spacing) - spacing;
  for (let gx = gridShiftX; gx < W + spacing; gx += spacing) {
    for (let gy = 28; gy < H - 44; gy += spacing) {
      const distNorm = Math.hypot((gx - W / 2) / (W * 0.55), (gy - H / 2) / (H * 0.55));
      if (distNorm > 1.05) continue;
      const alpha = (1 - distNorm) * 0.14;
      ctx.fillStyle = `rgba(148, 163, 184, ${alpha.toFixed(3)})`;
      ctx.fillRect(gx, gy, 1.3, 1.3);
    }
  }
  ctx.restore();

  // 5. Floating luminous depth motes drifting gracefully across stage
  ctx.save();
  for (let i = 0; i < 22; i++) {
    const seed = i * 1.6180339;
    const speed = 0.012 + (i % 5) * 0.004;
    const xBase = ((seed * 417) % W);
    const xPos = (xBase + Math.sin(t * 0.0006 + i) * 28 + W) % W;
    const yPos = H - 40 - (((t * speed + i * 73) % (H - 30)));
    const r = 1.1 + (i % 3) * 0.85;
    const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.0025 + i * 1.9));
    ctx.fillStyle =
      i % 4 === 0
        ? '#E86A42'
        : i % 3 === 0
        ? '#34D399'
        : '#60A5FA';
    ctx.globalAlpha = 0.24 * twinkle;
    ctx.beginPath();
    ctx.arc(xPos, yPos, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 6. Subtle diagonal light streak horizon behind stage
  const streakGrad = ctx.createLinearGradient(0, 40, W, H - 60);
  streakGrad.addColorStop(0, 'rgba(255,255,255,0)');
  streakGrad.addColorStop(0.48, 'rgba(96, 165, 250, 0.035)');
  streakGrad.addColorStop(0.52, 'rgba(232, 106, 66, 0.025)');
  streakGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = streakGrad;
  ctx.fillRect(0, 0, W, H);
}

/**
 * Draws elevated Mac window with glowing active perimeter rim when AutoMode is driving
 */
function drawMacWindowChrome(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  rightStatus: string,
  rightStatusColor: string,
  activeGlowTimeMs?: number,
  rimAccent = '#2563EB'
) {
  ctx.save();
  // Ambient bloom behind window when AutoMode is active
  if (activeGlowTimeMs !== undefined) {
    ctx.shadowColor =
      rimAccent === '#059669'
        ? 'rgba(16, 185, 129, 0.28)'
        : 'rgba(37, 99, 235, 0.28)';
    ctx.shadowBlur = 52;
    ctx.shadowOffsetY = 16;
  } else {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 46;
    ctx.shadowOffsetY = 20;
  }
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRectPath(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, 14);
  ctx.clip();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x, y, w, h);

  ctx.fillStyle = '#F6F7F9';
  ctx.fillRect(x, y, w, 34);

  ctx.strokeStyle = 'rgba(15,23,42,0.09)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y + 34);
  ctx.lineTo(x + w, y + 34);
  ctx.stroke();

  ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x + 20 + idx * 16, y + 17, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.textAlign = 'center';
  ctx.font = '500 11.5px "DM Sans", system-ui, sans-serif';
  ctx.fillStyle = '#64748B';
  ctx.fillText(title, x + w / 2, y + 21);

  if (rightStatus) {
    ctx.textAlign = 'right';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillStyle = rightStatusColor;
    ctx.fillText(rightStatus, x + w - 18, y + 21);
  }

  ctx.restore();

  // Outer crisp rim + animated traveling highlight sweep when AutoMode is active
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.1;
  drawRoundedRectPath(ctx, x, y, w, h, 14);
  ctx.stroke();

  if (activeGlowTimeMs !== undefined) {
    const angle = (activeGlowTimeMs * 0.0016) % (Math.PI * 2);
    const gx1 = x + w / 2 + Math.cos(angle) * (w * 0.55);
    const gy1 = y + h / 2 + Math.sin(angle) * (h * 0.55);
    const gx2 = x + w / 2 - Math.cos(angle) * (w * 0.55);
    const gy2 = y + h / 2 - Math.sin(angle) * (h * 0.55);
    const borderGrad = ctx.createLinearGradient(gx1, gy1, gx2, gy2);
    borderGrad.addColorStop(0, rimAccent);
    borderGrad.addColorStop(0.35, 'rgba(232, 106, 66, 0.72)');
    borderGrad.addColorStop(0.7, 'rgba(96, 165, 250, 0.16)');
    borderGrad.addColorStop(1, rimAccent);
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = 1.65;
    drawRoundedRectPath(ctx, x, y, w, h, 14);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Animated voice/rhythm equalizer bars inside AutoMode active toolbar
 */
function drawActiveCadenceBars(
  ctx: CanvasRenderingContext2D,
  x: number,
  cy: number,
  t: number,
  active: boolean,
  color: string
) {
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const amp = active
      ? 3 + 5.5 * (0.5 + 0.5 * Math.sin(t * 0.015 + i * 1.15))
      : 3;
    ctx.fillStyle = color;
    ctx.globalAlpha = active ? 0.92 : 0.4;
    drawRoundedRectPath(ctx, x + i * 5, cy - amp, 2.5, amp * 2, 1.25);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Persistent bottom Value Proposition & Live User Impact Stats Strip
 */
function drawBottomValueBar(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number
) {
  const barY = H - 40;
  const journey = clamp01(t / AUTO_MODE_DURATION_MS);
  const savedMinutes =
    t < 10800
      ? 0
      : t < 18400
      ? Math.round(lerp(0, 14, clamp01((t - 10800) / 7600)))
      : t < 27800
      ? Math.round(lerp(14, 42, clamp01((t - 18400) / 9000)))
      : 42;
  const bloatCut =
    t < 11500
      ? 0
      : t < 18400
      ? Math.round(lerp(0, 88, clamp01((t - 11500) / 5200)))
      : 88;
  const toneActive = t >= 7350;
  const notesSynced = t >= 27800;

  ctx.save();
  ctx.fillStyle = 'rgba(10, 13, 20, 0.95)';
  ctx.fillRect(0, barY, W, 40);

  // Subtle top border + luminous progress sweep hairline
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, barY, W, 1);

  const sweepGrad = ctx.createLinearGradient(0, barY, W * journey, barY);
  sweepGrad.addColorStop(0, '#2563EB');
  sweepGrad.addColorStop(0.6, '#E86A42');
  sweepGrad.addColorStop(1, '#34D399');
  ctx.fillStyle = sweepGrad;
  ctx.fillRect(0, barY, W * journey, 1.8);

  // Left: Core Value Proposition
  ctx.textAlign = 'left';
  ctx.font = '600 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText('Skip the busywork.', 34, barY + 24);

  ctx.font = '400 11.5px "DM Sans", system-ui, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(
    'Write in your voice. Keep every key takeaway in Notes.',
    152,
    barY + 24
  );

  // Right: Live User Impact Stats
  const stats = [
    {
      label: 'TIME SAVED',
      value: `${savedMinutes} min`,
      color: savedMinutes > 0 ? '#34D399' : '#94A3B8',
      fill: savedMinutes / 42,
      x: W - 294,
      w: 66,
    },
    {
      label: 'BLOAT CUT',
      value: `${bloatCut}%`,
      color: bloatCut > 0 ? '#60A5FA' : '#94A3B8',
      fill: bloatCut / 88,
      x: W - 196,
      w: 58,
    },
    {
      label: 'VOICE',
      value: toneActive ? 'Matched' : 'Ready',
      color: toneActive ? '#F8FAFC' : '#94A3B8',
      fill: toneActive ? 1 : 0,
      x: W - 114,
      w: 52,
    },
    {
      label: 'NOTES',
      value: notesSynced ? 'Synced ✓' : 'Queued',
      color: notesSynced ? '#E86A42' : '#94A3B8',
      fill: notesSynced ? 1 : 0,
      x: W - 34,
      w: 54,
    },
  ];

  stats.forEach((st) => {
    ctx.textAlign = 'right';
    ctx.font = '500 8.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#64748B';
    ctx.fillText(st.label, st.x, barY + 13);

    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillStyle = st.color;
    ctx.fillText(st.value, st.x, barY + 27);

    // Subtle micro-meter bar under each live stat
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(st.x - st.w, barY + 32, st.w, 2);
    if (st.fill > 0.01) {
      ctx.fillStyle = st.color;
      ctx.fillRect(st.x - st.w * clamp01(st.fill), barY + 32, st.w * clamp01(st.fill), 2);
    }
  });

  ctx.restore();
}

function drawWrappedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(' ');
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

/**
 * Helper to apply smooth cinematic window entrance scale & subtle breathing camera transform
 */
function applyWindowCamera(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  enterProg: number,
  exitProg: number,
  t: number
) {
  const camScale = lerp(0.94, 1.0, enterProg) * lerp(1.0, 0.965, exitProg);
  const floatY = Math.sin(t * 0.0014) * 1.8;
  ctx.translate(W / 2, (H - 40) / 2 + floatY);
  ctx.scale(camScale, camScale);
  ctx.translate(-W / 2, -(H - 40) / 2);
}

/**
 * Renders a 16:9 frame of the 38.0s AutoMode Intro Film
 */
export function renderAutoModeFrame(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  rawTimeMs: number,
  _darkMode: boolean
) {
  const t = Math.max(0, Math.min(AUTO_MODE_DURATION_MS, rawTimeMs));
  const W = 960;
  const H = 540;

  ctx.save();
  ctx.fillStyle = '#080A0F';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  const s = Math.min(canvasWidth / W, canvasHeight / H);
  ctx.translate((canvasWidth - W * s) / 2, (canvasHeight - H * s) / 2);
  ctx.scale(s, s);

  drawStageBackdrop(ctx, W, H, t);

  // =========================================================================
  // ACT 1 (0 .. 10800ms): Value Prop -> Enable AutoMode -> Writing Tone & Full Instructions
  // =========================================================================
  if (t < 10800) {
    // 1A. Opening Value Statement with Concentric Pulse & Capability Cards (0 .. 2650ms)
    if (t < 2650) {
      const cardIn = easeOutExpo(clamp01(t / 780));
      const cardOut = easeInOutCubic(clamp01((t - 2050) / 580));
      const a = cardIn * (1 - cardOut);

      ctx.save();
      ctx.globalAlpha = a;

      // Radiating orbital telemetry rings behind the Classmate mark
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const ringT = clamp01((t - rIdx * 240) / 1400);
        const radius = 36 + easeOutExpo(ringT) * (58 + rIdx * 34);
        ctx.save();
        ctx.strokeStyle = rIdx === 0 ? '#E86A42' : '#3B82F6';
        ctx.globalAlpha *= (1 - ringT) * 0.42;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(W / 2, 134, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      drawClassmateMark(
        ctx,
        W / 2,
        134,
        0.78,
        '#F8FAFC',
        '#E86A42',
        1,
        easeOutQuart(clamp01(t / 780))
      );

      // Luminous gradient headline sweep across "AutoMode"
      ctx.textAlign = 'center';
      ctx.font = '700 42px "Plus Jakarta Sans", system-ui, sans-serif';
      const titleGrad = ctx.createLinearGradient(W / 2 - 130, 190, W / 2 + 130, 232);
      const sheenPos = clamp01(t / 1500);
      titleGrad.addColorStop(0, '#F8FAFC');
      titleGrad.addColorStop(Math.max(0.05, sheenPos * 0.8), '#FFFFFF');
      titleGrad.addColorStop(Math.min(0.95, sheenPos * 0.8 + 0.14), '#93C5FD');
      titleGrad.addColorStop(1, '#E2E8F0');
      ctx.fillStyle = titleGrad;
      ctx.fillText('AutoMode', W / 2, 224 + (1 - cardIn) * 12);

      ctx.font = '500 17px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = '#E2E8F0';
      ctx.fillText(
        'Reclaim hours spent on bloated assignments—in your exact writing voice.',
        W / 2,
        262 + (1 - cardIn) * 8
      );
      ctx.font = '400 13.5px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(
        'Give AutoMode your tone and full instructions once. Step away while it finishes.',
        W / 2,
        288 + (1 - cardIn) * 8
      );

      // Staggered glass capability preview strip
      const pillars = [
        { k: '01 · VOICE LOCKED', v: 'Your writing tone', accent: '#60A5FA', delay: 420 },
        { k: '02 · FULL BRIEFING', v: 'Custom instructions', accent: '#E86A42', delay: 580 },
        { k: '03 · DISTILLED NOTES', v: 'You still learn stuff', accent: '#34D399', delay: 740 },
      ];
      pillars.forEach((p, idx) => {
        const pop = easeOutBack(clamp01((t - p.delay) / 540));
        if (pop <= 0.02) return;
        const cw = 212;
        const cx = 140 + idx * 234;
        const cy = 332 + (1 - pop) * 18;
        ctx.save();
        ctx.globalAlpha *= pop;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
        drawRoundedRectPath(ctx, cx, cy, cw, 64, 11);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
        ctx.lineWidth = 1;
        drawRoundedRectPath(ctx, cx, cy, cw, 64, 11);
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.font = '600 9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = p.accent;
        ctx.fillText(p.k, cx + 16, cy + 25);

        ctx.font = '600 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(p.v, cx + 16, cy + 46);
        ctx.restore();
      });

      ctx.restore();
    }

    // 1B. Workspace Portal -> Enable AutoMode -> Full Writing Tone & Instructions Modal (2250 .. 10800ms)
    if (t >= 2250) {
      const stageIn = easeOutExpo(clamp01((t - 2250) / 680));
      const stageOut = easeInOutCubic(clamp01((t - 10200) / 600));
      const alpha = stageIn * (1 - stageOut);

      const autoOn = t >= 5050;
      const modalOpen = t >= 5550;
      const modalAnim = easeOutExpo(clamp01((t - 5550) / 560));
      const tonePicked = t >= 7350;
      const instrTypedP = clamp01((t - 7650) / 1600);
      const taskStarted = t >= 10150;

      ctx.save();
      ctx.globalAlpha = alpha;
      applyWindowCamera(ctx, W, H, stageIn, stageOut, t);

      ctx.textAlign = 'center';
      ctx.font = '500 13.5px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = modalOpen ? '#93C5FD' : '#CBD5E1';
      ctx.fillText(
        modalOpen
          ? 'Before starting an advanced task, tell AutoMode your full writing tone & instructions'
          : '2,400-word reading + 4 written prompts. Turn AutoMode on to begin.',
        W / 2,
        52
      );

      const winX = 76;
      const winY = 68 + (1 - stageIn) * 14;
      const winW = 808;
      const winH = 408;
      drawMacWindowChrome(
        ctx,
        winX,
        winY,
        winW,
        winH,
        'NEUR 201 · Reading & Assignment Portal',
        autoOn ? 'AutoMode · Configuring' : 'Est. 45 min manual',
        autoOn ? '#2563EB' : '#64748B',
        autoOn ? t : undefined,
        taskStarted ? '#059669' : '#2563EB'
      );

      // Sub-toolbar inside window with AutoMode toggle
      const tbY = winY + 34;
      ctx.fillStyle = '#FAFAF9';
      ctx.fillRect(winX + 1, tbY, winW - 2, 48);
      ctx.strokeStyle = 'rgba(15,23,42,0.08)';
      ctx.beginPath();
      ctx.moveTo(winX + 1, tbY + 48);
      ctx.lineTo(winX + winW - 1, tbY + 48);
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = '600 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#0F172A';
      ctx.fillText('Week 06: Neuroplasticity & Recall', winX + 20, tbY + 21);
      ctx.font = '400 11px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = '#64748B';
      ctx.fillText('2,400 words · 4 written responses', winX + 20, tbY + 37);

      const btnW = 186;
      const btnH = 32;
      const btnX = winX + winW - btnW - 20;
      const btnY = tbY + 8;

      // Energy ripple expanding from AutoMode toggle switch when clicked at 5050ms
      if (t >= 5050 && t < 5800) {
        const waveP = clamp01((t - 5050) / 720);
        ctx.save();
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 2;
        ctx.globalAlpha *= (1 - waveP) * 0.7;
        ctx.beginPath();
        ctx.arc(btnX + btnW - 28, btnY + 16, 12 + easeOutExpo(waveP) * 190, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = autoOn ? '#0F172A' : '#FFFFFF';
      drawRoundedRectPath(ctx, btnX, btnY, btnW, btnH, 8);
      ctx.fill();
      ctx.strokeStyle = autoOn ? '#2563EB' : 'rgba(15,23,42,0.16)';
      ctx.lineWidth = autoOn ? 1.6 : 1;
      drawRoundedRectPath(ctx, btnX, btnY, btnW, btnH, 8);
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = autoOn ? '#FFFFFF' : '#0F172A';
      ctx.fillText('AutoMode', btnX + 14, btnY + 20);

      const swX = btnX + btnW - 42;
      const swY = btnY + 7;
      const swT = easeOutBack(clamp01((t - 5050) / 360));
      ctx.fillStyle = autoOn ? '#2563EB' : '#CBD5E1';
      drawRoundedRectPath(ctx, swX, swY, 30, 18, 9);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(lerp(swX + 9, swX + 21, autoOn ? swT : 0), swY + 9, 6.5, 0, Math.PI * 2);
      ctx.fill();

      // Background workspace preview sheets behind modal
      const bodyY = tbY + 62;
      ctx.fillStyle = '#F8FAFC';
      drawRoundedRectPath(ctx, winX + 22, bodyY, 376, 290, 10);
      ctx.fill();
      drawRoundedRectPath(ctx, winX + 414, bodyY, 372, 290, 10);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText('Assigned Article (6 bloated sections)', winX + 38, bodyY + 32);
      ctx.fillText('Assignment Boxes (0 / 4 Answered)', winX + 430, bodyY + 32);

      // Visual skeletal reading blocks + empty question cards for richness
      for (let line = 0; line < 9; line++) {
        const lw = line % 3 === 2 ? 210 : 326;
        ctx.fillStyle = line === 2 || line === 6 ? '#CBD5E1' : '#E2E8F0';
        drawRoundedRectPath(ctx, winX + 38, bodyY + 54 + line * 24, lw, 9, 4.5);
        ctx.fill();
      }
      for (let q = 0; q < 3; q++) {
        const qy = bodyY + 52 + q * 74;
        ctx.fillStyle = '#FFFFFF';
        drawRoundedRectPath(ctx, winX + 430, qy, 340, 62, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(15,23,42,0.08)';
        drawRoundedRectPath(ctx, winX + 430, qy, 340, 62, 8);
        ctx.stroke();
        ctx.fillStyle = '#E2E8F0';
        drawRoundedRectPath(ctx, winX + 444, qy + 14, 180, 8, 4);
        ctx.fill();
        drawRoundedRectPath(ctx, winX + 444, qy + 32, 290, 16, 4);
        ctx.fill();
      }

      // Advanced AutoMode Setup Modal: Writing Tone + Full Instructions
      if (modalOpen) {
        ctx.fillStyle = `rgba(10, 15, 28, ${0.46 * modalAnim})`;
        ctx.fillRect(winX + 1, tbY + 49, winW - 2, winH - 83);

        const mW = 636;
        const mH = 304;
        const mX = winX + (winW - mW) / 2;
        const mY = tbY + 56 + (1 - modalAnim) * 18;

        ctx.save();
        ctx.globalAlpha *= modalAnim;
        ctx.shadowColor = 'rgba(0,0,0,0.34)';
        ctx.shadowBlur = 36;
        ctx.shadowOffsetY = 16;
        ctx.fillStyle = '#FFFFFF';
        drawRoundedRectPath(ctx, mX, mY, mW, mH, 12);
        ctx.fill();
        ctx.shadowColor = 'transparent';

        ctx.strokeStyle = 'rgba(37, 99, 235, 0.25)';
        ctx.lineWidth = 1.25;
        drawRoundedRectPath(ctx, mX, mY, mW, mH, 12);
        ctx.stroke();

        // Modal Header
        ctx.textAlign = 'left';
        ctx.font = '600 10.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#2563EB';
        ctx.fillText('ADVANCED AUTOMODE TASK SETUP', mX + 22, mY + 26);

        ctx.font = '700 16px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillStyle = '#0F172A';
        ctx.fillText(
          'Tell AutoMode your writing tone & full instructions',
          mX + 22,
          mY + 48
        );

        // 1. Writing Tone Profile for every single assignment
        ctx.font = '600 11px "DM Sans", system-ui, sans-serif';
        ctx.fillStyle = '#475569';
        ctx.fillText(
          'YOUR WRITING TONE (SAVED FOR EVERY ASSIGNMENT)',
          mX + 22,
          mY + 76
        );

        const tones = [
          { label: 'Natural Undergraduate', active: tonePicked, x: mX + 22, w: 176 },
          { label: 'Concise & Analytical', active: false, x: mX + 206, w: 164 },
          { label: 'Academic Formal', active: false, x: mX + 378, w: 132 },
        ];
        tones.forEach((tn) => {
          if (tn.active) {
            ctx.save();
            ctx.shadowColor = 'rgba(37, 99, 235, 0.28)';
            ctx.shadowBlur = 12;
            ctx.fillStyle = '#0F172A';
            drawRoundedRectPath(ctx, tn.x, mY + 86, tn.w, 30, 7);
            ctx.fill();
            ctx.restore();
          } else {
            ctx.fillStyle = '#F8FAFC';
            drawRoundedRectPath(ctx, tn.x, mY + 86, tn.w, 30, 7);
            ctx.fill();
          }

          ctx.strokeStyle = tn.active ? '#2563EB' : 'rgba(15,23,42,0.12)';
          ctx.lineWidth = tn.active ? 1.5 : 1;
          drawRoundedRectPath(ctx, tn.x, mY + 86, tn.w, 30, 7);
          ctx.stroke();

          ctx.font = '500 11.5px "DM Sans", system-ui, sans-serif';
          ctx.fillStyle = tn.active ? '#FFFFFF' : '#334155';
          ctx.fillText(tn.label, tn.x + 12, mY + 105);
        });

        // Tone Voice Note line
        ctx.fillStyle = tonePicked ? '#EFF6FF' : '#F8FAFC';
        drawRoundedRectPath(ctx, mX + 22, mY + 124, mW - 44, 34, 7);
        ctx.fill();
        ctx.strokeStyle = tonePicked ? 'rgba(37,99,235,0.28)' : 'rgba(15,23,42,0.08)';
        drawRoundedRectPath(ctx, mX + 22, mY + 124, mW - 44, 34, 7);
        ctx.stroke();

        ctx.font = '400 11.5px "DM Sans", system-ui, sans-serif';
        ctx.fillStyle = '#1E293B';
        ctx.fillText(
          'Tone rule: Direct, clear student phrasing, active verbs, zero robotic buzzwords.',
          mX + 34,
          mY + 145
        );

        // 2. Full Task Instructions Box before starting
        ctx.font = '600 11px "DM Sans", system-ui, sans-serif';
        ctx.fillStyle = '#475569';
        ctx.fillText('FULL TASK INSTRUCTIONS', mX + 22, mY + 180);

        ctx.save();
        if (instrTypedP > 0 && instrTypedP < 1) {
          ctx.shadowColor = 'rgba(37, 99, 235, 0.2)';
          ctx.shadowBlur = 12;
        }
        ctx.fillStyle = '#FFFFFF';
        drawRoundedRectPath(ctx, mX + 22, mY + 188, mW - 44, 58, 8);
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = instrTypedP > 0 ? '#2563EB' : 'rgba(15,23,42,0.14)';
        ctx.lineWidth = instrTypedP > 0 ? 1.5 : 1;
        drawRoundedRectPath(ctx, mX + 22, mY + 188, mW - 44, 58, 8);
        ctx.stroke();

        const fullInstr =
          'Read the full Week 06 article, strip out filler, answer Q1–Q4 in my exact writing tone, and save 3 clear takeaways to Notes.';
        const shownInstr = fullInstr.slice(
          0,
          Math.round(instrTypedP * fullInstr.length)
        );
        ctx.font = '400 12px "DM Sans", system-ui, sans-serif';
        ctx.fillStyle = '#0F172A';
        const endInstrY = drawWrappedLines(
          ctx,
          shownInstr,
          mX + 34,
          mY + 210,
          mW - 68,
          18
        );

        if (instrTypedP > 0.02 && instrTypedP < 0.99) {
          const lastEst = shownInstr.length > 76 ? shownInstr.slice(76) : shownInstr;
          ctx.fillStyle = '#2563EB';
          ctx.fillRect(
            mX + 36 + ctx.measureText(lastEst).width,
            endInstrY - 31,
            2,
            15
          );
        }

        // Primary CTA button: Start Advanced AutoMode with light sheen sweep
        const goX = mX + mW - 226;
        const goY = mY + 258;
        ctx.save();
        ctx.shadowColor = taskStarted
          ? 'rgba(5, 150, 105, 0.35)'
          : 'rgba(37, 99, 235, 0.32)';
        ctx.shadowBlur = 14;
        ctx.fillStyle = taskStarted ? '#059669' : '#2563EB';
        drawRoundedRectPath(ctx, goX, goY, 204, 34, 8);
        ctx.fill();
        ctx.restore();

        // Specular sheen sweeping across launch CTA right before click
        if (t >= 9100 && t < 10150) {
          const sp = clamp01((t - 9100) / 850);
          ctx.save();
          drawRoundedRectPath(ctx, goX, goY, 204, 34, 8);
          ctx.clip();
          const shine = ctx.createLinearGradient(
            goX + sp * 220 - 40,
            goY,
            goX + sp * 220 + 20,
            goY + 34
          );
          shine.addColorStop(0, 'rgba(255,255,255,0)');
          shine.addColorStop(0.5, 'rgba(255,255,255,0.34)');
          shine.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = shine;
          ctx.fillRect(goX, goY, 204, 34);
          ctx.restore();
        }

        ctx.textAlign = 'center';
        ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(
          taskStarted ? '✓ Starting AutoMode…' : 'Start Advanced AutoMode →',
          goX + 102,
          goY + 21
        );

        ctx.restore();
      }

      // Snappy, high-pop cursor choreography in Act 1
      let curX = 240;
      let curY = 300;
      let curTrail: { x: number; y: number }[] = [];
      let curMode: 'arrow' | 'ibeam' = 'arrow';
      let badge: string | undefined;

      const evalPos = (ms: number) => {
        if (ms < 5550) {
          const m = easeInOutCubic(clamp01((ms - 2850) / 1700));
          return quadBezierPoint(
            { x: 240, y: 310 },
            { x: 460, y: 185 },
            { x: btnX + 142, y: btnY + 17 },
            m
          );
        }
        if (ms < 7480) {
          const m = easeInOutCubic(clamp01((ms - 5950) / 1150));
          return quadBezierPoint(
            { x: btnX + 142, y: btnY + 17 },
            { x: 490, y: 205 },
            { x: 268, y: 274 },
            m
          );
        }
        if (ms < 9250) {
          const m = easeInOutCubic(clamp01((ms - 7480) / 480));
          return quadBezierPoint(
            { x: 268, y: 274 },
            { x: 300, y: 330 },
            { x: 360, y: 374 },
            m
          );
        }
        const m = easeInOutCubic(clamp01((ms - 9250) / 720));
        return quadBezierPoint(
          { x: 360, y: 374 },
          { x: 520, y: 410 },
          { x: 676, y: 444 },
          m
        );
      };

      if (t >= 2700) {
        const pNow = evalPos(t);
        curX = pNow.x;
        curY = pNow.y;
        curTrail = sampleCursorTrail(evalPos, t, 2700);

        if (t >= 7650 && t < 9350) curMode = 'ibeam';
        if (t >= 5050 && t < 5950) badge = 'AutoMode ON';
        else if (t >= 7350 && t < 9250) badge = 'Tone: Natural Student';
        else if (t >= 10150) badge = 'Launching ✓';
      }

      const c1 = evalClickEnvelope(t, 5050);
      const c2 = evalClickEnvelope(t, 7350);
      const c3 = evalClickEnvelope(t, 10150);

      if (t >= 2700) {
        drawCursor(
          ctx,
          {
            x: curX,
            y: curY,
            trail: curTrail,
            opacity: clamp01((t - 2700) / 280) * alpha,
            scale: Math.min(c1.scale, c2.scale, c3.scale),
            mode: curMode,
            clickRipple: Math.max(c1.ripple, c2.ripple, c3.ripple),
            badgeText: badge,
          },
          '#2563EB'
        );
      }

      ctx.restore();
    }
  }

  // =========================================================================
  // ACT 2 (10800 .. 18400ms): Optical Scanner, Bloat Dissolution & Flying Copy Packet
  // =========================================================================
  if (t >= 10800 && t < 18400) {
    const local = t - 10800; // 0 .. 7600ms
    const winIn = easeOutExpo(clamp01(local / 620));
    const winOut = easeInOutCubic(clamp01((local - 7000) / 600));
    const alpha = winIn * (1 - winOut);

    const scrollT = easeInOutCubic(clamp01((local - 550) / 2650));
    const copyDrag = easeInOutCubic(clamp01((local - 4150) / 1100));
    const copiedDone = local >= 5450;

    ctx.save();
    ctx.globalAlpha = alpha;
    applyWindowCamera(ctx, W, H, winIn, winOut, t);

    ctx.textAlign = 'center';
    ctx.font = '500 13.5px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = copiedDone ? '#34D399' : '#93C5FD';
    ctx.fillText(
      copiedDone
        ? 'Prompt copied & article read — AutoMode strips bloat and answers in your voice'
        : local < 3650
        ? 'AutoMode scans the article on its own — cutting 88% filler and extracting key insights'
        : 'AutoMode highlights and copies the assignment prompt cleanly',
      W / 2,
      52
    );

    const winX = 76;
    const winY = 68 + (1 - winIn) * 14;
    const winW = 808;
    const winH = 408;
    drawMacWindowChrome(
      ctx,
      winX,
      winY,
      winW,
      winH,
      'NEUR 201 · AutoMode Reading & Extraction',
      copiedDone
        ? 'Copied · Tone Locked'
        : local < 3650
        ? 'Scanning Article…'
        : 'Copying Prompt…',
      copiedDone ? '#059669' : '#2563EB',
      t,
      copiedDone ? '#059669' : '#2563EB'
    );

    const ribY = winY + 34;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(winX + 1, ribY, winW - 2, 40);

    drawClassmateMark(ctx, winX + 26, ribY + 20, 0.16, '#F8FAFC', '#E86A42', 1, 1);
    ctx.textAlign = 'left';
    ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText('AutoMode Active · Natural Student Tone', winX + 46, ribY + 24);

    drawActiveCadenceBars(ctx, winX + 306, ribY + 20, t, !copiedDone, '#60A5FA');

    ctx.textAlign = 'right';
    ctx.font = '400 11px "JetBrains Mono", monospace';
    ctx.fillStyle = copiedDone ? '#34D399' : '#93C5FD';
    const readPct = Math.round(lerp(18, 100, scrollT));
    ctx.fillText(
      copiedDone
        ? '✓ Article read (100%)  ·  ✓ Bloat cut (88%)  ·  ✓ Prompt copied'
        : `Reading & filtering… ${readPct}%   ·   Cutting 88% bloat`,
      winX + winW - 20,
      ribY + 24
    );

    // Left: Scrolling Article with Optical Laser Scanner + Bloat Strikethrough
    const artX = winX + 22;
    const artY = ribY + 54;
    const artW = 420;
    const artH = 296;

    ctx.save();
    drawRoundedRectPath(ctx, artX, artY, artW, artH, 10);
    ctx.fillStyle = '#FAFAF8';
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.09)';
    ctx.stroke();
    ctx.clip();

    const scrollOffset = scrollT * 138;
    const baseArtY = artY + 26 - scrollOffset;

    ctx.textAlign = 'left';
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#2563EB';
    ctx.fillText('SECTION 01 · CORE MECHANISM', artX + 18, baseArtY);

    // Filler paragraph 1 gets visually dimmed & struck through as scanner passes
    const strip1 = clamp01((scrollT - 0.04) / 0.2);
    ctx.save();
    ctx.globalAlpha *= lerp(1, 0.34, strip1);
    ctx.font = '400 12px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = '#475569';
    let ay = drawWrappedLines(
      ctx,
      'Introductory course overview and historical lab context precede the primary finding on memory consolidation.',
      artX + 18,
      baseArtY + 24,
      artW - 44,
      18
    );
    ctx.restore();
    if (strip1 > 0.05) {
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.2;
      [baseArtY + 20, baseArtY + 38].forEach((ly, li) => {
        const wLine = li === 0 ? (artW - 56) * strip1 : 196 * strip1;
        ctx.beginPath();
        ctx.moveTo(artX + 18, ly);
        ctx.lineTo(artX + 18 + wLine, ly);
        ctx.stroke();
      });
    }

    // Key Point 1 with luminous cobalt highlight & left accent indicator
    const h1 = clamp01((scrollT - 0.14) / 0.25);
    if (h1 > 0.02) {
      ctx.fillStyle = `rgba(37, 99, 235, ${0.13 * h1})`;
      drawRoundedRectPath(ctx, artX + 14, ay + 4, (artW - 38) * easeOutExpo(h1), 46, 6);
      ctx.fill();
      ctx.fillStyle = `rgba(37, 99, 235, ${h1})`;
      drawRoundedRectPath(ctx, artX + 14, ay + 8, 3, 38, 1.5);
      ctx.fill();
    }
    ctx.font = '600 12.5px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = '#0F172A';
    ay = drawWrappedLines(
      ctx,
      'Key Point 1: Active recall forces synaptic firing and builds 2.4× stronger retention than passive rereading.',
      artX + 24,
      ay + 22,
      artW - 52,
      18
    );

    // Stripped bloat pill badge
    ay += 14;
    const strip2 = clamp01((scrollT - 0.32) / 0.22);
    ctx.fillStyle = strip2 > 0.5 ? '#FEF2F2' : '#F1F5F9';
    drawRoundedRectPath(ctx, artX + 14, ay - 11, artW - 38, 24, 6);
    ctx.fill();
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = strip2 > 0.5 ? '#DC2626' : '#64748B';
    ctx.fillText(
      strip2 > 0.5
        ? '✕ STRIPPED 1,920 WORDS OF SYLLABUS FILLER BLOAT'
        : 'Filtering redundant footnotes & filler…',
      artX + 24,
      ay + 5
    );

    ay += 24;
    const h2 = clamp01((scrollT - 0.5) / 0.25);
    if (h2 > 0.02) {
      ctx.fillStyle = `rgba(232, 106, 66, ${0.14 * h2})`;
      drawRoundedRectPath(ctx, artX + 14, ay - 10, (artW - 38) * easeOutExpo(h2), 46, 6);
      ctx.fill();
      ctx.fillStyle = `rgba(232, 106, 66, ${h2})`;
      drawRoundedRectPath(ctx, artX + 14, ay - 6, 3, 38, 1.5);
      ctx.fill();
    }
    ctx.font = '600 12.5px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = '#0F172A';
    ay = drawWrappedLines(
      ctx,
      'Key Point 2: Spacing review at 24h and 72h stabilizes myelin sheaths around newly learned circuits.',
      artX + 24,
      ay + 8,
      artW - 52,
      18
    );

    ay += 14;
    ctx.font = '600 12px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = '#059669';
    ctx.fillText(
      '✓ Article read through — core insights synced for Notes',
      artX + 18,
      ay + 10
    );

    // Animated optical scan beam sweeping down the article during reading phase
    if (scrollT > 0.01 && scrollT < 0.99) {
      const scanY = artY + 18 + scrollT * (artH - 36);
      const beamGrad = ctx.createLinearGradient(artX, scanY - 26, artX, scanY + 6);
      beamGrad.addColorStop(0, 'rgba(37, 99, 235, 0)');
      beamGrad.addColorStop(0.75, 'rgba(37, 99, 235, 0.14)');
      beamGrad.addColorStop(1, 'rgba(37, 99, 235, 0.48)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(artX, scanY - 26, artW - 12, 30);

      ctx.fillStyle = '#3B82F6';
      ctx.fillRect(artX + 8, scanY, artW - 22, 2);
    }

    ctx.fillStyle = 'rgba(15,23,42,0.18)';
    drawRoundedRectPath(
      ctx,
      artX + artW - 10,
      artY + 12 + scrollT * 176,
      4,
      78,
      2
    );
    ctx.fill();

    ctx.restore();

    // Right: Prompt Selection, Copy & Flying Packet Transfer
    const qX = artX + artW + 18;
    const qY = artY;
    const qW = winW - 44 - artW - 18;
    const qH = 296;

    ctx.fillStyle = '#FFFFFF';
    drawRoundedRectPath(ctx, qX, qY, qW, qH, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.09)';
    drawRoundedRectPath(ctx, qX, qY, qW, qH, 10);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#64748B';
    ctx.fillText('QUESTION 1 OF 4', qX + 18, qY + 28);

    if (copyDrag > 0.02) {
      ctx.fillStyle = copiedDone
        ? 'rgba(16, 185, 129, 0.16)'
        : 'rgba(37, 99, 235, 0.2)';
      drawRoundedRectPath(
        ctx,
        qX + 16,
        qY + 42,
        (qW - 32) * copyDrag,
        46,
        5
      );
      ctx.fill();
    }

    ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#0F172A';
    ctx.fillText('Compare passive rereading vs. active', qX + 18, qY + 58);
    ctx.fillText('retrieval based on the study.', qX + 18, qY + 78);

    if (copiedDone) {
      const pop = easeOutBack(clamp01((local - 5450) / 300));
      ctx.save();
      ctx.globalAlpha *= pop;
      ctx.fillStyle = '#ECFDF5';
      drawRoundedRectPath(ctx, qX + 18, qY + 100, 176, 26, 6);
      ctx.fill();
      ctx.strokeStyle = '#10B981';
      drawRoundedRectPath(ctx, qX + 18, qY + 100, 176, 26, 6);
      ctx.stroke();

      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#059669';
      ctx.fillText('✓ Prompt Copied · Auto', qX + 28, qY + 117);
      ctx.restore();
    }

    ctx.fillStyle = copiedDone ? '#F0FDF4' : '#F8FAFC';
    drawRoundedRectPath(ctx, qX + 18, qY + 144, qW - 36, 128, 8);
    ctx.fill();
    ctx.strokeStyle = copiedDone ? 'rgba(16,185,129,0.4)' : 'rgba(15,23,42,0.08)';
    drawRoundedRectPath(ctx, qX + 18, qY + 144, qW - 36, 128, 8);
    ctx.stroke();

    ctx.font = '400 11.5px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = copiedDone ? '#047857' : '#94A3B8';
    ctx.fillText(
      copiedDone ? 'Applying Natural Student Tone…' : 'Answer box (waiting)',
      qX + 30,
      qY + 172
    );

    // Animated flying copied prompt packet arcing from prompt card into answer box
    if (local >= 5450 && local <= 6650) {
      const fp = easeInOutCubic(clamp01((local - 5450) / 850));
      const packetPt = quadBezierPoint(
        { x: qX + qW - 45, y: qY + 72 },
        { x: qX + qW + 18, y: qY + 128 },
        { x: qX + 104, y: qY + 184 },
        fp
      );
      ctx.save();
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(qX + qW - 45, qY + 72);
      ctx.quadraticCurveTo(qX + qW + 18, qY + 128, qX + 104, qY + 184);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.shadowColor = 'rgba(16, 185, 129, 0.45)';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#059669';
      drawRoundedRectPath(ctx, packetPt.x - 16, packetPt.y - 10, 32, 20, 6);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('Q1', packetPt.x, packetPt.y + 3);
      ctx.restore();
    }

    const evalPos2 = (ms: number) => {
      const loc = ms - 10800;
      const sc = easeInOutCubic(clamp01((loc - 550) / 2650));
      const cp = easeInOutCubic(clamp01((loc - 4150) / 1100));
      if (loc < 3350) {
        return {
          x: artX + 210 + Math.sin(sc * Math.PI * 2) * 38,
          y: artY + 95 + sc * 115,
        };
      }
      if (loc < 4150) {
        const m = easeInOutCubic(clamp01((loc - 3350) / 800));
        return quadBezierPoint(
          { x: artX + 210, y: artY + 210 },
          { x: artX + 380, y: qY + 115 },
          { x: qX + 22, y: qY + 62 },
          m
        );
      }
      if (loc < 5350) {
        return {
          x: lerp(qX + 22, qX + qW - 34, cp),
          y: lerp(qY + 56, qY + 76, cp),
        };
      }
      const m = easeInOutCubic(clamp01((loc - 5450) / 900));
      return quadBezierPoint(
        { x: qX + qW - 34, y: qY + 76 },
        { x: qX + 180, y: qY + 125 },
        { x: qX + 82, y: qY + 174 },
        m
      );
    };

    const pNow2 = evalPos2(t);
    const curTrail2 = sampleCursorTrail(evalPos2, t, 10800);
    const curMode2: 'arrow' | 'ibeam' =
      local >= 3900 && local < 5400 ? 'ibeam' : 'arrow';
    const badge2 =
      local < 3350
        ? 'Reading article…'
        : local < 5450
        ? 'Copying prompt…'
        : 'Copied ✓';

    const clickCopy = evalClickEnvelope(t, 10800 + 5450);
    drawCursor(
      ctx,
      {
        x: pNow2.x,
        y: pNow2.y,
        trail: curTrail2,
        opacity: alpha,
        scale: clickCopy.scale,
        mode: curMode2,
        clickRipple: clickCopy.ripple,
        badgeText: badge2,
      },
      '#2563EB'
    );

    ctx.restore();
  }

  // =========================================================================
  // ACT 3 (18400 .. 27800ms): AutoMode Types Answers in Your Tone While You Step Away
  // =========================================================================
  if (t >= 18400 && t < 27800) {
    const local = t - 18400; // 0 .. 9400ms
    const winIn = easeOutExpo(clamp01(local / 600));
    const winOut = easeInOutCubic(clamp01((local - 8800) / 600));
    const alpha = winIn * (1 - winOut);

    const isPhase2 = local >= 4150;
    const q1TypeP = clamp01((local - 420) / 3000);
    const q1Text =
      'Active recall forces our brains to pull concepts out directly, strengthening retention 2.4x faster than rereading.';

    const q2TypeP = clamp01((local - 4450) / 1350);
    const q3TypeP = clamp01((local - 5900) / 1250);
    const q4Done = local >= 7350;
    const submitted = local >= 8450;

    ctx.save();
    ctx.globalAlpha = alpha;
    applyWindowCamera(ctx, W, H, winIn, winOut, t);

    ctx.textAlign = 'center';
    ctx.font = '500 13.5px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = submitted ? '#34D399' : '#CBD5E1';
    ctx.fillText(
      submitted
        ? 'Submitted automatically in your exact writing tone — zero manual typing'
        : isPhase2
        ? 'Go take a shower or grab coffee — AutoMode finishes every box in your voice'
        : 'AutoMode types natural, direct answers matched to your saved tone',
      W / 2,
      52
    );

    const winX = 76;
    const winY = 68 + (1 - winIn) * 14;
    const winW = 808;
    const winH = 408;
    const completedCount = submitted
      ? 4
      : q4Done
      ? 4
      : q3TypeP > 0.85
      ? 3
      : q2TypeP > 0.85
      ? 2
      : q1TypeP > 0.9
      ? 1
      : 0;

    drawMacWindowChrome(
      ctx,
      winX,
      winY,
      winW,
      winH,
      'NEUR 201 · Auto-Completion in Your Voice',
      submitted
        ? 'Submitted · 4 / 4 Complete'
        : `Tone Matched · ${completedCount} / 4`,
      submitted ? '#059669' : '#2563EB',
      t,
      submitted ? '#059669' : '#2563EB'
    );

    const ribY = winY + 34;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(winX + 1, ribY, winW - 2, 40);
    drawClassmateMark(ctx, winX + 26, ribY + 20, 0.16, '#F8FAFC', '#E86A42', 1, 1);

    ctx.textAlign = 'left';
    ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText('AutoMode · Writing Tone: Natural Student', winX + 46, ribY + 24);

    drawActiveCadenceBars(
      ctx,
      winX + 332,
      ribY + 20,
      t,
      !submitted,
      submitted ? '#34D399' : '#E86A42'
    );

    ctx.textAlign = 'right';
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillStyle = submitted ? '#34D399' : '#93C5FD';
    ctx.fillText(
      submitted
        ? '✓ Submitted  ·  Takeaways sent to Notes'
        : isPhase2
        ? 'Hands-free  ·  Step away anytime'
        : 'Typing directly into assignment…',
      winX + winW - 20,
      ribY + 24
    );

    const contentY = ribY + 54;

    if (!isPhase2) {
      const boxX = winX + 64;
      const boxW = winW - 128;

      ctx.textAlign = 'left';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#2563EB';
      ctx.fillText('QUESTION 1 OF 4 · WRITING IN YOUR TONE', boxX, contentY + 14);

      ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#0F172A';
      ctx.fillText(
        'Compare passive rereading vs. active retrieval based on the study.',
        boxX,
        contentY + 42
      );

      const taY = contentY + 62;
      const taH = 154;
      ctx.save();
      ctx.shadowColor = 'rgba(37, 99, 235, 0.14)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRectPath(ctx, boxX, taY, boxW, taH, 10);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 1.65;
      drawRoundedRectPath(ctx, boxX, taY, boxW, taH, 10);
      ctx.stroke();

      const chars = Math.round(q1TypeP * q1Text.length);
      const shownQ1 = q1Text.slice(0, chars);

      ctx.font = '400 14px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = '#0F172A';
      const endY = drawWrappedLines(
        ctx,
        shownQ1,
        boxX + 20,
        taY + 32,
        boxW - 40,
        24
      );

      if (q1TypeP > 0 && q1TypeP < 1) {
        const lastLineEstimate = shownQ1.length > 74 ? shownQ1.slice(74) : shownQ1;
        const cxCaret = boxX + 22 + ctx.measureText(lastLineEstimate).width;
        const cyCaret = endY - 24 - 14;
        ctx.fillStyle = 'rgba(37, 99, 235, 0.18)';
        drawRoundedRectPath(ctx, cxCaret - 6, cyCaret - 2, 14, 22, 4);
        ctx.fill();
        ctx.fillStyle = '#2563EB';
        ctx.fillRect(cxCaret, cyCaret, 2.2, 18);
      }

      // Live tone progress track along bottom of Q1 box
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(boxX + 20, taY + taH - 18, boxW - 40, 3);
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(boxX + 20, taY + taH - 18, (boxW - 40) * q1TypeP, 3);

      ctx.font = '500 11px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = '#64748B';
      ctx.fillText(
        'Matched to your tone rule · Zero robotic phrasing',
        boxX,
        taY + taH + 34
      );

      const nextBtnX = boxX + boxW - 148;
      const nextBtnY = taY + taH + 14;
      const nextPressed = local >= 3750;
      ctx.fillStyle = nextPressed ? '#1D4ED8' : '#0F172A';
      drawRoundedRectPath(ctx, nextBtnX, nextBtnY, 148, 36, 8);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('Save & Next →', nextBtnX + 74, nextBtnY + 22);

      const evalPos3a = (ms: number) => {
        const loc = ms - 18400;
        if (loc < 420) {
          const m = easeInOutCubic(clamp01(loc / 380));
          return { x: lerp(boxX + 30, boxX + 60, m), y: lerp(taY - 20, taY + 34, m) };
        }
        if (loc < 3300) {
          return { x: boxX + 260, y: taY + 64 };
        }
        const m = easeInOutCubic(clamp01((loc - 3300) / 480));
        return quadBezierPoint(
          { x: boxX + 260, y: taY + 64 },
          { x: boxX + 460, y: taY + 115 },
          { x: nextBtnX + 82, y: nextBtnY + 18 },
          m
        );
      };

      const pNow3a = evalPos3a(t);
      const curTrail3a = sampleCursorTrail(evalPos3a, t, 18400);
      const cNext = evalClickEnvelope(t, 18400 + 3820);

      drawCursor(
        ctx,
        {
          x: pNow3a.x,
          y: pNow3a.y,
          trail: curTrail3a,
          opacity: alpha,
          scale: cNext.scale,
          mode: local < 3450 ? 'ibeam' : 'arrow',
          clickRipple: cNext.ripple,
          badgeText: local < 3400 ? 'Typing in Your Tone…' : 'Next Question',
        },
        '#2563EB'
      );
    } else {
      const leftX = winX + 28;
      const listW = 478;

      const items = [
        {
          q: 'Q1 · Passive vs. Active Retrieval',
          ans: 'Active recall strengthens synaptic circuits 2.4× faster.',
          status: 'done' as const,
          prog: 1,
          doneAt: 4150,
        },
        {
          q: 'Q2 · Synaptic Myelination Timing',
          ans: 'Spaced 24h & 72h reviews stabilize newly formed pathways.',
          status: q2TypeP >= 0.96 ? ('done' as const) : ('typing' as const),
          prog: q2TypeP,
          doneAt: 5750,
        },
        {
          q: 'Q3 · Long-Term Spacing Evidence',
          ans: 'Intervals prevent forgetting curves without marathon cramming.',
          status:
            q3TypeP >= 0.96
              ? ('done' as const)
              : q3TypeP > 0.02
              ? ('typing' as const)
              : ('queued' as const),
          prog: q3TypeP,
          doneAt: 7100,
        },
        {
          q: 'Q4 · Workflow Reflection',
          ans: 'Auto-completing repetitive boxes preserves focus for core ideas.',
          status: q4Done
            ? ('done' as const)
            : local >= 6950
            ? ('typing' as const)
            : ('queued' as const),
          prog: clamp01((local - 6800) / 520),
          doneAt: 7350,
        },
      ];

      items.forEach((item, idx) => {
        const iy = contentY + idx * 64;
        ctx.fillStyle =
          item.status === 'done'
            ? '#F0FDF4'
            : item.status === 'typing'
            ? '#EFF6FF'
            : '#F8FAFC';
        drawRoundedRectPath(ctx, leftX, iy, listW, 56, 8);
        ctx.fill();

        ctx.strokeStyle =
          item.status === 'done'
            ? 'rgba(16, 185, 129, 0.42)'
            : item.status === 'typing'
            ? '#3B82F6'
            : 'rgba(15,23,42,0.08)';
        ctx.lineWidth = item.status === 'typing' ? 1.5 : 1;
        drawRoundedRectPath(ctx, leftX, iy, listW, 56, 8);
        ctx.stroke();

        // Inline progress bar along bottom edge of active card
        if (item.prog > 0.02) {
          ctx.fillStyle =
            item.status === 'done'
              ? 'rgba(5, 150, 105, 0.25)'
              : 'rgba(37, 99, 235, 0.55)';
          drawRoundedRectPath(
            ctx,
            leftX + 2,
            iy + 53,
            (listW - 4) * clamp01(item.prog),
            2.5,
            1.25
          );
          ctx.fill();
        }

        ctx.textAlign = 'left';
        ctx.font = '600 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillStyle = '#0F172A';
        ctx.fillText(item.q, leftX + 14, iy + 22);

        ctx.font = '400 11px "DM Sans", system-ui, sans-serif';
        ctx.fillStyle =
          item.status === 'done'
            ? '#047857'
            : item.status === 'typing'
            ? '#1D4ED8'
            : '#94A3B8';
        const typedAns =
          item.status === 'queued'
            ? 'Queued…'
            : item.ans.slice(0, Math.round(item.prog * item.ans.length));
        ctx.fillText(typedAns, leftX + 14, iy + 40);

        ctx.textAlign = 'right';
        ctx.font = '600 10.5px "JetBrains Mono", monospace';
        ctx.fillStyle =
          item.status === 'done'
            ? '#059669'
            : item.status === 'typing'
            ? '#2563EB'
            : '#94A3B8';
        ctx.fillText(
          item.status === 'done'
            ? 'DONE ✓'
            : item.status === 'typing'
            ? 'TYPING…'
            : 'QUEUED',
          leftX + listW - 14,
          iy + 24
        );

        // Spark pop burst right when each item finishes
        if (local >= item.doneAt && local < item.doneAt + 600) {
          drawSparkBurst(
            ctx,
            leftX + listW - 30,
            iy + 20,
            (local - item.doneAt) / 600,
            ['#10B981', '#34D399', '#2563EB'],
            6,
            20
          );
        }
      });

      const cardX = leftX + listW + 18;
      const cardW = winW - 56 - listW - 18;
      const cardH = 248;

      ctx.fillStyle = '#F8FAFC';
      drawRoundedRectPath(ctx, cardX, contentY, cardW, cardH, 10);
      ctx.fill();
      ctx.strokeStyle = submitted
        ? 'rgba(16, 185, 129, 0.45)'
        : 'rgba(15,23,42,0.09)';
      drawRoundedRectPath(ctx, cardX, contentY, cardW, cardH, 10);
      ctx.stroke();

      // Animated serene pulse emblem inside "Step away anytime" card
      const emCx = cardX + cardW - 36;
      const emCy = contentY + 34;
      const pulsePhase = (local % 1800) / 1800;
      ctx.save();
      ctx.strokeStyle = submitted ? '#10B981' : '#2563EB';
      ctx.globalAlpha *= (1 - pulsePhase) * 0.45;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(emCx, emCy, 8 + pulsePhase * 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = submitted ? '#059669' : '#2563EB';
      ctx.beginPath();
      ctx.arc(emCx, emCy, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      ctx.fillStyle = submitted ? '#059669' : '#2563EB';
      ctx.fillText(
        submitted ? 'COMPLETE' : 'HANDS-FREE',
        cardX + 18,
        contentY + 26
      );

      ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#0F172A';
      ctx.fillText(
        submitted ? 'Submitted cleanly.' : 'Step away anytime.',
        cardX + 18,
        contentY + 52
      );

      ctx.font = '400 12px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = '#475569';
      drawWrappedLines(
        ctx,
        submitted
          ? 'All 4 responses submitted in your writing tone. Key takeaways synced to Notes.'
          : 'Go take a shower or grab coffee—AutoMode completes every answer and saves your Notes.',
        cardX + 18,
        contentY + 76,
        cardW - 36,
        18
      );

      const subBtnX = cardX + 18;
      const subBtnY = contentY + 182;
      const subBtnW = cardW - 36;
      const subBtnH = 40;
      ctx.save();
      if (q4Done || submitted) {
        ctx.shadowColor = submitted
          ? 'rgba(5, 150, 105, 0.35)'
          : 'rgba(37, 99, 235, 0.32)';
        ctx.shadowBlur = 14;
      }
      ctx.fillStyle = submitted ? '#059669' : q4Done ? '#2563EB' : '#CBD5E1';
      drawRoundedRectPath(ctx, subBtnX, subBtnY, subBtnW, subBtnH, 8);
      ctx.fill();
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.font = '600 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(
        submitted ? '✓ Assignment Submitted' : 'Submit Assignment',
        subBtnX + subBtnW / 2,
        subBtnY + 24.5
      );

      if (submitted && local < 9150) {
        drawSparkBurst(
          ctx,
          subBtnX + subBtnW / 2,
          subBtnY + 20,
          (local - 8450) / 700,
          ['#34D399', '#60A5FA', '#E86A42'],
          10,
          44
        );
      }

      const evalPos3b = (ms: number) => {
        const loc = ms - 18400;
        if (loc < 5650) {
          const m = easeInOutCubic(clamp01((loc - 4200) / 880));
          return quadBezierPoint(
            { x: leftX + 140, y: contentY + 95 },
            { x: leftX + 260, y: contentY + 75 },
            { x: leftX + 340, y: contentY + 95 },
            m
          );
        }
        if (loc < 7050) {
          const m = easeInOutCubic(clamp01((loc - 5650) / 800));
          return quadBezierPoint(
            { x: leftX + 340, y: contentY + 95 },
            { x: leftX + 310, y: contentY + 135 },
            { x: leftX + 260, y: contentY + 160 },
            m
          );
        }
        if (loc < 7750) {
          const m = easeInOutCubic(clamp01((loc - 7050) / 600));
          return {
            x: lerp(leftX + 260, leftX + 220, m),
            y: lerp(contentY + 160, contentY + 220, m),
          };
        }
        const m = easeInOutCubic(clamp01((loc - 7750) / 680));
        return quadBezierPoint(
          { x: leftX + 220, y: contentY + 220 },
          { x: leftX + 450, y: contentY + 258 },
          { x: subBtnX + subBtnW / 2, y: subBtnY + 20 },
          m
        );
      };

      const pNow3b = evalPos3b(t);
      const curTrail3b = sampleCursorTrail(evalPos3b, t, 18400);
      const badge3b =
        local < 5650
          ? 'Answering Q2…'
          : local < 7050
          ? 'Answering Q3…'
          : local < 7750
          ? 'Answering Q4…'
          : submitted
          ? 'Submitted ✓'
          : 'Submitting…';

      const cSub = evalClickEnvelope(t, 18400 + 8450);
      drawCursor(
        ctx,
        {
          x: pNow3b.x,
          y: pNow3b.y,
          trail: curTrail3b,
          opacity: alpha,
          scale: cSub.scale,
          mode: 'arrow',
          clickRipple: cSub.ripple,
          badgeText: badge3b,
        },
        '#059669'
      );
    }

    ctx.restore();
  }

  // =========================================================================
  // ACT 4 (27800 .. 34500ms): "You Still Learn Stuff" -> Notes Key Takeaways
  // =========================================================================
  if (t >= 27800 && t < 34500) {
    const local = t - 27800; // 0 .. 6700ms
    const winIn = easeOutExpo(clamp01(local / 640));
    const winOut = easeInOutCubic(clamp01((local - 6100) / 600));
    const alpha = winIn * (1 - winOut);

    const k1 = easeOutBack(clamp01((local - 850) / 620));
    const k2 = easeOutBack(clamp01((local - 1850) / 620));
    const k3 = easeOutBack(clamp01((local - 2850) / 620));
    const btnClicked = local >= 4600;

    ctx.save();
    ctx.globalAlpha = alpha;
    applyWindowCamera(ctx, W, H, winIn, winOut, t);

    ctx.textAlign = 'center';
    ctx.font = '500 13.5px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = '#34D399';
    ctx.fillText(
      'You still learn what matters — AutoMode writes the key takeaways straight into Notes',
      W / 2,
      52
    );

    const winX = 76;
    const winY = 68 + (1 - winIn) * 14;
    const winW = 808;
    const winH = 408;
    drawMacWindowChrome(
      ctx,
      winX,
      winY,
      winW,
      winH,
      'Classmate Desktop · Notes',
      'Saved from NEUR 201',
      '#059669',
      t,
      '#059669'
    );

    const sideW = 204;
    ctx.fillStyle = '#F6F7F9';
    ctx.fillRect(winX + 1, winY + 35, sideW, winH - 36);
    ctx.strokeStyle = 'rgba(15,23,42,0.08)';
    ctx.beginPath();
    ctx.moveTo(winX + sideW, winY + 35);
    ctx.lineTo(winX + sideW, winY + winH - 1);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#64748B';
    ctx.fillText('CLASSMATE NOTES', winX + 18, winY + 64);

    const notesList = [
      { title: 'NEUR 201 · Recall Study', sub: 'Written by AutoMode', active: true },
      { title: 'MATH 204 · Integrals', sub: '3 key takeaways', active: false },
      { title: 'ECON 102 · Inflation', sub: '2 min summary', active: false },
    ];
    notesList.forEach((nl, idx) => {
      const ny = winY + 80 + idx * 54;
      if (nl.active) {
        ctx.fillStyle = '#FFFFFF';
        drawRoundedRectPath(ctx, winX + 12, ny, sideW - 24, 46, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.32)';
        drawRoundedRectPath(ctx, winX + 12, ny, sideW - 24, 46, 8);
        ctx.stroke();
      }
      ctx.font = nl.active
        ? '600 12px "Plus Jakarta Sans", system-ui, sans-serif'
        : '500 12px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = nl.active ? '#0F172A' : '#64748B';
      ctx.fillText(nl.title, winX + 22, ny + 20);
      ctx.font = '400 10.5px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = nl.active ? '#2563EB' : '#94A3B8';
      ctx.fillText(nl.sub, winX + 22, ny + 36);
    });

    const learnBtnX = winX + 16;
    const learnBtnY = winY + winH - 64;
    const learnBtnW = sideW - 32;
    ctx.save();
    if (btnClicked) {
      ctx.shadowColor = 'rgba(16, 185, 129, 0.35)';
      ctx.shadowBlur = 14;
    }
    ctx.fillStyle = btnClicked ? '#059669' : '#EFF6FF';
    drawRoundedRectPath(ctx, learnBtnX, learnBtnY, learnBtnW, 42, 9);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = btnClicked ? '#059669' : '#93C5FD';
    drawRoundedRectPath(ctx, learnBtnX, learnBtnY, learnBtnW, 42, 9);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = btnClicked ? '#FFFFFF' : '#1D4ED8';
    ctx.fillText('✓ You still learn stuff', learnBtnX + learnBtnW / 2, learnBtnY + 25);

    if (btnClicked && local < 5350) {
      drawSparkBurst(
        ctx,
        learnBtnX + learnBtnW / 2,
        learnBtnY + 21,
        (local - 4600) / 750,
        ['#34D399', '#2563EB', '#E86A42'],
        10,
        36
      );
    }

    const mainX = winX + sideW + 30;
    const mainY = winY + 64;
    const mainW = winW - sideW - 60;

    ctx.textAlign = 'left';
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#059669';
    ctx.fillText(
      'AUTO-DISTILLED NOTES  ·  ZERO ASSIGNMENT BLOAT',
      mainX,
      mainY
    );

    ctx.font = '700 21px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#0F172A';
    ctx.fillText(
      'Neuroplasticity & Recall — Key Takeaways',
      mainX,
      mainY + 32
    );

    ctx.font = '400 12.5px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = '#64748B';
    ctx.fillText(
      'Written in your tone (4/4 submitted). Here is everything worth learning:',
      mainX,
      mainY + 56
    );

    const takeaways = [
      {
        num: '01',
        title: 'Active recall beats passive rereading by 2.4×',
        detail:
          'Testing yourself forces neural retrieval pathways to fire, instead of giving a fluency illusion.',
        accent: '#2563EB',
        tVal: k1,
      },
      {
        num: '02',
        title: 'Spaced intervals (24h & 72h) trigger myelination',
        detail:
          'Reviewing in short gaps insulates active brain circuits far better than single marathon sessions.',
        accent: '#E86A42',
        tVal: k2,
      },
      {
        num: '03',
        title: 'Zero bloat, full comprehension in 30 seconds',
        detail:
          'AutoMode removed syllabus filler while preserving every essential idea inside Notes.',
        accent: '#059669',
        tVal: k3,
      },
    ];

    takeaways.forEach((tk, idx) => {
      if (tk.tVal <= 0.02) return;
      const ky = mainY + 80 + idx * 76 + (1 - tk.tVal) * 12;
      ctx.save();
      ctx.globalAlpha *= clamp01(tk.tVal);

      // Luminous connector line from active note card into takeaway
      ctx.strokeStyle = tk.accent;
      ctx.globalAlpha *= 0.28;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(winX + sideW - 12, winY + 103);
      ctx.bezierCurveTo(
        winX + sideW + 10,
        winY + 103,
        mainX - 18,
        ky + 32,
        mainX,
        ky + 32
      );
      ctx.stroke();
      ctx.globalAlpha = alpha * clamp01(tk.tVal);

      ctx.fillStyle = '#F8FAFC';
      drawRoundedRectPath(ctx, mainX, ky, mainW, 66, 9);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15,23,42,0.09)';
      drawRoundedRectPath(ctx, mainX, ky, mainW, 66, 9);
      ctx.stroke();

      ctx.fillStyle = tk.accent;
      drawRoundedRectPath(ctx, mainX + 12, ky + 14, 24, 20, 5);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(tk.num, mainX + 24, ky + 27.5);

      ctx.textAlign = 'left';
      ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#0F172A';
      ctx.fillText(tk.title, mainX + 48, ky + 25);

      ctx.font = '400 11.5px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText(tk.detail, mainX + 48, ky + 45);

      ctx.restore();
    });

    const evalPos4 = (ms: number) => {
      const loc = ms - 27800;
      const m = easeInOutCubic(clamp01((loc - 3200) / 1250));
      return quadBezierPoint(
        { x: mainX + 260, y: mainY + 180 },
        { x: mainX + 60, y: learnBtnY - 30 },
        { x: learnBtnX + learnBtnW / 2 + 12, y: learnBtnY + 21 },
        m
      );
    };
    const pNow4 = evalPos4(t);
    const curTrail4 = sampleCursorTrail(evalPos4, t, 27800);
    const cLearn = evalClickEnvelope(t, 27800 + 4600);
    drawCursor(
      ctx,
      {
        x: pNow4.x,
        y: pNow4.y,
        trail: curTrail4,
        opacity: alpha,
        scale: cLearn.scale,
        mode: 'arrow',
        clickRipple: cLearn.ripple,
        badgeText: btnClicked ? 'Saved in Notes ✓' : undefined,
      },
      '#059669'
    );

    ctx.restore();
  }

  // =========================================================================
  // ACT 5 (34500 .. 38000ms): Closing Value Prop & Glass Impact Cards
  // =========================================================================
  if (t >= 34500) {
    const local = t - 34500;
    const fin = easeOutExpo(clamp01(local / 850));
    const markReveal = easeOutQuart(clamp01(local / 900));

    ctx.save();
    ctx.globalAlpha = fin;

    // Soft rotating halo rays behind the final Classmate mark
    ctx.save();
    ctx.translate(W / 2, 146);
    ctx.rotate(local * 0.00028);
    for (let ray = 0; ray < 8; ray++) {
      ctx.rotate(Math.PI / 4);
      const rayGrad = ctx.createLinearGradient(0, 0, 145, 0);
      rayGrad.addColorStop(0, 'rgba(96, 165, 250, 0.16)');
      rayGrad.addColorStop(1, 'rgba(96, 165, 250, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(145, -24);
      ctx.lineTo(145, 24);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    drawClassmateMark(
      ctx,
      W / 2,
      146,
      0.9,
      '#F8FAFC',
      '#E86A42',
      1,
      markReveal
    );

    ctx.textAlign = 'center';
    ctx.font = '700 46px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText('AutoMode', W / 2, 236 + (1 - fin) * 12);

    ctx.font = '500 17px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(
      'Skip the assignment bloat. Write in your tone. Keep the learning.',
      W / 2,
      274 + (1 - fin) * 8
    );

    // Three Glass User Impact Stat Cards with Staggered Pop
    const endStats = [
      {
        val: '42 min saved',
        desc: 'Per reading assignment',
        cx: 248,
        accent: '#34D399',
        delay: 280,
      },
      {
        val: '88% bloat cut',
        desc: 'Zero filler busywork',
        cx: 480,
        accent: '#60A5FA',
        delay: 420,
      },
      {
        val: 'Your voice · Notes',
        desc: '100% tone & takeaways',
        cx: 712,
        accent: '#E86A42',
        delay: 560,
      },
    ];

    endStats.forEach((es) => {
      const sp = easeOutBack(clamp01((local - es.delay) / 560));
      if (sp <= 0.02) return;
      const cw = 212;
      const ch = 76;
      const bx = es.cx - cw / 2;
      const by = 316 + (1 - sp) * 14;

      ctx.save();
      ctx.globalAlpha *= clamp01(sp);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
      drawRoundedRectPath(ctx, bx, by, cw, ch, 12);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      drawRoundedRectPath(ctx, bx, by, cw, ch, 12);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(es.val, es.cx, by + 34);

      ctx.font = '500 12px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = es.accent;
      ctx.fillText(es.desc, es.cx, by + 56);
      ctx.restore();
    });

    ctx.restore();
  }

  // Persistent Bottom Value Proposition & User Productivity Stats Bar
  drawBottomValueBar(ctx, W, H, t);

  ctx.restore();
}

/**
 * Exports the 38.0s AutoMode Intro Video directly as 1920x1080 60fps .webm
 */
export async function exportAutoModeVideo(options: {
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
      reject(new Error('AutoMode video export encountered an error.'));
    };
  });

  recorder.start();

  const durationMs = AUTO_MODE_DURATION_MS;
  const holdAtEndMs = 1100;
  const totalRenderMs = durationMs + holdAtEndMs;
  const startWall = performance.now();

  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsed = performance.now() - startWall;
      const clampedMs = Math.min(durationMs, elapsed);
      renderAutoModeFrame(ctx, width, height, clampedMs, options.darkMode);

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
