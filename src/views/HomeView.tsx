import React from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Pause,
  Sparkles,
  Mic2,
  Heart,
  TrendingUp,
  Headphones,
  ArrowUpRight,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { CoverArt } from '../components/CoverArt';
import { BalancedCatalogShowcase } from '../components/BalancedCatalogShowcase';
import { formatTime } from '../utils/format';
import { NavSection } from '../types/music';

interface HomeViewProps {
  onNavigate: (section: NavSection) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate }) => {
  const { theme } = useTheme();
  const {
    tracks,
    currentTrack,
    isPlaying,
    playTrack,
    likedTrackIds,
    toggleLikeTrack,
    playlists,
    songVibePresets,
    applySongVibePreset,
    setIsVibePlayerOpen,
  } = useAudio();

  const quickGridTracks = tracks.slice(0, 6);
  const topSkins = songVibePresets.slice(0, 4);

  return (
    <div className="space-y-8 pb-8">
      {/* Flagship Greeting & Quick Jump-Back Grid (Spotify-inspired) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B82F6]">
              SWAR STUDIO DASHBOARD
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-0.5">
              Good evening, Creator
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsVibePlayerOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${theme.accentBg} ${theme.accentBgHover} transition-colors cursor-pointer`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Open Vibe Stage</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('studio-upload')}
              className={`inline-flex items-center gap-1.5 rounded-xl border ${theme.border} ${theme.surface} ${theme.surfaceHover} px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer`}
            >
              <span>Upload Track</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#3B82F6]" />
            </button>
          </div>
        </div>

        {/* 6-Tile Quick Play Grid */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {quickGridTracks.map((track) => {
            const playingThis = currentTrack.id === track.id && isPlaying;
            return (
              <motion.div
                key={track.id}
                whileHover={{ y: -1 }}
                className={`group flex items-center justify-between gap-3 overflow-hidden rounded-xl border ${theme.border} ${theme.surface} ${theme.surfaceHover} pr-3 transition-colors`}
              >
                <button
                  type="button"
                  onClick={() => playTrack(track)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <CoverArt
                    src={track.coverUrl}
                    alt={track.title}
                    gradient={track.fallbackGradient}
                    isPlaying={playingThis}
                    className="h-14 w-14 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">
                      {track.title}
                    </div>
                    <div className="text-xs text-zinc-400 truncate">
                      {track.artistName}
                    </div>
                  </div>
                </button>

                <motion.button
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  type="button"
                  onClick={() => playTrack(track)}
                  aria-label={playingThis ? `Pause ${track.title}` : `Play ${track.title}`}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all cursor-pointer shadow-lg ${
                    playingThis
                      ? 'bg-[#3B82F6] text-white opacity-100'
                      : 'bg-[#3B82F6] text-white opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {playingThis ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 fill-current ml-0.5" />
                  )}
                </motion.button>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 50/50 Balanced Indian & Global Showcase */}
      <BalancedCatalogShowcase />

      {/* Featured Curated Playlists Row */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-white">
            Made For Your Late-Night Sessions
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('playlists')}
            className="text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
          >
            View all →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {playlists.slice(0, 3).map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => onNavigate('playlists')}
              className={`group text-left rounded-2xl border ${theme.border} ${theme.surface} ${theme.surfaceHover} p-4 transition-colors cursor-pointer`}
            >
              <div
                className="h-28 w-full rounded-xl p-3 flex items-end justify-between mb-3"
                style={{
                  background: `linear-gradient(135deg, ${pl.coverGradient[0]}99, ${pl.coverGradient[1]}aa, #111114)`,
                }}
              >
                <span className="rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  {pl.mood}
                </span>
                <span className="rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-mono-code text-zinc-200">
                  {pl.trackIds.length} tracks
                </span>
              </div>
              <div className="font-display text-sm font-bold text-white truncate">
                {pl.title}
              </div>
              <div className="text-xs text-zinc-400 line-clamp-2 mt-1">
                {pl.description}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Community Vibe Skins & Quick Track Table */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className={`lg:col-span-7 rounded-2xl border ${theme.border} ${theme.surface} p-5 space-y-3`}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#3B82F6]" />
              Catalog Highlights
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('trending')}
              className="text-xs font-semibold text-[#60A5FA] hover:underline cursor-pointer"
            >
              Full Charts
            </button>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {tracks.slice(0, 5).map((track, idx) => {
              const playingThis = currentTrack.id === track.id && isPlaying;
              const isLiked = likedTrackIds.includes(track.id);
              return (
                <div
                  key={track.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-1"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 text-xs font-mono-code text-zinc-500">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <CoverArt
                      src={track.coverUrl}
                      alt={track.title}
                      gradient={track.fallbackGradient}
                      className="h-10 w-10 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">
                        {track.title}
                      </div>
                      <div className="text-xs text-zinc-400 truncate">
                        {track.artistName} • {track.genre}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline text-xs font-mono-code text-zinc-500">
                      {formatTime(track.duration)}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleLikeTrack(track.id)}
                      className={`rounded-lg p-1.5 cursor-pointer ${
                        isLiked ? 'text-[#3B82F6]' : 'text-zinc-500 hover:text-white'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => playTrack(track, true)}
                      className="rounded-lg p-1.5 text-zinc-400 hover:text-white cursor-pointer"
                      title="Karaoke"
                    >
                      <Mic2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => playTrack(track)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1F1F26] text-white hover:bg-[#3B82F6] transition-colors cursor-pointer"
                    >
                      {playingThis ? (
                        <Pause className="h-3.5 w-3.5 fill-current" />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`lg:col-span-5 rounded-2xl border ${theme.border} ${theme.surface} p-5 space-y-3`}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Headphones className="h-4 w-4 text-[#3B82F6]" />
              Top Community Vibe Skins
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('studio-vibes')}
              className="text-xs font-semibold text-[#60A5FA] hover:underline cursor-pointer"
            >
              Build Skin
            </button>
          </div>

          <div className="space-y-2.5">
            {topSkins.map((skin) => {
              const song = tracks.find((t) => t.id === skin.trackId);
              return (
                <div
                  key={skin.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#111114] p-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {skin.name}
                    </div>
                    <div className="text-[11px] text-zinc-400 truncate">
                      {song?.title ?? 'Track'} • {skin.creator} • {skin.likes} upvotes
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (song) playTrack(song);
                      applySongVibePreset(skin);
                      setIsVibePlayerOpen(true);
                    }}
                    className="shrink-0 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 px-2.5 py-1.5 text-[11px] font-bold text-[#60A5FA] hover:bg-[#3B82F6] hover:text-white transition-colors cursor-pointer"
                  >
                    Launch
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
