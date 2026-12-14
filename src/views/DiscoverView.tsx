import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Pause,
  Mic2,
  Heart,
  Plus,
  Sparkles,
  Flame,
  Paintbrush,
  Check,
  Music2,
  Headphones,
  RefreshCw,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { COMMUNITY_SKINS } from '../data/mockData';
import { CoverArt } from '../components/CoverArt';
import { BalancedCatalogShowcase } from '../components/BalancedCatalogShowcase';
import { formatTime } from '../utils/format';
import { Track } from '../types/music';

interface DiscoverViewProps {
  searchQuery: string;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({ searchQuery }) => {
  const { theme, themeId, setThemeId, visualizerStyle, setVisualizerStyle } = useTheme();
  const {
    tracks,
    currentTrack,
    isPlaying,
    playTrack,
    likedTrackIds,
    toggleLikeTrack,
    playlists,
    addTrackToPlaylist,
    setIsVibePlayerOpen,
    isCatalogLoading,
    catalogError,
    refreshTrendingCatalog,
  } = useAudio();

  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [playlistMenuTrackId, setPlaylistMenuTrackId] = useState<string | null>(null);
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);

  const genres = useMemo(() => {
    const unique = Array.from(new Set(tracks.map((t) => t.genre)));
    return ['All', ...unique];
  }, [tracks]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tracks.filter((t) => {
      const matchesGenre = selectedGenre === 'All' || t.genre === selectedGenre;
      if (!matchesGenre) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.artistName.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q) ||
        t.moodTags.some((tag) => tag.toLowerCase().includes(q)) ||
        t.lyrics.some(
          (l) =>
            l.hinglish.toLowerCase().includes(q) ||
            l.hindi.toLowerCase().includes(q) ||
            l.english.toLowerCase().includes(q) ||
            l.original.toLowerCase().includes(q)
        )
      );
    });
  }, [tracks, selectedGenre, searchQuery]);

  const heroTrack: Track = currentTrack || tracks[0];
  const isHeroPlaying = currentTrack.id === heroTrack.id && isPlaying;

  const handleAddToPlaylist = (playlistId: string, trackId: string) => {
    addTrackToPlaylist(playlistId, trackId);
    setAddedFeedback(`${playlistId}:${trackId}`);
    setTimeout(() => {
      setAddedFeedback(null);
      setPlaylistMenuTrackId(null);
    }, 900);
  };

  return (
    <div className="space-y-8 pb-8">
      {/* Hero Spotlight Banner */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className={`relative overflow-hidden rounded-2xl border ${theme.border} ${theme.surface} p-5 sm:p-7`}
      >
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full blur-3xl opacity-15"
          style={{
            background: 'radial-gradient(circle, #3B82F6, transparent 70%)',
          }}
        />
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <CoverArt
              src={heroTrack.coverUrl}
              alt={heroTrack.title}
              gradient={heroTrack.fallbackGradient}
              isPlaying={isHeroPlaying}
              showDiscOnHover
              className="h-32 w-32 sm:h-40 sm:w-40 shrink-0 rounded-2xl shadow-2xl"
            />
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${theme.pillBg}`}
                >
                  <Flame className="h-3 w-3" />
                  Trending Spotlight
                </span>
                <span className={`text-xs font-mono-code ${theme.textMuted}`}>
                  {heroTrack.bpm} BPM • {heroTrack.musicalKey} • {heroTrack.languageLabel}
                </span>
              </div>

              <h2 className={`font-display text-2xl sm:text-4xl font-extrabold tracking-tight ${theme.textPrimary}`}>
                {heroTrack.title}
              </h2>

              <p className={`text-sm sm:text-base ${theme.textSecondary}`}>
                {heroTrack.artistName}
                {heroTrack.featuring ? (
                  <span className={theme.textMuted}> feat. {heroTrack.featuring}</span>
                ) : null}
                <span className={`mx-2 ${theme.textMuted}`}>•</span>
                <span className={theme.accentText}>{heroTrack.genre}</span>
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => playTrack(heroTrack)}
                  className={`inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold transition-all cursor-pointer ${theme.accentBg} ${theme.accentGlow}`}
                >
                  {isHeroPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
                  <span>{isHeroPlaying ? 'Pause Stream' : 'Stream Now'}</span>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => {
                    if (!isHeroPlaying) playTrack(heroTrack);
                    setIsVibePlayerOpen(true);
                  }}
                  className={`inline-flex items-center gap-2 rounded-2xl border ${theme.borderStrong} bg-white/10 px-4 py-2.5 text-sm font-semibold ${theme.textPrimary} hover:bg-white/15 transition-colors cursor-pointer`}
                >
                  <Sparkles className={`h-4 w-4 ${theme.accentText}`} />
                  <span>Open Vibe Stage</span>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => playTrack(heroTrack, true)}
                  className={`inline-flex items-center gap-2 rounded-2xl border ${theme.borderStrong} bg-white/10 px-4 py-2.5 text-sm font-semibold ${theme.textPrimary} hover:bg-white/15 transition-colors cursor-pointer`}
                >
                  <Mic2 className={`h-4 w-4 ${theme.accentText}`} />
                  <span>Interactive Karaoke</span>
                </motion.button>
              </div>
            </div>
          </div>

          {/* Live Reactive Visualizer Preview */}
          <div className={`flex flex-col items-start lg:items-end justify-between rounded-2xl border ${theme.border} bg-black/30 p-4 min-w-[220px]`}>
            <div className="flex w-full items-center justify-between gap-4">
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${theme.textMuted}`}>
                Visualizer: {visualizerStyle}
              </span>
              <span className={`flex items-center gap-1 text-xs font-mono-code ${theme.accentText}`}>
                <Headphones className="h-3.5 w-3.5" />
                {heroTrack.plays}
              </span>
            </div>

            <div className="my-4 flex h-14 w-full items-end justify-between gap-1.5 px-1">
              {Array.from({ length: 16 }).map((_, idx) => {
                const baseHeight = 20 + ((idx * 17) % 65);
                return (
                  <motion.span
                    key={idx}
                    animate={
                      isHeroPlaying
                        ? {
                            height: [
                              `${baseHeight}%`,
                              `${Math.min(100, baseHeight + 35)}%`,
                              `${Math.max(15, baseHeight - 25)}%`,
                              `${baseHeight}%`,
                            ],
                          }
                        : { height: `${Math.max(18, baseHeight * 0.45)}%` }
                    }
                    transition={
                      isHeroPlaying
                        ? {
                            duration: 0.7 + (idx % 5) * 0.14,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }
                        : { duration: 0.3 }
                    }
                    className={`w-1.5 rounded-full ${theme.progressFill}`}
                  />
                );
              })}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {heroTrack.moodTags.map((tag) => (
                <span
                  key={tag}
                  className={`rounded-lg border ${theme.border} bg-white/[0.04] px-2 py-0.5 text-[10px] ${theme.textSecondary}`}
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </motion.section>

      {/* 50/50 Indian & Global Showcase (Filter Bar, Featured Artists, Blockbuster Playlists, Top India / Global Split Charts) */}
      <BalancedCatalogShowcase searchQuery={searchQuery} />

      {/* Trending Vibe Tracks Section */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className={`font-display text-lg sm:text-xl font-bold ${theme.textPrimary} flex items-center gap-2`}>
              <Music2 className={`h-5 w-5 ${theme.accentText}`} />
              Trending Vibe Tracks
            </h3>
            <p className={`text-xs ${theme.textMuted}`}>
              Click any track to stream or launch multi-language timestamped karaoke
            </p>
          </div>

          {/* Genre Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {genres.map((genre) => {
              const active = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => setSelectedGenre(genre)}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? `${theme.accentBg} border-transparent font-bold`
                      : `${theme.border} ${theme.surface} ${theme.textSecondary} hover:text-white`
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        </div>

        {catalogError && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-200">
            <span>Live Audius stream feed unavailable ({catalogError}). Showing local & cached tracks.</span>
            <button
              type="button"
              onClick={() => refreshTrendingCatalog()}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-300/30 bg-black/30 px-2.5 py-1 font-semibold hover:bg-black/50 cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {isCatalogLoading && filteredTracks.length <= 6 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((skel) => (
              <div
                key={skel}
                className={`rounded-2xl border ${theme.border} ${theme.surface} p-4 animate-pulse`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="h-20 w-20 rounded-xl bg-white/10 shrink-0" />
                  <div className="flex-1 space-y-2.5 pt-1">
                    <div className="h-4 w-3/4 rounded bg-white/10" />
                    <div className="h-3 w-1/2 rounded bg-white/5" />
                    <div className="h-5 w-24 rounded-md bg-white/10" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {filteredTracks.length === 0 ? (
          <div className={`rounded-2xl border ${theme.border} ${theme.surface} p-10 text-center`}>
            <p className={`text-sm font-medium ${theme.textSecondary}`}>
              No tracks matched "{searchQuery}". Try clearing your search filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredTracks.map((track, idx) => {
              const isCurrent = currentTrack.id === track.id;
              const playingThis = isCurrent && isPlaying;
              const isLiked = likedTrackIds.includes(track.id);
              const menuOpen = playlistMenuTrackId === track.id;

              return (
                <motion.div
                  key={track.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04, type: 'spring', stiffness: 320, damping: 26 }}
                  whileHover={{ y: -3 }}
                  className={`group relative rounded-2xl border p-4 transition-all ${
                    isCurrent
                      ? `${theme.borderStrong} bg-white/[0.08] ${theme.accentGlow}`
                      : `${theme.border} ${theme.surface} ${theme.surfaceHover}`
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div className="relative shrink-0">
                      <CoverArt
                        src={track.coverUrl}
                        alt={track.title}
                        gradient={track.fallbackGradient}
                        isPlaying={playingThis}
                        showDiscOnHover
                        className="h-20 w-20 rounded-xl"
                      />
                      <motion.button
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.94 }}
                        type="button"
                        onClick={() => playTrack(track)}
                        aria-label={playingThis ? `Pause ${track.title}` : `Play ${track.title}`}
                        className={`absolute inset-0 flex items-center justify-center rounded-xl bg-black/45 transition-opacity cursor-pointer ${
                          playingThis ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        <span className={`flex h-9 w-9 items-center justify-center rounded-full ${theme.accentBg} shadow-lg`}>
                          {playingThis ? (
                            <Pause className="h-4 w-4 fill-current" />
                          ) : (
                            <Play className="h-4 w-4 fill-current ml-0.5" />
                          )}
                        </span>
                      </motion.button>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className={`font-display text-base font-bold truncate ${theme.textPrimary}`}>
                            {track.title}
                          </h4>
                          <p className={`text-xs truncate ${theme.textSecondary}`}>
                            {track.artistName}
                            {track.featuring ? ` • ft. ${track.featuring}` : ''}
                          </p>
                        </div>
                        <span className={`shrink-0 text-[11px] font-mono-code ${theme.textMuted}`}>
                          {formatTime(track.duration)}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${theme.pillBg}`}>
                          {track.genre}
                        </span>
                        {track.sourceBadge && (
                          <span className="rounded-md border border-white/[0.1] bg-[#111114] px-1.5 py-0.5 text-[10px] font-bold text-zinc-300">
                            {track.sourceBadge}
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (!playingThis) playTrack(track);
                              setIsVibePlayerOpen(true);
                            }}
                            className={`inline-flex items-center gap-1 rounded-xl border ${theme.borderStrong} bg-white/[0.08] px-2.5 py-1.5 text-[11px] font-semibold ${theme.textPrimary} hover:bg-white/[0.16] transition-colors cursor-pointer`}
                            title="Open Vibe Player & Customize"
                          >
                            <Sparkles className={`h-3 w-3 ${theme.accentText}`} />
                            <span>Vibe</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => playTrack(track, true)}
                            className={`inline-flex items-center gap-1 rounded-xl border ${theme.border} bg-white/[0.06] px-2.5 py-1.5 text-[11px] font-semibold ${theme.textPrimary} hover:bg-white/[0.14] transition-colors cursor-pointer`}
                          >
                            <Mic2 className={`h-3 w-3 ${theme.accentText}`} />
                            <span>Sing</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleLikeTrack(track.id)}
                            aria-label="Like track"
                            className={`rounded-xl p-1.5 transition-colors cursor-pointer ${
                              isLiked ? 'text-rose-400 bg-rose-500/15' : `${theme.textMuted} hover:text-white hover:bg-white/10`
                            }`}
                          >
                            <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                          </button>

                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setPlaylistMenuTrackId(menuOpen ? null : track.id)}
                              aria-label="Add to playlist"
                              className={`rounded-xl p-1.5 transition-colors cursor-pointer ${theme.textMuted} hover:text-white hover:bg-white/10`}
                            >
                              <Plus className="h-4 w-4" />
                            </button>

                            {menuOpen && (
                              <div
                                className={`absolute right-0 bottom-9 z-30 w-52 rounded-2xl border ${theme.borderStrong} ${theme.surfaceElevated} p-2 shadow-2xl`}
                              >
                                <p className={`px-2 py-1 text-[10px] font-semibold uppercase tracking-wider ${theme.textMuted}`}>
                                  Add to Playlist
                                </p>
                                <div className="mt-1 space-y-1 max-h-40 overflow-y-auto">
                                  {playlists.map((pl) => {
                                    const alreadyIn = pl.trackIds.includes(track.id);
                                    const justAdded = addedFeedback === `${pl.id}:${track.id}`;
                                    return (
                                      <button
                                        key={pl.id}
                                        type="button"
                                        onClick={() => handleAddToPlaylist(pl.id, track.id)}
                                        className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${theme.textSecondary} hover:bg-white/10 hover:text-white`}
                                      >
                                        <span className="truncate">{pl.title}</span>
                                        {(alreadyIn || justAdded) && (
                                          <Check className={`h-3.5 w-3.5 shrink-0 ${theme.accentText}`} />
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* Community Skins Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className={`font-display text-lg sm:text-xl font-bold ${theme.textPrimary} flex items-center gap-2`}>
              <Paintbrush className={`h-5 w-5 ${theme.accentText}`} />
              Community Skins & Visualizers
            </h3>
            <p className={`text-xs ${theme.textMuted}`}>
              Creator-built HUD themes that transform SWAR’s atmosphere and visualizer style
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {COMMUNITY_SKINS.map((skin) => {
            const isApplied =
              themeId === skin.themeTarget && visualizerStyle === skin.visualizerStyle;
            return (
              <motion.div
                key={skin.id}
                whileHover={{ y: -3 }}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                  isApplied
                    ? `${theme.borderStrong} bg-white/[0.08] ${theme.accentGlow}`
                    : `${theme.border} ${theme.surface} ${theme.surfaceHover}`
                }`}
              >
                <div>
                  <div
                    className={`h-20 w-full rounded-xl bg-gradient-to-br ${skin.previewGradient} p-3 flex items-end justify-between shadow-inner`}
                  >
                    <span className="rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-mono-code text-white backdrop-blur-md">
                      {skin.visualizerStyle.toUpperCase()}
                    </span>
                    <span className="rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-md">
                      {skin.downloads} installs
                    </span>
                  </div>
                  <h4 className={`mt-3 font-display text-sm font-bold ${theme.textPrimary}`}>
                    {skin.name}
                  </h4>
                  <p className={`text-[11px] ${theme.accentText}`}>{skin.creator}</p>
                  <p className={`mt-1.5 text-xs leading-relaxed ${theme.textMuted}`}>
                    {skin.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setThemeId(skin.themeTarget);
                    setVisualizerStyle(skin.visualizerStyle);
                  }}
                  className={`mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all cursor-pointer ${
                    isApplied
                      ? 'border border-emerald-400/50 bg-emerald-400/15 text-emerald-300'
                      : `${theme.accentBg} ${theme.accentBgHover}`
                  }`}
                >
                  {isApplied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Active Skin</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Apply Skin</span>
                    </>
                  )}
                </button>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
