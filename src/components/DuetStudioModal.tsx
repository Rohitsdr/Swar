import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Headphones,
  Mic,
  Square,
  Play,
  Pause,
  Download,
  Sparkles,
  CheckCircle2,
  Sliders,
  Radio,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { CoverArt } from './CoverArt';
import { formatTime } from '../utils/format';
import {
  decodeTrackToAudioBuffer,
  mixDuetWithOfflineContext,
  triggerBlobDownload,
} from '../utils/audioProcessing';

type RecordingPhase = 'idle' | 'countdown' | 'recording' | 'review';

export const DuetStudioModal: React.FC = () => {
  const { theme } = useTheme();
  const {
    currentTrack,
    isDuetStudioOpen,
    setIsDuetStudioOpen,
    playTrack,
    seekTo,
    togglePlay,
    isPlaying,
    currentTime,
    saveDuet,
  } = useAudio();

  const [phase, setPhase] = useState<RecordingPhase>('idle');
  const [countdown, setCountdown] = useState<number>(3);
  const [micLevel, setMicLevel] = useState<number>(0);
  const [micReady, setMicReady] = useState<boolean>(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [recordElapsed, setRecordElapsed] = useState<number>(0);

  // Post-recording mix controls: 0 = 100% Beat, 100 = 100% Vocal (50 = balanced)
  const [vocalBeatBalance, setVocalBeatBalance] = useState<number>(60);
  const [isPreviewingMix, setIsPreviewingMix] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [savedToLibrary, setSavedToLibrary] = useState<boolean>(false);

  const micStreamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const vocalBufferRef = useRef<AudioBuffer | null>(null);
  const beatBufferRef = useRef<AudioBuffer | null>(null);
  const previewCtxRef = useRef<AudioContext | null>(null);
  const previewNodesRef = useRef<{
    beatSrc: AudioBufferSourceNode;
    vocalSrc: AudioBufferSourceNode;
    beatGain: GainNode;
    vocalGain: GainNode;
  } | null>(null);

  // Stop preview helper
  const stopMixPreview = () => {
    if (previewNodesRef.current) {
      try {
        previewNodesRef.current.beatSrc.stop();
        previewNodesRef.current.vocalSrc.stop();
      } catch {
        // Already stopped
      }
      previewNodesRef.current = null;
    }
    if (previewCtxRef.current) {
      previewCtxRef.current.close().catch(() => {});
      previewCtxRef.current = null;
    }
    setIsPreviewingMix(false);
  };

  // Initialize live mic meter when modal opens
  useEffect(() => {
    if (!isDuetStudioOpen) {
      stopMixPreview();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
        micStreamRef.current = null;
      }
      if (micCtxRef.current) {
        micCtxRef.current.close().catch(() => {});
        micCtxRef.current = null;
      }
      setPhase('idle');
      setMicReady(false);
      setMicLevel(0);
      setRecordElapsed(0);
      setSavedToLibrary(false);
      return;
    }

    let rafId = 0;
    let cancelled = false;

    const initMic = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMicError('Microphone API unavailable in this browser.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        micStreamRef.current = stream;
        setMicReady(true);
        setMicError(null);

        const ctx = new AudioContext();
        micCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        source.connect(analyser);
        const data = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

        const tick = () => {
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const avg = sum / data.length;
          setMicLevel(Math.min(100, Math.round((avg / 110) * 100)));
          rafId = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        setMicError('Microphone permission denied — allow mic access to record vocals.');
        setMicReady(false);
      }
    };

    initMic();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isDuetStudioOpen]);

  const beginRecording = useCallback(() => {
    setRecordElapsed(0);
    recordedChunksRef.current = [];
    vocalBufferRef.current = null;

    if (!isPlaying) {
      playTrack(currentTrack);
    }
    seekTo(0);

    if (micStreamRef.current && typeof MediaRecorder !== 'undefined') {
      try {
        const recorder = new MediaRecorder(micStreamRef.current);
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) {
            recordedChunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = async () => {
          const rawBlob = new Blob(recordedChunksRef.current, {
            type: recorder.mimeType || 'audio/webm',
          });
          const tempCtx = new AudioContext();
          try {
            const arr = await rawBlob.arrayBuffer();
            vocalBufferRef.current = await tempCtx.decodeAudioData(arr);
          } catch {
            vocalBufferRef.current = tempCtx.createBuffer(
              1,
              Math.max(44100, 4 * 44100),
              44100
            );
          } finally {
            tempCtx.close().catch(() => {});
          }

          beatBufferRef.current = await decodeTrackToAudioBuffer(
            currentTrack.audioUrl,
            currentTrack.duration,
            currentTrack.bpm
          );
          setPhase('review');
        };

        recorder.start(250);
        setPhase('recording');
        return;
      } catch {
        // Fallback if MediaRecorder instantiation fails
      }
    }

    setPhase('recording');
  }, [currentTrack, isPlaying, playTrack, seekTo]);

  // Countdown timer -> starts MediaRecorder + backing track
  useEffect(() => {
    if (phase !== 'countdown') return;
    if (countdown <= 0) {
      beginRecording();
      return;
    }
    const timer = window.setTimeout(() => setCountdown((c) => c - 1), 850);
    return () => clearTimeout(timer);
  }, [phase, countdown, beginRecording]);

  // Recording elapsed timer
  useEffect(() => {
    if (phase !== 'recording') return;
    const interval = window.setInterval(() => {
      setRecordElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  // Live update preview balance slider while listening
  useEffect(() => {
    if (!previewNodesRef.current || !previewCtxRef.current) return;
    const vocalGainVal = (vocalBeatBalance / 100) * 1.4;
    const beatGainVal = ((100 - vocalBeatBalance) / 100) * 1.1;
    const now = previewCtxRef.current.currentTime;
    previewNodesRef.current.vocalGain.gain.setTargetAtTime(vocalGainVal, now, 0.03);
    previewNodesRef.current.beatGain.gain.setTargetAtTime(beatGainVal, now, 0.03);
  }, [vocalBeatBalance]);

  const startCountdown = () => {
    stopMixPreview();
    setSavedToLibrary(false);
    setCountdown(3);
    setPhase('countdown');
  };

  const stopRecording = () => {
    if (isPlaying) {
      togglePlay();
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    } else {
      decodeTrackToAudioBuffer(
        currentTrack.audioUrl,
        currentTrack.duration,
        currentTrack.bpm
      ).then((beatBuf) => {
        beatBufferRef.current = beatBuf;
        const ctx = new AudioContext();
        vocalBufferRef.current = ctx.createBuffer(
          1,
          Math.max(44100 * 4, recordElapsed * 44100),
          44100
        );
        ctx.close().catch(() => {});
        setPhase('review');
      });
    }
  };

  const toggleMixPreview = async () => {
    if (isPreviewingMix) {
      stopMixPreview();
      return;
    }
    if (!beatBufferRef.current || !vocalBufferRef.current) return;

    const ctx = new AudioContext();
    previewCtxRef.current = ctx;

    const beatSrc = ctx.createBufferSource();
    beatSrc.buffer = beatBufferRef.current;

    const vocalSrc = ctx.createBufferSource();
    vocalSrc.buffer = vocalBufferRef.current;

    const beatGain = ctx.createGain();
    const vocalGain = ctx.createGain();
    vocalGain.gain.value = (vocalBeatBalance / 100) * 1.4;
    beatGain.gain.value = ((100 - vocalBeatBalance) / 100) * 1.1;

    beatSrc.connect(beatGain);
    beatGain.connect(ctx.destination);
    vocalSrc.connect(vocalGain);
    vocalGain.connect(ctx.destination);

    previewNodesRef.current = { beatSrc, vocalSrc, beatGain, vocalGain };

    vocalSrc.onended = () => {
      stopMixPreview();
    };

    beatSrc.start(0, 0, vocalBufferRef.current.duration);
    vocalSrc.start(0);
    setIsPreviewingMix(true);
  };

  const handleDownloadDuet = async () => {
    if (!beatBufferRef.current || !vocalBufferRef.current) return;
    setIsExporting(true);
    try {
      const vocalGainVal = (vocalBeatBalance / 100) * 1.4;
      const beatGainVal = ((100 - vocalBeatBalance) / 100) * 1.1;
      const wavBlob = await mixDuetWithOfflineContext(
        beatBufferRef.current,
        vocalBufferRef.current,
        beatGainVal,
        vocalGainVal
      );
      const safeTitle = currentTrack.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      triggerBlobDownload(wavBlob, `${safeTitle}-duet-mix.wav`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveToLibrary = () => {
    saveDuet({
      trackId: currentTrack.id,
      partnerName: `${currentTrack.artistName} (Open-Verse Duet)`,
      harmonyScore: 95,
      vocalMix: `Vocal ${vocalBeatBalance}% / Beat ${100 - vocalBeatBalance}%`,
      durationSec: Math.max(8, recordElapsed),
    });
    setSavedToLibrary(true);
  };

  // Active lyric index for Open-Verse Duet teleprompter
  const activeLyricIndex = useMemo(() => {
    const lyrics = currentTrack.lyrics;
    if (!lyrics.length) return 0;
    const lastEnd = lyrics[lyrics.length - 1].endTime || 60;
    const t = currentTime > lastEnd ? currentTime % lastEnd : currentTime;
    const idx = lyrics.findIndex((l) => t >= l.time && t < l.endTime);
    return idx >= 0 ? idx : 0;
  }, [currentTrack.lyrics, currentTime]);

  return (
    <AnimatePresence>
      {isDuetStudioOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-xl"
        >
          <motion.div
            initial={{ scale: 0.94, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 14, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/[0.12] bg-[#111114]/92 backdrop-blur-2xl shadow-[0_24px_80px_rgba(0,0,0,0.75)]"
          >
            {/* Header */}
            <div className={`flex items-center justify-between border-b ${theme.border} px-5 py-4`}>
              <div className="flex items-center gap-3">
                <CoverArt
                  src={currentTrack.coverUrl}
                  alt={currentTrack.title}
                  gradient={currentTrack.fallbackGradient}
                  className="h-11 w-11 rounded-xl shrink-0"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className={`font-display text-base sm:text-lg font-bold ${theme.textPrimary}`}>
                      Sing & Duet Recording Studio
                    </h3>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${theme.pillBg}`}>
                      OPEN VERSE
                    </span>
                  </div>
                  <p className={`text-xs ${theme.textMuted}`}>
                    {currentTrack.title} • {currentTrack.artistName}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsDuetStudioOpen(false)}
                aria-label="Close Duet Studio"
                className={`rounded-xl border ${theme.border} bg-white/5 p-2 ${theme.textMuted} hover:text-white cursor-pointer`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Headphones Prompt Banner */}
              <div className="flex items-center gap-3 rounded-2xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-3 text-xs text-cyan-100">
                <Headphones className="h-5 w-5 shrink-0 text-cyan-300" />
                <div>
                  <span className="font-bold">Pro Studio Tip: Wear Headphones!</span>{' '}
                  <span className="text-cyan-200/80">
                    Monitoring with headphones keeps the backing beat out of your microphone for crystal-clear vocal stems.
                  </span>
                </div>
              </div>

              {/* Live Mic Input Meter */}
              <div className={`rounded-2xl border ${theme.border} bg-black/35 p-4 space-y-2.5`}>
                <div className="flex items-center justify-between">
                  <span className={`flex items-center gap-2 text-xs font-semibold ${theme.textSecondary}`}>
                    <Mic className={`h-4 w-4 ${micReady ? 'text-emerald-400' : theme.textMuted}`} />
                    {micReady ? 'Live Microphone Input Meter' : micError ?? 'Initializing microphone...'}
                  </span>
                  <span className={`font-mono-code text-xs ${theme.accentText}`}>
                    {micReady ? `${micLevel}%` : 'OFFLINE'}
                  </span>
                </div>

                <div
                  className="grid gap-1 h-4 items-center"
                  style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}
                >
                  {Array.from({ length: 24 }).map((_, idx) => {
                    const threshold = ((idx + 1) / 24) * 100;
                    const active = micLevel >= threshold;
                    const barColor =
                      idx > 19
                        ? 'bg-rose-400'
                        : idx > 14
                        ? 'bg-amber-400'
                        : 'bg-emerald-400';
                    return (
                      <div
                        key={idx}
                        className={`h-full rounded-sm transition-colors duration-75 ${
                          active ? barColor : 'bg-white/10'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Countdown Overlay Banner */}
              {phase === 'countdown' && (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex flex-col items-center justify-center rounded-3xl border border-white/25 bg-black/55 py-10 text-center"
                >
                  <span className={`text-xs font-bold uppercase tracking-widest ${theme.accentText}`}>
                    Get Ready To Sing
                  </span>
                  <motion.div
                    key={countdown}
                    initial={{ scale: 1.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="mt-2 font-display text-6xl font-extrabold text-white"
                  >
                    {countdown > 0 ? countdown : 'SING!'}
                  </motion.div>
                </motion.div>
              )}

              {/* Open-Verse Duet Lyrics Guide */}
              {phase !== 'review' && (
                <div className={`rounded-2xl border ${theme.border} bg-black/30 p-4 space-y-2.5 max-h-60 overflow-y-auto`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-[11px] font-bold uppercase tracking-wider ${theme.textMuted}`}>
                      Open-Verse Duet Arrangement
                    </span>
                    {phase === 'recording' && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 border border-rose-400/40 px-2.5 py-0.5 text-[11px] font-bold text-rose-300">
                        <Radio className="h-3 w-3 animate-pulse" />
                        REC {formatTime(recordElapsed)}
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    {currentTrack.lyrics.map((line, idx) => {
                      const isUserVerse = idx % 2 === 1;
                      const isActive = phase === 'recording' && idx === activeLyricIndex;
                      return (
                        <div
                          key={`${line.time}-${idx}`}
                          className={`flex items-start justify-between gap-3 rounded-xl border px-3 py-2 transition-all ${
                            isActive
                              ? 'border-white/40 bg-white/15 scale-[1.01]'
                              : isUserVerse
                              ? 'border-cyan-400/30 bg-cyan-400/[0.06]'
                              : 'border-white/5 bg-white/[0.02] opacity-75'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className={`text-xs sm:text-sm font-semibold ${theme.textPrimary}`}>
                              {line.hinglish}
                            </p>
                            <p className={`text-[11px] ${theme.textMuted}`}>{line.english}</p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              isUserVerse
                                ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40'
                                : 'bg-white/10 text-zinc-300'
                            }`}
                          >
                            {isUserVerse ? 'Your Open Verse' : `${currentTrack.artistName}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Post-Recording Mix & Download Studio */}
              {phase === 'review' && (
                <div className={`rounded-3xl border ${theme.borderStrong} bg-white/[0.04] p-5 space-y-5`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sliders className={`h-4 w-4 ${theme.accentText}`} />
                      <h4 className={`font-display text-base font-bold ${theme.textPrimary}`}>
                        Master Your Duet Mix ({formatTime(recordElapsed)} recorded)
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={startCountdown}
                      className={`text-xs font-semibold ${theme.accentText} hover:underline cursor-pointer`}
                    >
                      Re-record Take
                    </button>
                  </div>

                  {/* Vocal vs. Beat Volume Balance Slider */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className={theme.textSecondary}>
                        Beat Backing ({100 - vocalBeatBalance}%)
                      </span>
                      <span className={theme.accentText}>
                        Your Vocals ({vocalBeatBalance}%)
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={vocalBeatBalance}
                      onChange={(e) => setVocalBeatBalance(Number(e.target.value))}
                      className="swar-range w-full h-2 rounded-full bg-white/15"
                    />
                  </div>

                  {/* Mix Actions */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={toggleMixPreview}
                      className={`inline-flex items-center justify-center gap-2 rounded-2xl border ${theme.borderStrong} bg-white/10 py-3 text-xs font-bold ${theme.textPrimary} hover:bg-white/15 cursor-pointer`}
                    >
                      {isPreviewingMix ? (
                        <>
                          <Pause className="h-4 w-4" />
                          <span>Stop Preview</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 fill-current" />
                          <span>Preview Mix</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveToLibrary}
                      className={`inline-flex items-center justify-center gap-2 rounded-2xl border ${theme.border} bg-white/[0.07] py-3 text-xs font-bold ${theme.textPrimary} hover:bg-white/15 cursor-pointer`}
                    >
                      {savedToLibrary ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          <span>Saved to Library</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className={`h-4 w-4 ${theme.accentText}`} />
                          <span>Save to Library</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={handleDownloadDuet}
                      className={`inline-flex items-center justify-center gap-2 rounded-2xl py-3 text-xs font-bold ${theme.accentBg} ${theme.accentGlow} cursor-pointer disabled:opacity-60`}
                    >
                      <Download className="h-4 w-4" />
                      <span>{isExporting ? 'Rendering WAV...' : 'Download Duet (.wav)'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Primary Recording CTA */}
            {phase !== 'review' && (
              <div className={`flex items-center justify-between border-t ${theme.border} px-5 py-4`}>
                <span className={`text-xs ${theme.textMuted}`}>
                  {phase === 'idle'
                    ? '3-2-1 countdown syncs your mic with the track'
                    : phase === 'countdown'
                    ? 'Preparing MediaRecorder...'
                    : 'Sing along on the highlighted Open Verse lines!'}
                </span>

                {phase === 'idle' && (
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={startCountdown}
                    className={`inline-flex items-center gap-2 rounded-2xl px-6 py-2.5 text-xs font-bold ${theme.accentBg} ${theme.accentGlow} cursor-pointer`}
                  >
                    <Mic className="h-4 w-4" />
                    <span>Start 3-2-1 Duet Record</span>
                  </motion.button>
                )}

                {phase === 'recording' && (
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-2 rounded-2xl bg-rose-500 px-6 py-2.5 text-xs font-bold text-white shadow-lg cursor-pointer"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    <span>Stop & Mix Duet</span>
                  </motion.button>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
