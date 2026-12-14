import {
  AnimationCut,
  evaluateSignatureBoot,
  SIGNATURE_DURATION_MS,
  SplinePath,
  STORY_DURATION_MS,
} from './logoGeometry';
import { renderStoryCutFrame } from './storyCut';

export interface ExportOptions {
  darkMode: boolean;
  cut: AnimationCut;
  onProgress: (pct: number) => void;
}

function drawSpline(
  ctx: CanvasRenderingContext2D,
  spline: SplinePath,
  color: string,
  width: number,
  opacity: number
) {
  if (opacity <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(spline.start.x, spline.start.y);
  for (const seg of spline.segments) {
    ctx.bezierCurveTo(
      seg.c1.x,
      seg.c1.y,
      seg.c2.x,
      seg.c2.y,
      seg.end.x,
      seg.end.y
    );
  }
  ctx.stroke();
  ctx.restore();
}

export async function exportLaunchVideo(options: ExportOptions): Promise<Blob> {
  const isStory = options.cut === 'story';
  const width = isStory ? 1920 : 1280;
  const height = isStory ? 1080 : 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas for video rendering.');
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
    videoBitsPerSecond: isStory ? 8_000_000 : 6_000_000,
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
      reject(new Error('Video recording encountered an error.'));
    };
  });

  const bg = options.darkMode ? '#0B0C0F' : '#FBFBF9';
  const ink = options.darkMode ? '#F3F4F6' : '#1E2226';
  const terracotta = options.darkMode ? '#E86A42' : '#D85A34';

  recorder.start();

  const durationMs = isStory ? STORY_DURATION_MS : SIGNATURE_DURATION_MS;
  const holdAtEndMs = isStory ? 1100 : 700;
  const totalRenderMs = durationMs + holdAtEndMs;
  const startWall = performance.now();

  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsed = performance.now() - startWall;
      const clampedTimelineMs = Math.min(durationMs, elapsed);

      if (isStory) {
        renderStoryCutFrame(ctx, width, height, clampedTimelineMs, options.darkMode);
      } else {
        const frame = evaluateSignatureBoot(clampedTimelineMs);

        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        const stageScaleFactor = 1.55;
        const stageW = 400 * stageScaleFactor;
        const stageH = 260 * stageScaleFactor;
        const offsetX = (width - stageW) / 2;
        const offsetY = (height - stageH) / 2 - 10;

        ctx.save();
        ctx.translate(offsetX, offsetY);
        ctx.scale(stageScaleFactor, stageScaleFactor);
        ctx.translate(200, 130 + frame.logoOffsetY);
        ctx.scale(frame.stageScale, frame.stageScale);
        ctx.translate(-200, -130);

        if (frame.voiceRippleOpacity > 0.01) {
          ctx.save();
          ctx.strokeStyle = terracotta;
          ctx.lineWidth = 1.85;
          ctx.globalAlpha =
            frame.voiceRippleOpacity * (1 - frame.voiceRippleProgress) * 0.78;
          ctx.beginPath();
          ctx.arc(
            frame.dotPos.x,
            frame.dotPos.y,
            8 + frame.voiceRippleProgress * 56,
            0,
            Math.PI * 2
          );
          ctx.stroke();

          if (frame.voiceRippleProgress > 0.08) {
            ctx.lineWidth = 1.1;
            ctx.globalAlpha =
              frame.voiceRippleOpacity * (1 - frame.voiceRippleProgress) * 0.46;
            ctx.beginPath();
            ctx.arc(
              frame.dotPos.x,
              frame.dotPos.y,
              6 + Math.max(0, frame.voiceRippleProgress - 0.08) * 38,
              0,
              Math.PI * 2
            );
            ctx.stroke();
          }
          ctx.restore();
        }

        drawSpline(
          ctx,
          frame.leftCradle,
          ink,
          frame.strokeWidth,
          frame.leftCradleOpacity
        );
        drawSpline(
          ctx,
          frame.centerSweep,
          ink,
          frame.strokeWidth,
          frame.centerSweepOpacity
        );
        drawSpline(
          ctx,
          frame.rightCorner,
          ink,
          frame.strokeWidth,
          frame.rightCornerOpacity
        );
        drawSpline(
          ctx,
          frame.wakeArc,
          terracotta,
          frame.strokeWidth,
          frame.wakeArcOpacity
        );

        if (frame.dotOpacity > 0.01 && frame.dotRadius > 0.05) {
          ctx.save();
          ctx.globalAlpha = frame.dotOpacity;
          ctx.fillStyle = terracotta;
          ctx.beginPath();
          ctx.arc(frame.dotPos.x, frame.dotPos.y, frame.dotRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        if (frame.finalPulseProgress > 0 && frame.finalPulseProgress < 1) {
          ctx.save();
          ctx.strokeStyle = terracotta;
          ctx.lineWidth = 1.35;
          ctx.globalAlpha = Math.pow(1 - frame.finalPulseProgress, 1.5) * 0.48;
          ctx.beginPath();
          ctx.arc(
            200,
            130,
            58 + frame.finalPulseProgress * 46,
            0,
            Math.PI * 2
          );
          ctx.stroke();
          ctx.restore();
        }

        if (frame.wordmarkOpacity > 0.01) {
          ctx.save();
          ctx.globalAlpha = frame.wordmarkOpacity;
          ctx.fillStyle = ink;
          ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Classmate', 200, 224);
          ctx.restore();
        }

        ctx.restore();
      }

      options.onProgress(Math.min(99, Math.round((elapsed / totalRenderMs) * 100)));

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
