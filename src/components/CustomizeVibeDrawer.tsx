import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Upload,
  Sparkles,
  Image as ImageIcon,
  Sliders,
  Activity,
  Type,
  CheckCircle2,
  ThumbsUp,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { useAuth } from '../context/AuthContext';
import { VIBE_BACKGROUND_PRESETS } from '../data/mockData';
import { LyricTypography, VibeVisualizerStyle } from '../types/music';
import { uploadMediaToStorage } from '../firebase/storageService';

interface CustomizeVibeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const VISUALIZER_OPTIONS: { id: VibeVisualizerStyle; label: string; desc: string }[] = [
  { id: 'waveform', label: 'Waveform Line', desc: 'Fluid oscilloscope trace' },
  { id: 'circular', label: 'Circular Pulse', desc: 'Radial halo spectrum' },
  { id: 'particles', label: 'Floating Particles', desc: 'Bass-reactive stardust' },
  { id: 'off', label: 'Off', desc: 'Clean pure visual canvas' },
];

const TYPOGRAPHY_OPTIONS: {
  id: LyricTypography;
  label: string;
  sampleClass: string;
}[] = [
  { id: 'modern-sans', label: 'Modern Sans', sampleClass: 'font-lyric-sans' },
  { id: 'editorial-serif', label: 'Editorial Serif', sampleClass: 'font-lyric-serif' },
  { id: 'cyberpunk-mono', label: 'Cyberpunk Mono', sampleClass: 'font-lyric-mono' },
  { id: 'handwritten-brush', label: 'Handwritten Brush', sampleClass: 'font-lyric-brush' },
];

export const CustomizeVibeDrawer: React.FC<CustomizeVibeDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const {
    currentTrack,
    currentVibeConfig,
    songVibePresets,
    updateVibeConfig,
    publishSongVibePreset,
    toggleLikeVibePreset,
    applySongVibePreset,
  } = useAudio();

  const [skinName, setSkinName] = useState('');
  const [publishToast, setPublishToast] = useState(false);

  const trackPresets = songVibePresets.filter((p) => p.trackId === currentTrack.id);

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const uploadedUrl = await uploadMediaToStorage(file, 'vibes', user?.uid || 'guest');
    updateVibeConfig(currentTrack.id, {
      backgroundPreset: 'custom',
      customBgUrl: uploadedUrl,
    });
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    publishSongVibePreset(
      currentTrack.id,
      skinName.trim() || `${currentTrack.title} Custom Vibe`,
      '@you'
    );
    setSkinName('');
    setPublishToast(true);
    setTimeout(() => setPublishToast(false), 2500);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop click area */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px]"
          />

          {/* Slide-Over Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 32 }}
            className={`fixed right-0 top-0 bottom-0 z-50 flex w-full max-w-md flex-col border-l ${theme.borderStrong} ${theme.surfaceElevated} shadow-2xl`}
          >
            {/* Header */}
            <div className={`flex items-center justify-between border-b ${theme.border} px-5 py-4`}>
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className={`h-4 w-4 ${theme.accentText}`} />
                  <h3 className={`font-display text-base font-bold ${theme.textPrimary}`}>
                    Customize Vibe
                  </h3>
                </div>
                <p className={`text-[11px] ${theme.textMuted}`}>
                  Visual stage for "{currentTrack.title}"
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Customize Vibe drawer"
                className={`rounded-xl border ${theme.border} bg-white/5 p-2 ${theme.textSecondary} hover:text-white cursor-pointer`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
              {/* 1. Background Presets + Upload Custom Image/GIF */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>
                    <ImageIcon className={`h-3.5 w-3.5 ${theme.accentText}`} />
                    Background Layer
                  </h4>
                  <label
                    className={`inline-flex items-center gap-1.5 rounded-xl border ${theme.borderStrong} bg-white/10 px-2.5 py-1 text-[11px] font-semibold ${theme.textPrimary} hover:bg-white/15 cursor-pointer`}
                  >
                    <Upload className="h-3 w-3" />
                    <span>Upload Image / GIF</span>
                    <input
                      type="file"
                      accept="image/*,.gif"
                      onChange={handleUploadImage}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {VIBE_BACKGROUND_PRESETS.map((preset) => {
                    const active = currentVibeConfig.backgroundPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          updateVibeConfig(currentTrack.id, { backgroundPreset: preset.id })
                        }
                        className={`group relative overflow-hidden rounded-2xl border p-2.5 text-left transition-all cursor-pointer ${
                          active
                            ? `${theme.borderStrong} ring-2 ring-white/40`
                            : `${theme.border} opacity-80 hover:opacity-100`
                        }`}
                      >
                        <div
                          className="h-14 w-full rounded-xl bg-cover bg-center mb-2 relative overflow-hidden"
                          style={{ background: preset.gradientCss }}
                        >
                          <img
                            src={preset.imageUrl}
                            alt={preset.name}
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className={`text-xs font-bold truncate ${theme.textPrimary}`}>
                          {preset.name}
                        </div>
                        <div className={`text-[10px] truncate ${theme.textMuted}`}>
                          {preset.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {currentVibeConfig.backgroundPreset === 'custom' &&
                  currentVibeConfig.customBgUrl && (
                    <div className={`flex items-center justify-between rounded-xl border ${theme.borderStrong} bg-white/10 px-3 py-2 text-xs`}>
                      <span className={theme.accentText}>Custom uploaded image/GIF active</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateVibeConfig(currentTrack.id, { backgroundPreset: 'rainy-neon' })
                        }
                        className={`text-[11px] underline ${theme.textMuted} hover:text-white cursor-pointer`}
                      >
                        Reset
                      </button>
                    </div>
                  )}
              </section>

              {/* 2. Blur & Vignette Darkness */}
              <section className={`rounded-2xl border ${theme.border} bg-black/30 p-4 space-y-4`}>
                <h4 className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>
                  <Sliders className={`h-3.5 w-3.5 ${theme.accentText}`} />
                  Atmosphere & Depth
                </h4>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className={theme.textSecondary}>Background Blur</span>
                    <span className={`font-mono-code ${theme.textPrimary}`}>
                      {currentVibeConfig.blurPx}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={28}
                    value={currentVibeConfig.blurPx}
                    onChange={(e) =>
                      updateVibeConfig(currentTrack.id, { blurPx: Number(e.target.value) })
                    }
                    className="swar-range w-full h-1.5 rounded-full bg-white/15"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className={theme.textSecondary}>Vignette Darkness</span>
                    <span className={`font-mono-code ${theme.textPrimary}`}>
                      {currentVibeConfig.vignetteOpacity}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={90}
                    value={currentVibeConfig.vignetteOpacity}
                    onChange={(e) =>
                      updateVibeConfig(currentTrack.id, {
                        vignetteOpacity: Number(e.target.value),
                      })
                    }
                    className="swar-range w-full h-1.5 rounded-full bg-white/15"
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
                  <div>
                    <div className={`text-xs font-semibold ${theme.textSecondary}`}>
                      Film Grain Texture
                    </div>
                    <div className={`text-[10px] ${theme.textMuted}`}>
                      Subtle analog noise layer over backdrop
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateVibeConfig(currentTrack.id, {
                        grainEnabled: !(currentVibeConfig.grainEnabled ?? true),
                      })
                    }
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      (currentVibeConfig.grainEnabled ?? true)
                        ? `${theme.accentBg} border-transparent`
                        : `${theme.border} bg-white/5 ${theme.textMuted}`
                    }`}
                  >
                    {(currentVibeConfig.grainEnabled ?? true) ? 'Grain ON' : 'Grain OFF'}
                  </button>
                </div>
              </section>

              {/* 3. Visualizer Style */}
              <section className="space-y-3">
                <h4 className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>
                  <Activity className={`h-3.5 w-3.5 ${theme.accentText}`} />
                  Canvas Audio Visualizer
                </h4>

                <div className="grid grid-cols-2 gap-2">
                  {VISUALIZER_OPTIONS.map((opt) => {
                    const active = currentVibeConfig.visualizerStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateVibeConfig(currentTrack.id, { visualizerStyle: opt.id })
                        }
                        className={`rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                          active
                            ? `${theme.borderStrong} bg-white/10 ${theme.accentGlow}`
                            : `${theme.border} bg-black/25 hover:bg-white/[0.05]`
                        }`}
                      >
                        <div className={`text-xs font-bold ${theme.textPrimary}`}>
                          {opt.label}
                        </div>
                        <div className={`text-[10px] ${theme.textMuted} mt-0.5`}>
                          {opt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 4. Lyric Typography Styles */}
              <section className="space-y-3">
                <h4 className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>
                  <Type className={`h-3.5 w-3.5 ${theme.accentText}`} />
                  Lyric Typography
                </h4>

                <div className="grid grid-cols-2 gap-2">
                  {TYPOGRAPHY_OPTIONS.map((typo) => {
                    const active = currentVibeConfig.lyricTypography === typo.id;
                    return (
                      <button
                        key={typo.id}
                        type="button"
                        onClick={() =>
                          updateVibeConfig(currentTrack.id, { lyricTypography: typo.id })
                        }
                        className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                          active
                            ? `${theme.borderStrong} bg-white/10 ${theme.accentGlow}`
                            : `${theme.border} bg-black/25 hover:bg-white/[0.05]`
                        }`}
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-base font-bold ${typo.sampleClass} ${theme.textPrimary}`}
                        >
                          Aa
                        </span>
                        <span className={`text-xs font-semibold ${theme.textPrimary}`}>
                          {typo.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 5. Save & Publish Vibe Skin */}
              <form
                onSubmit={handlePublish}
                className={`rounded-2xl border ${theme.borderStrong} bg-white/[0.04] p-4 space-y-3`}
              >
                <h4 className={`font-display text-xs font-bold uppercase tracking-wider ${theme.accentText}`}>
                  Publish Community Vibe Skin
                </h4>
                <input
                  type="text"
                  value={skinName}
                  onChange={(e) => setSkinName(e.target.value)}
                  placeholder="Name your skin (e.g., Neon Monsoon 3AM)"
                  className={`w-full rounded-xl border ${theme.border} bg-black/50 px-3 py-2 text-xs ${theme.textPrimary} placeholder:text-zinc-500 focus:outline-none`}
                />
                <button
                  type="submit"
                  className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold ${theme.accentBg} ${theme.accentGlow} cursor-pointer`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Save & Publish Vibe Skin</span>
                </button>
                {publishToast && (
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Vibe skin published to song presets!</span>
                  </div>
                )}
              </form>

              {/* Community Presets on this Song */}
              {trackPresets.length > 0 && (
                <section className="space-y-2.5 pb-4">
                  <h4 className={`text-xs font-bold uppercase tracking-wider ${theme.textMuted}`}>
                    Community Skins on This Song ({trackPresets.length})
                  </h4>
                  <div className="space-y-2">
                    {trackPresets.map((preset) => (
                      <div
                        key={preset.id}
                        className={`flex items-center justify-between gap-2 rounded-2xl border ${theme.border} bg-black/30 p-3`}
                      >
                        <div className="min-w-0">
                          <div className={`text-xs font-bold truncate ${theme.textPrimary}`}>
                            {preset.name}
                          </div>
                          <div className={`text-[10px] ${theme.textMuted}`}>
                            by {preset.creator} • {preset.config.visualizerStyle} • {preset.createdAt}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleLikeVibePreset(preset.id)}
                            className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                              preset.likedByMe
                                ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-300'
                                : `${theme.border} bg-white/5 ${theme.textSecondary}`
                            }`}
                          >
                            <ThumbsUp className="h-3 w-3" />
                            <span>{preset.likes}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => applySongVibePreset(preset)}
                            className={`rounded-xl px-2.5 py-1 text-[11px] font-bold ${theme.accentBg} cursor-pointer`}
                          >
                            Apply
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
