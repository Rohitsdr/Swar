import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  Paintbrush,
  Mic2,
  Scissors,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Heart,
  ThumbsUp,
  Sparkles,
  Volume2,
  VolumeX,
  Languages,
  AudioWaveform,
  Radio,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { VIBE_BACKGROUND_PRESETS } from '../data/mockData';
import { CoverArt } from './CoverArt';
import { VibeCanvasVisualizer } from './VibeCanvasVisualizer';
import { CustomizeVibeDrawer } from './CustomizeVibeDrawer';
import { formatTime } from '../utils/format';
import { LyricLanguageMode, LyricTypography } from '../types/music';

const TYPOGRAPHY_CLASS: Record<LyricTypography, string> = {
  'modern-sans': 'font-lyric-sans',
  'editorial-serif': 'font-lyric-serif',
  'cyberpunk-mono': 'font-lyric-mono',
  'handwritten-brush': 'font-lyric-brush',
};

const LANGUAGE_PILLS: { id: LyricLanguageMode; label: string; shortLabel: string }[] = [
  { id: 'original', label: 'Original', shortLabel: 'Original' },
  { id: 'hinglish', label: 'Hinglish (Pronunciation)', shortLabel: 'Hinglish' },
  { id: 'hindi', label: 'Hindi', shortLabel: 'Hindi' },
  { id: 'english', label: 'English', shortLabel: 'English' },
  { id: 'dual', label: 'Dual View', shortLabel: 'Dual' },
];

export const VibePlayerStage: React.FC = () => {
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
    isVibePlayerOpen,
    karaokeVocalReduction,
    lyricLanguageMode,
    lyricsLoading,
    coverColors,
    currentVibeConfig,
    songVibePresets,
    likedTrackIds,
    setIsVibePlayerOpen,
    setIsKaraokeOpen,
    setIsRingtoneClipperOpen,
    setIsDuetStudioOpen,
    toggleKaraokeVocalReduction,
    setLyricLanguageMode,
    togglePlay,
    seekTo,
    nextTrack,
    prevTrack,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleLikeTrack,
    toggleLikeVibePreset,
    applySongVibePreset,
  } = useAudio();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bgImgFailed, setBgImgFailed] = useState(false);
  const activeLyricRef = useRef<HTMLButtonElement | null>(null);
  const albumBeatRef = useRef<HTMLDivElement | null>(null);

  const activePreset = useMemo(
    () =>
      VIBE_BACKGROUND_PRESETS.find((p) => p.id === currentVibeConfig.backgroundPreset) ??
      VIBE_BACKGROUND_PRESETS[0],
    [currentVibeConfig.backgroundPreset]
  );

  const bgImageUrl =
    currentVibeConfig.backgroundPreset === 'custom' && currentVibeConfig.customBgUrl
      ? currentVibeConfig.customBgUrl
      : activePreset.imageUrl;

  useEffect(() => {
    setBgImgFailed(false);
  }, [bgImageUrl]);

  const activeLyricIndex = useMemo(() => {
    const lyrics = currentTrack.lyrics;
    if (!lyrics.length) return -1;
    const lastEnd = lyrics[lyrics.length - 1].endTime || 60;
    const effectiveTime = currentTime > lastEnd ? currentTime % lastEnd : currentTime;
    const found = lyrics.findIndex(
      (line) => effectiveTime >= line.time && effectiveTime < line.endTime
    );
    return found >= 0 ? found : 0;
  }, [currentTrack.lyrics, currentTime]);

  useEffect(() => {
    if (isVibePlayerOpen && activeLyricRef.current) {
      activeLyricRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeLyricIndex, isVibePlayerOpen]);

  const songCommunitySkins = useMemo(
    () => songVibePresets.filter((p) => p.trackId === currentTrack.id),
    [songVibePresets, currentTrack.id]
  );

  const isLiked = likedTrackIds.includes(currentTrack.id);
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const typoClass = TYPOGRAPHY_CLASS[currentVibeConfig.lyricTypography];

  return (
    <AnimatePresence>
      {isVibePlayerOpen && (
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 36 }}
          transition={{ type: 'spring', stiffness: 280, damping: 28 }}
          className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-black text-white"
        >
          {/* 1. Full-Bleed Animated Breathing Background Layer */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div
              className="absolute -inset-8 animate-vibe-breathe bg-cover bg-center transition-all duration-700"
              style={{
                background: activePreset.gradientCss,
                filter: `blur(${currentVibeConfig.blurPx}px)`,
              }}
            >
              {!bgImgFailed && bgImageUrl && (
                <img
                  src={bgImageUrl}
                  alt="Vibe backdrop"
                  onError={() => setBgImgFailed(true)}
                  className="h-full w-full object-cover opacity-90"
                />
              )}
            </div>

            {/* Dynamic Cover-Art Ambient Glow (GPU-accelerated radial lighting) */}
            <div
              className="absolute -left-24 -top-24 h-[34rem] w-[34rem] rounded-full blur-[130px] opacity-45 animate-ambient-a transition-colors duration-1000"
              style={{
                background: `radial-gradient(circle, ${coverColors[0]}, transparent 70%)`,
              }}
            />
            <div
              className="absolute -right-24 bottom-0 h-[32rem] w-[32rem] rounded-full blur-[130px] opacity-40 animate-ambient-b transition-colors duration-1000"
              style={{
                background: `radial-gradient(circle, ${coverColors[1]}, transparent 70%)`,
              }}
            />

            {/* Vignette Darkness Overlay */}
            <div
              className="absolute inset-0 transition-all duration-300"
              style={{
                background: `radial-gradient(circle at 50% 42%, rgba(0,0,0,${
                  (currentVibeConfig.vignetteOpacity * 0.45) / 100
                }) 0%, rgba(0,0,0,${
                  Math.min(0.96, (currentVibeConfig.vignetteOpacity + 15) / 100)
                }) 100%)`,
              }}
            />

            {/* Analog Film Grain Texture Overlay */}
            {(currentVibeConfig.grainEnabled ?? true) && (
              <div className="absolute inset-0 opacity-25 vibe-film-grain" />
            )}
          </div>

          {/* 2. Real-Time 60fps Web Audio Canvas Visualizer (Electric Blue + White) */}
          <VibeCanvasVisualizer
            styleMode={currentVibeConfig.visualizerStyle}
            accentHex="#3B82F6"
            beatTargetRef={albumBeatRef}
          />

          {/* 3. Top Header Controls */}
          <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-8 border-b border-white/10 bg-black/25 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsVibePlayerOpen(false)}
                aria-label="Minimize Vibe Player"
                className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <ChevronDown className="h-4 w-4" />
                <span className="hidden sm:inline">Back to Browse</span>
              </button>

              <div className="hidden sm:flex items-center gap-2 rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[11px] font-mono-code text-zinc-200">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>VIBE STAGE • {currentVibeConfig.visualizerStyle.toUpperCase()}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Tool 1: Real-Time Karaoke & Vocal Reduction DSP Toggle */}
              <button
                type="button"
                onClick={toggleKaraokeVocalReduction}
                title="Web Audio BiquadFilter + Phase Cancellation Vocal Reduction"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                  karaokeVocalReduction
                    ? 'border-emerald-400/60 bg-emerald-400/20 text-emerald-200 shadow-[0_0_20px_rgba(52,211,153,0.28)]'
                    : 'border-white/20 bg-black/45 text-white hover:bg-white/15'
                }`}
              >
                <AudioWaveform className="h-3.5 w-3.5" />
                <span>{karaokeVocalReduction ? 'Karaoke Mode: ON' : 'Karaoke Mode'}</span>
              </button>

              {/* Tool 2: Sing & Duet Recording Studio */}
              <button
                type="button"
                onClick={() => setIsDuetStudioOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-cyan-400/15 px-3 py-2 text-xs font-bold text-cyan-100 hover:bg-cyan-400/25 transition-colors cursor-pointer"
                title="Open Sing & Duet Recording Studio"
              >
                <Radio className="h-3.5 w-3.5 text-cyan-300" />
                <span>Sing & Duet</span>
              </button>

              {/* Tool 3: Aesthetic Ringtone Clipper */}
              <button
                type="button"
                onClick={() => setIsRingtoneClipperOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/45 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15 cursor-pointer"
                title="Open Ringtone Clipper"
              >
                <Scissors className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Ringtone Clipper</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsVibePlayerOpen(false);
                  setIsKaraokeOpen(true);
                }}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/45 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15 cursor-pointer"
              >
                <Mic2 className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Stage</span>
              </button>

              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => setDrawerOpen(true)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold shadow-lg cursor-pointer ${theme.accentBg} ${theme.accentGlow}`}
              >
                <Paintbrush className="h-3.5 w-3.5" />
                <span>Customize Vibe</span>
              </motion.button>
            </div>
          </header>

          {/* 4. Centerpiece Stage: Cover Card + Synced Lyrics + Community Skins */}
          <div className="relative z-10 flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 lg:grid-cols-12 items-start">
              {/* Left Column: Track Showcase + Community Vibe Skins */}
              <div className="lg:col-span-5 space-y-5">
                <div className="rounded-3xl border border-white/15 bg-black/40 p-5 backdrop-blur-xl shadow-2xl">
                  <div className="flex items-center gap-4">
                    <div
                      ref={albumBeatRef}
                      className="shrink-0 will-change-transform transition-transform duration-75"
                    >
                      <CoverArt
                        src={currentTrack.coverUrl}
                        alt={currentTrack.title}
                        gradient={currentTrack.fallbackGradient}
                        isPlaying={isPlaying}
                        showDiscOnHover
                        className="h-28 w-28 sm:h-32 sm:w-32 rounded-2xl shadow-2xl"
                      />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                        {currentTrack.genre}
                      </span>
                      <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight truncate">
                        {currentTrack.title}
                      </h2>
                      <p className="text-sm text-zinc-200 truncate">
                        {currentTrack.artistName}
                        {currentTrack.featuring ? ` ft. ${currentTrack.featuring}` : ''}
                      </p>
                      <p className="text-[11px] font-mono-code text-zinc-400">
                        {currentTrack.bpm} BPM • {currentTrack.musicalKey} •{' '}
                        {currentTrack.languageLabel}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Community Vibe Skins for this Song */}
                <div className="rounded-3xl border border-white/15 bg-black/40 p-4 backdrop-blur-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-200">
                      <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                      Community Vibe Skins
                    </span>
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(true)}
                      className="text-[11px] font-semibold text-cyan-300 hover:underline cursor-pointer"
                    >
                      + Create Yours
                    </button>
                  </div>

                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {songCommunitySkins.map((preset) => (
                      <div
                        key={preset.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {preset.name}
                          </div>
                          <div className="text-[10px] text-zinc-400">
                            {preset.creator} • {preset.config.visualizerStyle} •{' '}
                            {preset.config.lyricTypography}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleLikeVibePreset(preset.id)}
                            className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                              preset.likedByMe
                                ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-200'
                                : 'border-white/15 bg-white/5 text-zinc-300'
                            }`}
                          >
                            <ThumbsUp className="h-3 w-3" />
                            <span>{preset.likes}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => applySongVibePreset(preset)}
                            className="rounded-xl bg-white text-black px-2.5 py-1 text-[11px] font-bold hover:bg-zinc-200 cursor-pointer"
                          >
                            Load
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Center-Right Column: Multi-Language & Phonetic Synced Lyrics Engine */}
              <div className="lg:col-span-7 flex flex-col items-center space-y-4">
                {/* Floating Pill Language & Script Switcher Bar */}
                <div
                  role="tablist"
                  aria-label="Lyrics language and script switcher"
                  className="inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/20 bg-black/55 p-1.5 backdrop-blur-2xl shadow-2xl"
                >
                  <span className="hidden sm:inline-flex items-center pl-2.5 pr-1 text-zinc-400">
                    <Languages className="h-3.5 w-3.5" />
                  </span>
                  {LANGUAGE_PILLS.map((pill) => {
                    const active = lyricLanguageMode === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setLyricLanguageMode(pill.id)}
                        className={`relative rounded-full px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                          active ? 'text-black' : 'text-zinc-300 hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="vibe-lang-pill"
                            transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                            className={`absolute inset-0 rounded-full ${theme.accentBg} ${theme.accentGlow}`}
                          />
                        )}
                        <span className="relative z-10 hidden sm:inline">{pill.label}</span>
                        <span className="relative z-10 sm:hidden">{pill.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Synced Karaoke-Style Lyrics Container */}
                <div className="w-full rounded-3xl border border-white/15 bg-black/40 p-5 sm:p-8 backdrop-blur-xl h-[54vh] overflow-y-auto shadow-2xl">
                  {currentTrack.lyricsSource === 'lrclib' && (
                    <div className="mb-3 flex justify-center">
                      <span className="rounded-full border border-[#3B82F6]/40 bg-[#3B82F6]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#60A5FA]">
                        LRCLIB Synced .LRC
                      </span>
                    </div>
                  )}

                  {lyricsLoading ? (
                    <div className="mx-auto max-w-2xl space-y-5 py-12">
                      {[1, 2, 3, 4].map((row) => (
                        <div
                          key={row}
                          className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 animate-pulse space-y-2.5"
                        >
                          <div className="mx-auto h-3 w-16 rounded bg-white/10" />
                          <div className="mx-auto h-6 w-3/4 rounded bg-white/15" />
                          <div className="mx-auto h-3.5 w-1/2 rounded bg-white/10" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mx-auto max-w-2xl space-y-5 py-16 text-center">
                      {currentTrack.lyrics.map((line, idx) => {
                      const isActive = idx === activeLyricIndex;
                      const isPast = idx < activeLyricIndex;

                      const primaryText =
                        lyricLanguageMode === 'original'
                          ? line.original
                          : lyricLanguageMode === 'hinglish'
                          ? line.hinglish
                          : lyricLanguageMode === 'hindi'
                          ? line.hindi
                          : lyricLanguageMode === 'english'
                          ? line.english
                          : line.original !== line.hinglish
                          ? `${line.original}`
                          : line.hinglish;

                      const dualTranslation =
                        lyricLanguageMode === 'dual'
                          ? currentTrack.languageLabel.startsWith('English')
                            ? line.hindi
                            : line.english
                          : null;

                      const dualPhonetic =
                        lyricLanguageMode === 'dual' && line.original !== line.hinglish
                          ? line.hinglish
                          : null;

                      const lastEnd =
                        currentTrack.lyrics[currentTrack.lyrics.length - 1]?.endTime || 60;
                      const effectiveTime =
                        currentTime > lastEnd ? currentTime % lastEnd : currentTime;
                      const lineSpan = Math.max(1, line.endTime - line.time);
                      const lineProgress = isActive
                        ? Math.min(100, Math.max(0, ((effectiveTime - line.time) / lineSpan) * 100))
                        : 0;

                      return (
                        <motion.button
                          key={`${line.time}-${idx}`}
                          ref={isActive ? activeLyricRef : null}
                          type="button"
                          onClick={() => seekTo(line.time)}
                          animate={{
                            scale: isActive ? 1.04 : 0.96,
                            opacity: isActive ? 1 : isPast ? 0.36 : 0.48,
                          }}
                          transition={{ type: 'spring', stiffness: 300, damping: 26 }}
                          className={`group block w-full rounded-3xl px-5 py-4 transition-all duration-300 cursor-pointer ${
                            isActive
                              ? `bg-white/[0.12] border border-white/30 shadow-[0_0_40px_rgba(255,255,255,0.14)] blur-0`
                              : 'border border-transparent blur-[1.4px] hover:blur-0 hover:opacity-90 hover:bg-white/[0.05]'
                          }`}
                        >
                          <div className="flex items-center justify-center gap-2 mb-1.5">
                            <span className="text-[10px] font-mono-code text-zinc-400">
                              {formatTime(line.time)}
                            </span>
                            {line.cue && (
                              <span className="rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-zinc-200">
                                {line.cue}
                              </span>
                            )}
                          </div>

                          <div
                            className={`${typoClass} leading-snug font-bold transition-colors ${
                              isActive
                                ? 'text-2xl sm:text-4xl text-white drop-shadow-[0_0_18px_rgba(255,255,255,0.45)]'
                                : 'text-lg sm:text-2xl text-zinc-200'
                            }`}
                          >
                            {primaryText}
                          </div>

                          {dualPhonetic && (
                            <div
                              className={`mt-1.5 text-xs sm:text-sm font-medium ${
                                isActive ? 'text-cyan-200' : 'text-zinc-400'
                              }`}
                            >
                              {dualPhonetic}
                            </div>
                          )}

                          {dualTranslation && (
                            <div
                              className={`mt-1 text-xs sm:text-sm ${
                                isActive ? 'text-zinc-200/90' : 'text-zinc-400/80'
                              }`}
                            >
                              {dualTranslation}
                            </div>
                          )}

                          {isActive && (
                            <div className="mx-auto mt-3 h-1 w-3/4 overflow-hidden rounded-full bg-white/15">
                              <div
                                className={`h-full rounded-full transition-all duration-150 ${theme.progressFill}`}
                                style={{ width: `${lineProgress}%` }}
                              />
                            </div>
                          )}
                        </motion.button>
                      );
                    })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 5. Bottom Stage Transport Controls */}
          <footer className="relative z-10 border-t border-white/10 bg-black/55 px-4 py-3.5 sm:px-8 backdrop-blur-xl">
            <div className="mx-auto max-w-4xl space-y-2.5">
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono-code text-zinc-300 w-10 text-right">
                  {formatTime(currentTime)}
                </span>
                <div className="relative flex-1 h-2 rounded-full bg-white/15 cursor-pointer">
                  <div
                    className={`absolute left-0 top-0 h-full rounded-full ${theme.progressFill}`}
                    style={{ width: `${progressPct}%` }}
                  />
                  <input
                    type="range"
                    aria-label="Seek Vibe Player"
                    min={0}
                    max={duration || 1}
                    step={0.25}
                    value={currentTime}
                    onChange={(e) => seekTo(Number(e.target.value))}
                    className="absolute inset-0 h-full w-full opacity-0 cursor-pointer"
                  />
                </div>
                <span className="text-xs font-mono-code text-zinc-300 w-10">
                  {formatTime(duration)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => toggleLikeTrack(currentTrack.id)}
                  className={`rounded-xl p-2 cursor-pointer ${
                    isLiked ? 'text-rose-400' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Heart className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
                </button>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={toggleShuffle}
                    className={`rounded-xl p-2 cursor-pointer ${
                      isShuffle ? 'text-cyan-300' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Shuffle className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={prevTrack}
                    className="rounded-xl p-2 text-zinc-200 hover:text-white cursor-pointer"
                  >
                    <SkipBack className="h-5 w-5 fill-current" />
                  </button>
                  <motion.button
                    whileTap={{ scale: 0.92 }}
                    type="button"
                    onClick={togglePlay}
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl ${theme.accentBg} ${theme.accentGlow} cursor-pointer`}
                  >
                    {isPlaying ? (
                      <Pause className="h-5 w-5 fill-current" />
                    ) : (
                      <Play className="h-5 w-5 fill-current ml-0.5" />
                    )}
                  </motion.button>
                  <button
                    type="button"
                    onClick={nextTrack}
                    className="rounded-xl p-2 text-zinc-200 hover:text-white cursor-pointer"
                  >
                    <SkipForward className="h-5 w-5 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={cycleRepeat}
                    className={`rounded-xl p-2 cursor-pointer ${
                      repeatMode !== 'off' ? 'text-cyan-300' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {repeatMode === 'one' ? (
                      <Repeat1 className="h-4 w-4" />
                    ) : (
                      <Repeat className="h-4 w-4" />
                    )}
                  </button>
                </div>

                <div className="hidden sm:flex items-center gap-2 w-28">
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="text-zinc-300 hover:text-white cursor-pointer"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    className="swar-range w-full h-1 rounded-full bg-white/25"
                  />
                </div>
              </div>
            </div>
          </footer>

          {/* Customize Vibe Slide-Over Drawer */}
          <CustomizeVibeDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
