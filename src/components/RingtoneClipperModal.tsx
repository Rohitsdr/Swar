import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Scissors,
  CheckCircle2,
  Play,
  Square,
  Download,
  Repeat,
  Waves,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { CoverArt } from './CoverArt';
import { formatTime } from '../utils/format';
import {
  decodeTrackToAudioBuffer,
  sliceAndFadeWithOfflineContext,
  triggerBlobDownload,
} from '../utils/audioProcessing';

const MIN_CLIP_SEC = 15;
const MAX_CLIP_SEC = 30;

export const RingtoneClipperModal: React.FC = () => {
  const { theme } = useTheme();
  const {
    currentTrack,
    duration,
    isRingtoneClipperOpen,
    setIsRingtoneClipperOpen,
    createRingtone,
  } = useAudio();

  const totalDuration = Math.max(45, Math.floor(duration || currentTrack.duration));

  const [label, setLabel] = useState('');
  const [startSec, setStartSec] = useState(20);
  const [endSec, setEndSec] = useState(40);
  const [fadeIn, setFadeIn] = useState(true);
  const [fadeOut, setFadeOut] = useState(true);
  const [isLoopPreviewing, setIsLoopPreviewing] = useState(false);
  const [previewPlayheadSec, setPreviewPlayheadSec] = useState(20);
  const [isExporting, setIsExporting] = useState(false);
  const [exportedToast, setExportedToast] = useState(false);

  const trackBoxRef = useRef<HTMLDivElement | null>(null);
  const dragModeRef = useRef<'none' | 'window' | 'left' | 'right'>('none');
  const dragStartRef = useRef<{ clientX: number; initStart: number; initEnd: number }>({
    clientX: 0,
    initStart: 20,
    initEnd: 40,
  });

  const previewCtxRef = useRef<AudioContext | null>(null);
  const previewSrcRef = useRef<AudioBufferSourceNode | null>(null);
  const playheadTimerRef = useRef<number | null>(null);

  // Clamp selection whenever track changes
  useEffect(() => {
    const safeStart = Math.min(20, Math.max(0, totalDuration - 25));
    const safeEnd = Math.min(totalDuration, safeStart + 20);
    setStartSec(safeStart);
    setEndSec(safeEnd);
    setPreviewPlayheadSec(safeStart);
  }, [currentTrack.id, totalDuration]);

  const stopPreviewLoop = () => {
    if (playheadTimerRef.current !== null) {
      window.clearInterval(playheadTimerRef.current);
      playheadTimerRef.current = null;
    }
    if (previewSrcRef.current) {
      try {
        previewSrcRef.current.stop();
      } catch {
        // Already stopped
      }
      previewSrcRef.current = null;
    }
    if (previewCtxRef.current) {
      previewCtxRef.current.close().catch(() => {});
      previewCtxRef.current = null;
    }
    setIsLoopPreviewing(false);
  };

  useEffect(() => {
    if (!isRingtoneClipperOpen) {
      stopPreviewLoop();
      setExportedToast(false);
    }
    return () => stopPreviewLoop();
  }, [isRingtoneClipperOpen]);

  // Deterministic 72-bar full-track waveform visualization
  const waveformBars = useMemo(() => {
    const seed = currentTrack.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    return Array.from({ length: 72 }, (_, idx) => {
      const h =
        Math.sin((idx + seed) * 0.37) * 0.34 +
        Math.cos((idx * 1.9 + seed) * 0.21) * 0.24 +
        0.54;
      return Math.max(18, Math.min(100, Math.round(h * 95)));
    });
  }, [currentTrack.id]);

  const handlePointerMove = (clientX: number) => {
    const el = trackBoxRef.current;
    if (!el || dragModeRef.current === 'none') return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const deltaPx = clientX - dragStartRef.current.clientX;
    const deltaSec = Math.round((deltaPx / rect.width) * totalDuration);

    const { initStart, initEnd } = dragStartRef.current;
    const span = initEnd - initStart;

    if (dragModeRef.current === 'window') {
      const nextStart = Math.max(0, Math.min(totalDuration - span, initStart + deltaSec));
      setStartSec(nextStart);
      setEndSec(nextStart + span);
    } else if (dragModeRef.current === 'left') {
      const minAllowedStart = Math.max(0, initEnd - MAX_CLIP_SEC);
      const maxAllowedStart = initEnd - MIN_CLIP_SEC;
      const nextStart = Math.max(minAllowedStart, Math.min(maxAllowedStart, initStart + deltaSec));
      setStartSec(nextStart);
    } else if (dragModeRef.current === 'right') {
      const minAllowedEnd = initStart + MIN_CLIP_SEC;
      const maxAllowedEnd = Math.min(totalDuration, initStart + MAX_CLIP_SEC);
      const nextEnd = Math.max(minAllowedEnd, Math.min(maxAllowedEnd, initEnd + deltaSec));
      setEndSec(nextEnd);
    }
  };

  const togglePreviewLoop = async () => {
    if (isLoopPreviewing) {
      stopPreviewLoop();
      return;
    }

    const buffer = await decodeTrackToAudioBuffer(
      currentTrack.audioUrl,
      totalDuration,
      currentTrack.bpm
    );

    const ctx = new AudioContext();
    previewCtxRef.current = ctx;

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const clampedStart = Math.max(0, Math.min(startSec, buffer.duration - 2));
    const clampedEnd = Math.min(buffer.duration, Math.max(clampedStart + 2, endSec));
    const clipLen = clampedEnd - clampedStart;

    src.loop = true;
    src.loopStart = clampedStart;
    src.loopEnd = clampedEnd;

    const gain = ctx.createGain();
    if (fadeIn) {
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(1, ctx.currentTime + Math.min(1.5, clipLen * 0.25));
    } else {
      gain.gain.value = 1;
    }

    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(0, clampedStart);

    previewSrcRef.current = src;
    setIsLoopPreviewing(true);

    const startedAt = performance.now();
    setPreviewPlayheadSec(clampedStart);
    playheadTimerRef.current = window.setInterval(() => {
      const elapsed = (performance.now() - startedAt) / 1000;
      const pos = clampedStart + (elapsed % clipLen);
      setPreviewPlayheadSec(pos);
    }, 80);
  };

  const handleExportRingtone = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsExporting(true);
    try {
      const sourceBuffer = await decodeTrackToAudioBuffer(
        currentTrack.audioUrl,
        totalDuration,
        currentTrack.bpm
      );
      const wavBlob = await sliceAndFadeWithOfflineContext(
        sourceBuffer,
        startSec,
        endSec,
        fadeIn,
        fadeOut
      );

      const safeTitle = currentTrack.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      triggerBlobDownload(wavBlob, `${safeTitle}-ringtone-${endSec - startSec}s.wav`);

      createRingtone({
        trackId: currentTrack.id,
        label: label.trim() || `${currentTrack.title} (${endSec - startSec}s Ringtone)`,
        startSec,
        endSec,
        format: 'MP3',
        isActive: true,
      });

      setExportedToast(true);
      setTimeout(() => setExportedToast(false), 3000);
    } finally {
      setIsExporting(false);
    }
  };

  const leftPct = (startSec / totalDuration) * 100;
  const widthPct = ((endSec - startSec) / totalDuration) * 100;
  const playheadPct = (previewPlayheadSec / totalDuration) * 100;

  return (
    <AnimatePresence>
      {isRingtoneClipperOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-xl"
        >
          <motion.form
            initial={{ scale: 0.94, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 14, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onSubmit={handleExportRingtone}
            className="w-full max-w-2xl rounded-3xl border border-white/[0.12] bg-[#111114]/92 backdrop-blur-2xl p-5 sm:p-6 space-y-5 shadow-[0_24px_80px_rgba(0,0,0,0.75)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CoverArt
                  src={currentTrack.coverUrl}
                  alt={currentTrack.title}
                  gradient={currentTrack.fallbackGradient}
                  className="h-12 w-12 rounded-xl shrink-0"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <Scissors className={`h-4 w-4 ${theme.accentText}`} />
                    <h3 className={`font-display text-lg font-bold ${theme.textPrimary}`}>
                      Aesthetic Ringtone Clipper
                    </h3>
                  </div>
                  <p className={`text-xs ${theme.textMuted}`}>
                    {currentTrack.title} • {currentTrack.artistName} • Full Track {formatTime(totalDuration)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRingtoneClipperOpen(false)}
                className={`rounded-xl border ${theme.border} bg-white/5 p-2 ${theme.textMuted} hover:text-white cursor-pointer`}
                aria-label="Close Ringtone Clipper"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Draggable 15s-30s Full-Track Waveform Trimmer */}
            <div className={`rounded-2xl border ${theme.border} bg-black/45 p-4 space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className={`font-semibold ${theme.textSecondary}`}>
                  Drag window or handles (15s – 30s)
                </span>
                <span className={`rounded-full border px-2.5 py-0.5 font-mono-code font-bold ${theme.pillBg}`}>
                  {formatTime(startSec)} → {formatTime(endSec)} ({endSec - startSec}s)
                </span>
              </div>

              <div
                ref={trackBoxRef}
                onPointerMove={(e) => handlePointerMove(e.clientX)}
                onPointerUp={() => {
                  dragModeRef.current = 'none';
                }}
                className="relative h-24 w-full select-none rounded-xl bg-white/[0.03] px-1 overflow-hidden touch-none"
              >
                {/* Full Track Waveform Bars */}
                <div className="flex h-full items-center gap-[2px]">
                  {waveformBars.map((barH, idx) => {
                    const barSec = (idx / waveformBars.length) * totalDuration;
                    const inSelection = barSec >= startSec && barSec <= endSec;
                    return (
                      <div key={idx} className="flex-1 h-full flex items-center">
                        <div
                          className={`w-full rounded-full transition-colors ${
                            inSelection ? theme.progressFill : 'bg-white/20'
                          }`}
                          style={{ height: `${barH}%` }}
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Draggable 15-30s Selection Window */}
                <div
                  onPointerDown={(e) => {
                    dragModeRef.current = 'window';
                    dragStartRef.current = {
                      clientX: e.clientX,
                      initStart: startSec,
                      initEnd: endSec,
                    };
                    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
                  }}
                  style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                  className="absolute top-0 bottom-0 border-y-2 border-cyan-300 bg-cyan-400/15 cursor-grab active:cursor-grabbing"
                >
                  {/* Left Trim Handle */}
                  <div
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      dragModeRef.current = 'left';
                      dragStartRef.current = {
                        clientX: e.clientX,
                        initStart: startSec,
                        initEnd: endSec,
                      };
                      (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
                    }}
                    className="absolute left-0 top-0 bottom-0 w-3 bg-cyan-300 cursor-ew-resize flex items-center justify-center rounded-l-sm"
                  >
                    <span className="h-6 w-0.5 rounded-full bg-black/70" />
                  </div>

                  {/* Right Trim Handle */}
                  <div
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      dragModeRef.current = 'right';
                      dragStartRef.current = {
                        clientX: e.clientX,
                        initStart: startSec,
                        initEnd: endSec,
                      };
                      (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
                    }}
                    className="absolute right-0 top-0 bottom-0 w-3 bg-cyan-300 cursor-ew-resize flex items-center justify-center rounded-r-sm"
                  >
                    <span className="h-6 w-0.5 rounded-full bg-black/70" />
                  </div>
                </div>

                {/* Live Loop Playhead Needle */}
                {isLoopPreviewing && (
                  <div
                    style={{ left: `${playheadPct}%` }}
                    className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_12px_#ffffff]"
                  />
                )}
              </div>

              <div className="flex justify-between text-[10px] font-mono-code text-zinc-500">
                <span>0:00</span>
                <span>{formatTime(Math.floor(totalDuration / 2))}</span>
                <span>{formatTime(totalDuration)}</span>
              </div>
            </div>

            {/* Label + Fade In / Fade Out Toggles */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={`block text-xs font-semibold ${theme.textSecondary} mb-1`}>
                  Ringtone Name
                </label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder={`${currentTrack.title} — Hook Cut`}
                  className={`w-full rounded-xl border ${theme.border} bg-black/45 px-3.5 py-2.5 text-sm ${theme.textPrimary} focus:outline-none`}
                />
              </div>

              <div className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={() => setFadeIn((v) => !v)}
                  className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition-all cursor-pointer ${
                    fadeIn
                      ? `${theme.borderStrong} bg-white/15 ${theme.textPrimary}`
                      : `${theme.border} bg-black/30 ${theme.textMuted}`
                  }`}
                >
                  <Waves className="h-3.5 w-3.5" />
                  <span>Fade In {fadeIn ? 'ON' : 'OFF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFadeOut((v) => !v)}
                  className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition-all cursor-pointer ${
                    fadeOut
                      ? `${theme.borderStrong} bg-white/15 ${theme.textPrimary}`
                      : `${theme.border} bg-black/30 ${theme.textMuted}`
                  }`}
                >
                  <Waves className="h-3.5 w-3.5" />
                  <span>Fade Out {fadeOut ? 'ON' : 'OFF'}</span>
                </button>
              </div>
            </div>

            {/* Preview Loop + OfflineAudioContext Export */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={togglePreviewLoop}
                className={`inline-flex items-center gap-2 rounded-2xl border ${theme.borderStrong} bg-white/10 px-4 py-2.5 text-xs font-bold ${theme.textPrimary} hover:bg-white/15 cursor-pointer`}
              >
                {isLoopPreviewing ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current text-rose-400" />
                    <span>Stop Loop</span>
                  </>
                ) : (
                  <>
                    <Repeat className={`h-3.5 w-3.5 ${theme.accentText}`} />
                    <Play className="h-3 w-3 fill-current" />
                    <span>Preview Loop</span>
                  </>
                )}
              </button>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                type="submit"
                disabled={isExporting}
                className={`inline-flex items-center gap-2 rounded-2xl px-6 py-2.5 text-xs font-bold ${theme.accentBg} ${theme.accentGlow} cursor-pointer disabled:opacity-60`}
              >
                <Download className="h-4 w-4" />
                <span>
                  {isExporting
                    ? 'Rendering via OfflineAudioContext...'
                    : 'Export & Download Ringtone (.wav)'}
                </span>
              </motion.button>
            </div>

            {exportedToast && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-3 py-2 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Ringtone sliced via OfflineAudioContext, downloaded & saved to My Library!</span>
              </div>
            )}
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
