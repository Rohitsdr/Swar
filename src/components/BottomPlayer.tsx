import React, { useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Heart,
  Mic2,
  Scissors,
  Sparkles,
  AlignLeft,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { CoverArt } from './CoverArt';
import { formatTime } from '../utils/format';

export const BottomPlayer: React.FC = () => {
  const { theme } = useTheme();
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffle,
    repeatMode,
    likedTrackIds,
    togglePlay,
    seekTo,
    nextTrack,
    prevTrack,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleLikeTrack,
    setIsKaraokeOpen,
    setIsVibePlayerOpen,
    setIsRingtoneClipperOpen,
  } = useAudio();

  const waveformRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);

  const isLiked = likedTrackIds.includes(currentTrack.id);
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  // Deterministic per-track waveform bar heights (56 bars)
  const waveformBars = useMemo(() => {
    const seed = currentTrack.id
      .split('')
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    return Array.from({ length: 56 }, (_, idx) => {
      const wave =
        Math.sin((idx + seed) * 0.42) * 0.35 +
        Math.cos((idx * 1.7 + seed) * 0.25) * 0.25 +
        0.55;
      return Math.max(22, Math.min(100, Math.round(wave * 95)));
    });
  }, [currentTrack.id]);

  const scrubFromClientX = (clientX: number) => {
    const el = waveformRef.current;
    if (!el || !duration) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    seekTo(ratio * duration);
  };

  return (
    <div className="pointer-events-none fixed bottom-16 left-0 right-0 z-30 px-3 pb-2 md:bottom-4 md:left-[260px] md:px-6">
      <motion.div
        layout
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className={`pointer-events-auto mx-auto max-w-6xl rounded-2xl border ${theme.border} ${theme.surfaceElevated} px-3.5 py-2.5 sm:px-5 sm:py-3 shadow-[0_12px_40px_rgba(0,0,0,0.65)]`}
      >
        {/* Interactive Scrubbed Waveform Progress Bar */}
        <div className="mb-2.5 flex items-center gap-2.5">
          <span className={`text-[10px] font-mono-code ${theme.textMuted} w-8 text-right`}>
            {formatTime(currentTime)}
          </span>

          <div
            ref={waveformRef}
            role="slider"
            tabIndex={0}
            aria-label="Scrubbed waveform progress bar"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration || 100)}
            aria-valuenow={Math.round(currentTime)}
            onPointerDown={(e) => {
              isDraggingRef.current = true;
              (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
              scrubFromClientX(e.clientX);
            }}
            onPointerMove={(e) => {
              if (isDraggingRef.current) {
                scrubFromClientX(e.clientX);
              }
            }}
            onPointerUp={(e) => {
              isDraggingRef.current = false;
              try {
                (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
              } catch {
                // Pointer already released
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') seekTo(currentTime + 5);
              if (e.key === 'ArrowLeft') seekTo(currentTime - 5);
            }}
            className="relative flex flex-1 h-6 items-center gap-[2px] cursor-pointer select-none group"
          >
            {waveformBars.map((barHeight, idx) => {
              const barPct = ((idx + 0.5) / waveformBars.length) * 100;
              const isPlayed = barPct <= progressPct;
              return (
                <div
                  key={idx}
                  className="flex-1 h-full flex items-center"
                >
                  <div
                    className={`w-full rounded-full transition-all duration-150 ${
                      isPlayed
                        ? `${theme.progressFill} opacity-100`
                        : 'bg-white/20 group-hover:bg-white/35'
                    }`}
                    style={{ height: `${barHeight}%` }}
                  />
                </div>
              );
            })}
          </div>

          <span className={`text-[10px] font-mono-code ${theme.textMuted} w-8`}>
            {formatTime(duration)}
          </span>
        </div>

        {/* Main Controls Row */}
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          {/* Left: Track Info (Click cover/title to open Vibe Player) */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setIsVibePlayerOpen(true)}
              className="group relative shrink-0 cursor-pointer rounded-xl overflow-hidden"
              title="Expand Vibe Player Stage"
            >
              <CoverArt
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                gradient={currentTrack.fallbackGradient}
                isPlaying={isPlaying}
                className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl shadow-md"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity">
                <Sparkles className="h-4 w-4 text-white" />
              </span>
            </button>

            <div className="min-w-0">
              <button
                type="button"
                onClick={() => setIsVibePlayerOpen(true)}
                className="flex items-center gap-1.5 text-left cursor-pointer hover:underline min-w-0 max-w-full"
              >
                <h4 className={`font-display text-xs sm:text-sm font-bold truncate ${theme.textPrimary}`}>
                  {currentTrack.title}
                </h4>
                <span className={`hidden xl:inline-block rounded-md border px-1.5 py-0.5 text-[9px] font-semibold ${theme.pillBg}`}>
                  {currentTrack.genre}
                </span>
              </button>
              <p className={`text-[11px] sm:text-xs truncate ${theme.textSecondary}`}>
                {currentTrack.artistName}
              </p>
            </div>

            <button
              type="button"
              onClick={() => toggleLikeTrack(currentTrack.id)}
              aria-label="Toggle like current track"
              className={`hidden sm:inline-flex rounded-xl p-1.5 transition-colors cursor-pointer ${
                isLiked ? 'text-rose-400' : `${theme.textMuted} hover:text-white`
              }`}
            >
              <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Center: Transport Controls */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Toggle shuffle"
              className={`hidden sm:flex rounded-xl p-2 transition-colors cursor-pointer ${
                isShuffle ? theme.accentText : `${theme.textMuted} hover:text-white`
              }`}
            >
              <Shuffle className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={prevTrack}
              aria-label="Previous track"
              className={`rounded-xl p-1.5 sm:p-2 ${theme.textSecondary} hover:text-white transition-colors cursor-pointer`}
            >
              <SkipBack className="h-4 w-4 sm:h-5 sm:w-5 fill-current" />
            </button>

            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className={`flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl ${theme.accentBg} ${theme.accentGlow} transition-transform cursor-pointer`}
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 sm:h-5 sm:w-5 fill-current" />
              ) : (
                <Play className="h-4 w-4 sm:h-5 sm:w-5 fill-current ml-0.5" />
              )}
            </motion.button>

            <button
              type="button"
              onClick={nextTrack}
              aria-label="Next track"
              className={`rounded-xl p-1.5 sm:p-2 ${theme.textSecondary} hover:text-white transition-colors cursor-pointer`}
            >
              <SkipForward className="h-4 w-4 sm:h-5 sm:w-5 fill-current" />
            </button>

            <button
              type="button"
              onClick={cycleRepeat}
              aria-label={`Repeat mode: ${repeatMode}`}
              className={`hidden sm:flex rounded-xl p-2 transition-colors cursor-pointer ${
                repeatMode !== 'off' ? theme.accentText : `${theme.textMuted} hover:text-white`
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="h-4 w-4" />
              ) : (
                <Repeat className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Right: Volume + Quick Buttons (Lyrics View, Karaoke Mode, Ringtone Clipper) */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2 flex-1">
            <div className="hidden xl:flex items-center gap-2 w-24 mr-1">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className={`${theme.textMuted} hover:text-white cursor-pointer`}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                aria-label="Volume"
                min={0}
                max={1}
                step={0.02}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="swar-range w-full h-1 rounded-full bg-white/20"
              />
            </div>

            <button
              type="button"
              onClick={() => setIsVibePlayerOpen(true)}
              title="Open Vibe Player & Lyrics View"
              className={`inline-flex items-center gap-1 rounded-xl border ${theme.borderStrong} bg-white/10 px-2.5 py-2 text-[11px] font-bold ${theme.textPrimary} hover:bg-white/15 transition-colors cursor-pointer`}
            >
              <AlignLeft className={`h-3.5 w-3.5 ${theme.accentText}`} />
              <span className="hidden lg:inline">Lyrics View</span>
            </button>

            <button
              type="button"
              onClick={() => setIsKaraokeOpen(true)}
              title="Open Interactive Karaoke Mode"
              className={`inline-flex items-center gap-1 rounded-xl border ${theme.border} bg-white/[0.07] px-2.5 py-2 text-[11px] font-bold ${theme.textPrimary} hover:bg-white/15 transition-colors cursor-pointer`}
            >
              <Mic2 className={`h-3.5 w-3.5 ${theme.accentText}`} />
              <span className="hidden lg:inline">Karaoke</span>
            </button>

            <button
              type="button"
              onClick={() => setIsRingtoneClipperOpen(true)}
              title="Open Ringtone Clipper"
              className={`inline-flex items-center gap-1 rounded-xl border ${theme.border} bg-white/[0.07] px-2.5 py-2 text-[11px] font-bold ${theme.textPrimary} hover:bg-white/15 transition-colors cursor-pointer`}
            >
              <Scissors className={`h-3.5 w-3.5 ${theme.accentText}`} />
              <span className="hidden xl:inline">Clipper</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
