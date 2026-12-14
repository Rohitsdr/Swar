import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Mic,
  MicOff,
  Languages,
  Sparkles,
  Volume2,
  Heart,
  CheckCircle2,
  SlidersHorizontal,
  AudioWaveform,
  Radio,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { CoverArt } from './CoverArt';
import { LyricLanguageMode } from '../types/music';
import { formatTime } from '../utils/format';

export const KaraokeOverlay: React.FC = () => {
  const { theme } = useTheme();
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    isKaraokeOpen,
    karaokeVocalReduction,
    lyricLanguageMode,
    likedTrackIds,
    setIsKaraokeOpen,
    setIsDuetStudioOpen,
    toggleKaraokeVocalReduction,
    setLyricLanguageMode,
    togglePlay,
    seekTo,
    nextTrack,
    prevTrack,
    toggleLikeTrack,
    saveDuet,
  } = useAudio();

  const [vocalGuideMix, setVocalGuideMix] = useState(35);
  const [micActive, setMicActive] = useState(false);
  const [micLevel, setMicLevel] = useState(28);
  const [duetSavedToast, setDuetSavedToast] = useState(false);

  const activeLineRef = useRef<HTMLButtonElement | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);

  // Determine current active lyric index based on playback time
  const activeLyricIndex = useMemo(() => {
    const lyrics = currentTrack.lyrics;
    if (!lyrics.length) return -1;
    // Loop lyric timeline nicely if song continues past last cue
    const lastEnd = lyrics[lyrics.length - 1].endTime || 60;
    const effectiveTime = currentTime > lastEnd ? currentTime % lastEnd : currentTime;

    const found = lyrics.findIndex(
      (line) => effectiveTime >= line.time && effectiveTime < line.endTime
    );
    return found >= 0 ? found : 0;
  }, [currentTrack.lyrics, currentTime]);

  // Smooth auto-scroll to active lyric line
  useEffect(() => {
    if (isKaraokeOpen && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeLyricIndex, isKaraokeOpen]);

  // Real or simulated live mic level meter
  useEffect(() => {
    if (!isKaraokeOpen || !micActive) {
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
        micStreamRef.current = null;
      }
      return;
    }

    let animFrame = 0;
    let audioCtx: AudioContext | null = null;
    let simTimer: number | null = null;

    const startSimulatedMeter = () => {
      simTimer = window.setInterval(() => {
        setMicLevel(isPlaying ? Math.round(35 + Math.random() * 58) : 15);
      }, 140);
    };

    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          micStreamRef.current = stream;
          const AudioContextCtor = window.AudioContext;
          if (!AudioContextCtor) {
            startSimulatedMeter();
            return;
          }
          audioCtx = new AudioContextCtor();
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);

          const tick = () => {
            analyser.getByteFrequencyData(data);
            const avg = data.reduce((acc, v) => acc + v, 0) / data.length;
            setMicLevel(Math.min(100, Math.max(8, Math.round((avg / 128) * 100))));
            animFrame = requestAnimationFrame(tick);
          };
          tick();
        })
        .catch(() => {
          startSimulatedMeter();
        });
    } else {
      startSimulatedMeter();
    }

    return () => {
      if (animFrame) cancelAnimationFrame(animFrame);
      if (simTimer !== null) clearInterval(simTimer);
      if (audioCtx) audioCtx.close().catch(() => {});
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
        micStreamRef.current = null;
      }
    };
  }, [isKaraokeOpen, micActive, isPlaying]);

  const handleSaveDuet = () => {
    const score = Math.min(99, Math.max(84, 88 + Math.round((micLevel % 11))));
    saveDuet({
      trackId: currentTrack.id,
      partnerName: `${currentTrack.artistName} (Original Stem)`,
      harmonyScore: score,
      vocalMix: vocalGuideMix < 25 ? 'Pure Instrumental + Live Mic' : 'Harmony Guide Mix',
      durationSec: Math.max(20, Math.round(currentTime) || 42),
    });
    setDuetSavedToast(true);
    setTimeout(() => setDuetSavedToast(false), 2600);
  };

  const isLiked = likedTrackIds.includes(currentTrack.id);
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <AnimatePresence>
      {isKaraokeOpen && (
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ type: 'spring', stiffness: 280, damping: 28 }}
          className={`fixed inset-0 z-50 flex flex-col overflow-hidden ${theme.appBg}`}
        >
          {/* Ambient Reactive Glow Background */}
          <div
            className="pointer-events-none absolute inset-0 opacity-30 blur-3xl transition-all duration-1000"
            style={{
              background: `radial-gradient(circle at 25% 25%, ${currentTrack.fallbackGradient[0]}, transparent 55%), radial-gradient(circle at 75% 75%, ${currentTrack.fallbackGradient[1]}, transparent 55%)`,
            }}
          />

          {/* Top Bar */}
          <div className={`relative z-10 flex flex-wrap items-center justify-between gap-3 border-b ${theme.border} bg-black/35 px-4 py-3 sm:px-8 backdrop-blur-xl`}>
            <div className="flex items-center gap-3 min-w-0">
              <CoverArt
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                gradient={currentTrack.fallbackGradient}
                isPlaying={isPlaying}
                className="h-11 w-11 rounded-xl shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className={`font-display text-base sm:text-lg font-bold truncate ${theme.textPrimary}`}>
                    {currentTrack.title}
                  </h2>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${theme.pillBg}`}>
                    Karaoke Stage
                  </span>
                </div>
                <p className={`text-xs ${theme.textSecondary} truncate`}>
                  {currentTrack.artistName} • {currentTrack.musicalKey} • {currentTrack.bpm} BPM
                </p>
              </div>
            </div>

            {/* Multi-Language Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              <div className={`inline-flex flex-wrap items-center rounded-xl border ${theme.border} bg-black/40 p-1`}>
                <Languages className={`ml-2 mr-1.5 h-3.5 w-3.5 ${theme.accentText}`} />
                {(
                  [
                    { id: 'original', label: 'Original' },
                    { id: 'hinglish', label: 'Hinglish' },
                    { id: 'hindi', label: 'Hindi' },
                    { id: 'english', label: 'English' },
                    { id: 'dual', label: 'Dual View' },
                  ] as { id: LyricLanguageMode; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLyricLanguageMode(opt.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      lyricLanguageMode === opt.id
                        ? `${theme.accentBg}`
                        : `${theme.textMuted} hover:text-white`
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={toggleKaraokeVocalReduction}
                className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  karaokeVocalReduction
                    ? 'border-emerald-400/50 bg-emerald-400/20 text-emerald-200'
                    : `${theme.border} bg-white/5 ${theme.textSecondary}`
                }`}
              >
                <AudioWaveform className="h-3.5 w-3.5" />
                <span>{karaokeVocalReduction ? 'Vocal Cut ON' : 'Vocal Cut'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsDuetStudioOpen(true)}
                className={`hidden md:inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-400/15 px-3 py-1.5 text-xs font-bold text-cyan-200 cursor-pointer`}
              >
                <Radio className="h-3.5 w-3.5" />
                <span>Duet Studio</span>
              </button>

              <button
                type="button"
                onClick={() => toggleLikeTrack(currentTrack.id)}
                className={`rounded-xl border ${theme.border} bg-white/5 p-2 cursor-pointer ${
                  isLiked ? 'text-rose-400' : theme.textMuted
                }`}
                aria-label="Like track"
              >
                <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => setIsKaraokeOpen(false)}
                aria-label="Close karaoke overlay"
                className={`rounded-xl border ${theme.border} bg-white/10 p-2 ${theme.textPrimary} hover:bg-white/20 cursor-pointer`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Center Lyrics Stage + Vocal Booth */}
          <div className="relative z-10 flex-1 overflow-hidden px-4 py-6 sm:px-8">
            <div className="mx-auto grid h-full max-w-6xl grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Timestamped Synced Lyrics Column */}
              <div className="lg:col-span-8 flex flex-col overflow-y-auto pr-2 space-y-4 py-8">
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
                      : line.original;
                  const secondaryText =
                    lyricLanguageMode === 'dual'
                      ? currentTrack.languageLabel.startsWith('English')
                        ? line.hindi
                        : line.english
                      : null;

                  const lineSpan = Math.max(1, line.endTime - line.time);
                  const lastEnd =
                    currentTrack.lyrics[currentTrack.lyrics.length - 1]?.endTime || 60;
                  const effectiveTime =
                    currentTime > lastEnd ? currentTime % lastEnd : currentTime;
                  const lineProgress = isActive
                    ? Math.min(100, Math.max(0, ((effectiveTime - line.time) / lineSpan) * 100))
                    : 0;

                  return (
                    <motion.button
                      key={`${line.time}-${idx}`}
                      ref={isActive ? activeLineRef : null}
                      type="button"
                      onClick={() => seekTo(line.time)}
                      animate={{
                        scale: isActive ? 1.02 : 0.98,
                        opacity: isActive ? 1 : isPast ? 0.38 : 0.58,
                      }}
                      transition={{ type: 'spring', stiffness: 300, damping: 26 }}
                      className={`w-full text-left rounded-3xl border px-5 py-4 transition-all duration-300 cursor-pointer ${
                        isActive
                          ? `${theme.borderStrong} bg-white/[0.09] ${theme.accentGlow} blur-0`
                          : 'border-transparent blur-[1.2px] hover:blur-0 hover:opacity-90 hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className={`text-[10px] font-mono-code ${theme.textMuted}`}>
                          {formatTime(line.time)}
                        </span>
                        {line.cue && (
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${theme.pillBg}`}>
                            {line.cue}
                          </span>
                        )}
                      </div>

                      <div
                        className={`font-display text-xl sm:text-3xl font-extrabold leading-snug ${
                          isActive ? theme.textPrimary : theme.textSecondary
                        }`}
                      >
                        {primaryText}
                      </div>

                      {secondaryText && secondaryText !== primaryText && (
                        <div className={`mt-1.5 text-xs sm:text-sm ${isActive ? theme.accentText : theme.textMuted}`}>
                          {secondaryText}
                        </div>
                      )}

                      {isActive && (
                        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/15">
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

              {/* Right Vocal & Duet Booth Panel */}
              <div className="hidden lg:flex lg:col-span-4 flex-col justify-between rounded-3xl border border-white/10 bg-black/35 p-5 backdrop-blur-xl">
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className={`h-4 w-4 ${theme.accentText}`} />
                      <h3 className={`font-display text-sm font-bold ${theme.textPrimary}`}>
                        Vocal & Duet Booth
                      </h3>
                    </div>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${theme.pillBg}`}>
                      LIVE SYNC
                    </span>
                  </div>

                  {/* Mic Monitor Toggle */}
                  <div className={`rounded-2xl border ${theme.border} bg-white/[0.04] p-4 space-y-3`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-semibold ${theme.textSecondary}`}>
                        Microphone Monitor
                      </span>
                      <button
                        type="button"
                        onClick={() => setMicActive((m) => !m)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                          micActive
                            ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/40'
                            : 'bg-white/10 text-white'
                        }`}
                      >
                        {micActive ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                        <span>{micActive ? 'Mic Live' : 'Enable Mic'}</span>
                      </button>
                    </div>

                    {/* Pitch / Input Level Meter */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-mono-code">
                        <span className={theme.textMuted}>Input Signal</span>
                        <span className={theme.accentText}>{micActive ? `${micLevel}%` : 'Standby'}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          animate={{ width: micActive ? `${micLevel}%` : '6%' }}
                          transition={{ duration: 0.12 }}
                          className={`h-full rounded-full ${theme.progressFill}`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Vocal Guide Mix */}
                  <div className={`rounded-2xl border ${theme.border} bg-white/[0.04] p-4 space-y-2.5`}>
                    <div className="flex items-center justify-between text-xs">
                      <span className={`flex items-center gap-1.5 font-semibold ${theme.textSecondary}`}>
                        <Volume2 className={`h-3.5 w-3.5 ${theme.accentText}`} />
                        Lead Vocal Guide
                      </span>
                      <span className={`font-mono-code ${theme.textPrimary}`}>{vocalGuideMix}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={vocalGuideMix}
                      onChange={(e) => setVocalGuideMix(Number(e.target.value))}
                      className="swar-range w-full h-1.5 rounded-full bg-white/15"
                    />
                    <div className={`flex justify-between text-[10px] ${theme.textMuted}`}>
                      <span>Instrumental Only</span>
                      <span>Full Lead Guide</span>
                    </div>
                  </div>
                </div>

                {/* Save Duet Take Button */}
                <div className="space-y-2.5 pt-4 border-t border-white/10">
                  {duetSavedToast && (
                    <div className="flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-3 py-2 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>Duet take saved to My Library!</span>
                    </div>
                  )}
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={handleSaveDuet}
                    className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-xs font-bold ${theme.accentBg} ${theme.accentGlow} cursor-pointer`}
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Save Duet to Library</span>
                  </motion.button>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Karaoke Transport Bar */}
          <div className={`relative z-10 border-t ${theme.border} bg-black/45 px-4 py-3.5 sm:px-8 backdrop-blur-xl`}>
            <div className="mx-auto max-w-4xl space-y-2.5">
              <div className="flex items-center gap-3">
                <span className={`text-xs font-mono-code ${theme.textMuted}`}>
                  {formatTime(currentTime)}
                </span>
                <div className="relative flex-1 h-2 rounded-full bg-white/15 cursor-pointer">
                  <div
                    className={`absolute left-0 top-0 h-full rounded-full ${theme.progressFill}`}
                    style={{ width: `${progressPct}%` }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={duration || 1}
                    step={0.25}
                    value={currentTime}
                    onChange={(e) => seekTo(Number(e.target.value))}
                    className="absolute inset-0 h-full w-full opacity-0 cursor-pointer"
                  />
                </div>
                <span className={`text-xs font-mono-code ${theme.textMuted}`}>
                  {formatTime(duration)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleSaveDuet}
                  className={`lg:hidden inline-flex items-center gap-1.5 rounded-xl border ${theme.border} bg-white/10 px-3 py-2 text-xs font-semibold ${theme.textPrimary}`}
                >
                  <Sparkles className={`h-3.5 w-3.5 ${theme.accentText}`} />
                  <span>{duetSavedToast ? 'Saved!' : 'Save Duet'}</span>
                </button>

                <div className="mx-auto flex items-center gap-4">
                  <button
                    type="button"
                    onClick={prevTrack}
                    className={`rounded-xl p-2 ${theme.textSecondary} hover:text-white cursor-pointer`}
                    aria-label="Previous track"
                  >
                    <SkipBack className="h-5 w-5 fill-current" />
                  </button>
                  <motion.button
                    whileTap={{ scale: 0.92 }}
                    type="button"
                    onClick={togglePlay}
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl ${theme.accentBg} ${theme.accentGlow} cursor-pointer`}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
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
                    className={`rounded-xl p-2 ${theme.textSecondary} hover:text-white cursor-pointer`}
                    aria-label="Next track"
                  >
                    <SkipForward className="h-5 w-5 fill-current" />
                  </button>
                </div>

                <div className="hidden lg:block text-xs font-mono-code text-zinc-400">
                  Click any lyric line to jump
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
