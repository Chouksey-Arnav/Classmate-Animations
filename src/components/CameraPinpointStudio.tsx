import React, { useEffect, useRef, useState } from 'react';
import { Camera, Pause, Play, RotateCcw, VideoOff, Volume2, VolumeX } from 'lucide-react';
import { soundscape } from '../animation/soundscape';
import {
  CAMERA_LOCK_DURATION_MS,
  CameraOpticalLockStage,
  OPTICAL_WORKSHEETS,
} from './CameraOpticalLockStage';

interface CameraPinpointStudioProps {
  darkMode: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

const CAMERA_PHASES = [
  { id: 'idle', label: '01. Wide Frame', timeMs: 0 },
  { id: 'acquire', label: '02. Bracket Snap', timeMs: 360 },
  { id: 'scan', label: '03. Scan Pass', timeMs: 650 },
  { id: 'pinpoint', label: '04. Line Pinpoint', timeMs: CAMERA_LOCK_DURATION_MS },
];

export const CameraPinpointStudio: React.FC<CameraPinpointStudioProps> = ({
  darkMode,
  soundEnabled,
  onToggleSound,
}) => {
  const [sheetId, setSheetId] = useState<string>(OPTICAL_WORKSHEETS[0].id);
  const [timeMs, setTimeMs] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [slowMo, setSlowMo] = useState<boolean>(false);
  const [hintRevealed, setHintRevealed] = useState<boolean>(false);

  const [liveCamera, setLiveCamera] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number | null>(null);
  const firedLockRef = useRef<boolean>(false);
  const firedPinpointRef = useRef<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const worksheet =
    OPTICAL_WORKSHEETS.find((w) => w.id === sheetId) || OPTICAL_WORKSHEETS[0];

  // Auto-run once smoothly when entering the macOS sandbox so user sees it immediately
  useEffect(() => {
    const t = window.setTimeout(() => {
      firedLockRef.current = false;
      firedPinpointRef.current = false;
      setTimeMs(0);
      setIsPlaying(true);
    }, 320);
    return () => {
      window.clearTimeout(t);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      lastTickRef.current = null;
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setTimeMs(CAMERA_LOCK_DURATION_MS);
      setIsPlaying(false);
      return;
    }

    const tick = (now: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }
      const speed = slowMo ? 0.45 : 1;
      const delta = (now - lastTickRef.current) * speed;
      lastTickRef.current = now;

      setTimeMs((prev) => {
        const next = Math.min(CAMERA_LOCK_DURATION_MS, prev + delta);
        if (next >= 890 && !firedLockRef.current) {
          firedLockRef.current = true;
          soundscape.playCameraLock();
        }
        if (next >= 1220 && !firedPinpointRef.current) {
          firedPinpointRef.current = true;
          soundscape.playPinpointConfirm();
        }
        if (next >= CAMERA_LOCK_DURATION_MS) {
          setIsPlaying(false);
          return CAMERA_LOCK_DURATION_MS;
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [isPlaying, slowMo]);

  const handleRunScan = () => {
    setHintRevealed(false);
    firedLockRef.current = false;
    firedPinpointRef.current = false;
    setTimeMs(0);
    setIsPlaying(true);
  };

  const handleSelectWorksheet = (id: string) => {
    setSheetId(id);
    setHintRevealed(false);
    firedLockRef.current = false;
    firedPinpointRef.current = false;
    setTimeMs(0);
    setIsPlaying(true);
  };

  const handleToggleLiveCamera = async () => {
    if (liveCamera) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
      setLiveCamera(false);
      setCameraError(null);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Webcam unavailable here; showing Desk Sheet paper view.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setLiveCamera(true);
      setCameraError(null);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCameraError('Camera access blocked in preview; Desk Sheet view remains active.');
    }
  };

  const activePhaseIndex =
    timeMs < 200
      ? 0
      : timeMs < 550
      ? 1
      : timeMs < 1150
      ? 2
      : 3;

  return (
    <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
            Camera Vision · Optical Lock &amp; In-Line Pinpoint
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] text-balance">
            Frame the page, scan once, pinpoint the exact slipped line.
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSlowMo((s) => !s)}
            className={`px-3 py-2 min-h-[40px] rounded-lg border text-xs font-mono-tabular font-medium transition-colors whitespace-nowrap shrink-0 ${
              slowMo
                ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#2563EB] dark:text-[#60A5FA]'
                : 'border-[#E5E7EB] dark:border-white/[0.12] bg-white dark:bg-[#11141C] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            {slowMo ? '0.45× Slow-Mo' : '1.0× Realtime'}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#E5E7EB] dark:border-white/[0.12] bg-white dark:bg-[#11141C] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0"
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
            onClick={handleRunScan}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Trigger Optical Lock</span>
          </button>
        </div>
      </div>

      {/* Single-Elevation Kolly macOS App Window */}
      <div className="relative rounded-2xl border border-[#E5E7EB] dark:border-white/[0.1] bg-white dark:bg-[#11141C] shadow-[0_14px_40px_-16px_rgba(15,23,42,0.08)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)] overflow-hidden">
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#64748B]"
        />
        {/* Native macOS Titlebar */}
        <div className="h-12 px-4 border-b border-[#E5E7EB] dark:border-white/[0.08] bg-[#F9FAFB] dark:bg-[#161A24] flex items-center justify-between gap-4">
          {/* macOS Traffic Lights */}
          <div className="flex items-center gap-2 shrink-0" aria-hidden="true">
            <span className="w-3 h-3 rounded-full bg-[#FF5F57] border border-black/10" />
            <span className="w-3 h-3 rounded-full bg-[#FEBC2E] border border-black/10" />
            <span className="w-3 h-3 rounded-full bg-[#28C840] border border-black/10" />
          </div>

          <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] truncate">
            {worksheet.subject} · {worksheet.title}
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleLiveCamera}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#E5E7EB] dark:border-white/[0.12] bg-white dark:bg-[#11141C] text-[11px] font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap"
            >
              {liveCamera ? (
                <>
                  <VideoOff className="w-3 h-3" />
                  <span>Desk Sheet</span>
                </>
              ) : (
                <>
                  <Camera className="w-3 h-3" />
                  <span>Mac Camera</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleRunScan}
              className="px-3 py-1.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
            >
              Scan Line
            </button>
          </div>
        </div>

        {/* macOS App Body: Clean Sidebar + Optical Lock Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#E5E7EB] dark:border-white/[0.08] bg-[#F9FAFB] dark:bg-[#0E1118] p-3.5 space-y-3">
            <p className="px-2 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              Captured Pages
            </p>
            <div className="space-y-1">
              {OPTICAL_WORKSHEETS.map((sheet) => {
                const active = sheet.id === worksheet.id;
                return (
                  <button
                    key={sheet.id}
                    type="button"
                    onClick={() => handleSelectWorksheet(sheet.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors border ${
                      active
                        ? 'bg-white dark:bg-white/[0.07] border-[#E5E7EB] dark:border-white/[0.1] text-[#0F172A] dark:text-white'
                        : 'border-transparent text-[#64748B] dark:text-[#94A3B8] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="block text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
                      {sheet.subject}
                    </span>
                    <span className="block text-xs font-medium truncate">
                      {sheet.title}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#E5E7EB] dark:border-white/[0.07] px-2">
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                Problem Goal
              </p>
              <p className="mt-1 text-xs text-[#0F172A] dark:text-[#E2E8F0] leading-relaxed">
                {worksheet.promptQuestion}
              </p>
            </div>
          </aside>

          <div className="lg:col-span-9 p-4 sm:p-6 space-y-3 bg-white dark:bg-[#11141C]">
            {cameraError && (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {cameraError}
              </p>
            )}

            <CameraOpticalLockStage
              worksheet={worksheet}
              timeMs={timeMs}
              darkMode={darkMode}
              liveVideoRef={videoRef}
              liveCameraActive={liveCamera}
              onClickStage={handleRunScan}
              hintRevealed={hintRevealed}
              onRequestHint={() => setHintRevealed(true)}
            />
          </div>
        </div>
      </div>

      {/* Sandbox Approval Scrubber & Phase Inspector */}
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-white/[0.09] bg-white dark:bg-[#11141C] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (isPlaying) {
                  setIsPlaying(false);
                } else {
                  if (timeMs >= CAMERA_LOCK_DURATION_MS - 20) {
                    handleRunScan();
                  } else {
                    setIsPlaying(true);
                  }
                }
              }}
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
                  <span>{timeMs >= CAMERA_LOCK_DURATION_MS - 20 ? 'Replay' : 'Play'}</span>
                </>
              )}
            </button>

            <span className="font-mono-tabular text-xs text-[#64748B] dark:text-[#94A3B8]">
              {(timeMs / 1000).toFixed(2)}s / {(CAMERA_LOCK_DURATION_MS / 1000).toFixed(2)}s
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] bg-[#F3F4F6] dark:bg-white/[0.05]">
            {CAMERA_PHASES.map((ph, idx) => {
              const active = activePhaseIndex === idx;
              return (
                <button
                  key={ph.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setTimeMs(ph.timeMs);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-[#1A1F2C] text-[#0F172A] dark:text-white shadow-sm'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {ph.label}
                </button>
              );
            })}
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={CAMERA_LOCK_DURATION_MS}
          step={10}
          value={timeMs}
          onChange={(e) => {
            setIsPlaying(false);
            setTimeMs(Number(e.target.value));
          }}
          aria-label="Camera optical lock timeline scrubber"
          className="w-full accent-[#2563EB] cursor-pointer"
        />
      </div>
    </main>
  );
};
