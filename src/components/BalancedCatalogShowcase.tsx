import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BadgeCheck,
  Play,
  Pause,
  Sparkles,
  Mic2,
  ListMusic,
  TrendingUp,
  Globe,
  Disc3,
} from 'lucide-react';
import {
  getAllTimeBlockbusterPlaylists,
  getAlternatingFeaturedArtists,
  getCuratedTopGlobalTracks,
  getCuratedTopIndiaTracks,
} from '../data/curatedCatalog';
import { enrichTrackWithItunesMetadata } from '../services/musicCatalogService';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { CoverArt } from './CoverArt';
import { formatTime } from '../utils/format';
import { Track } from '../types/music';

type RegionVibeTab =
  | 'All Mix'
  | 'Indian Hits'
  | 'Global Charts'
  | 'Bollywood Soul'
  | 'International Pop';

const REGION_VIBE_TABS: RegionVibeTab[] = [
  'All Mix',
  'Indian Hits',
  'Global Charts',
  'Bollywood Soul',
  'International Pop',
];

interface BalancedCatalogShowcaseProps {
  searchQuery?: string;
}

export const BalancedCatalogShowcase: React.FC<BalancedCatalogShowcaseProps> = ({
  searchQuery = '',
}) => {
  const { theme } = useTheme();
  const {
    tracks,
    currentTrack,
    isPlaying,
    playTrack,
    playPlaylistQueue,
    openDetailPlaylist,
  } = useAudio();

  const [activeFilter, setActiveFilter] = useState<RegionVibeTab>('All Mix');
  const [liveArtMap, setLiveArtMap] = useState<Record<string, string>>({});

  const featuredArtists = useMemo(() => getAlternatingFeaturedArtists(), []);
  const blockbusterPlaylists = useMemo(() => getAllTimeBlockbusterPlaylists(), []);
  const curatedIndia = useMemo(() => getCuratedTopIndiaTracks(), []);
  const curatedGlobal = useMemo(() => getCuratedTopGlobalTracks(), []);

  // Region-aware live 600x600 iTunes cover art enrichment for flagship cards
  useEffect(() => {
    let active = true;
    const enrichLeads = async () => {
      const requests = featuredArtists.slice(0, 8).map(async (artist) => {
        const leadSong = artist.tracks[0];
        if (!leadSong) return null;
        const meta = await enrichTrackWithItunesMetadata(
          leadSong.title,
          artist.name,
          artist.region
        );
        return meta?.coverUrl ? { artistId: artist.id, coverUrl: meta.coverUrl } : null;
      });
      const results = await Promise.all(requests);
      if (!active) return;
      const nextMap: Record<string, string> = {};
      for (const item of results) {
        if (item) nextMap[item.artistId] = item.coverUrl;
      }
      if (Object.keys(nextMap).length > 0) {
        setLiveArtMap(nextMap);
      }
    };
    enrichLeads();
    return () => {
      active = false;
    };
  }, [featuredArtists]);

  const matchesFilter = (region: 'IN' | 'GLOBAL', vibeCategory: string) => {
    if (activeFilter === 'All Mix') return true;
    if (activeFilter === 'Indian Hits') return region === 'IN';
    if (activeFilter === 'Global Charts') return region === 'GLOBAL';
    if (activeFilter === 'Bollywood Soul') return vibeCategory === 'Bollywood Soul';
    if (activeFilter === 'International Pop') return vibeCategory === 'International Pop';
    return true;
  };

  const q = searchQuery.trim().toLowerCase();

  const visibleArtists = featuredArtists.filter(
    (a) =>
      matchesFilter(a.region, a.vibeCategory) &&
      (!q ||
        a.name.toLowerCase().includes(q) ||
        a.genre.toLowerCase().includes(q) ||
        a.tracks.some((t) => t.title.toLowerCase().includes(q)))
  );

  const visiblePlaylists = blockbusterPlaylists.filter(
    (pl) =>
      matchesFilter(pl.region, pl.vibeCategory) &&
      (!q ||
        pl.title.toLowerCase().includes(q) ||
        pl.artistName.toLowerCase().includes(q) ||
        pl.tracks.some((t) => t.title.toLowerCase().includes(q)))
  );

  // Merge live Audius global tracks into Top Global right column cleanly
  const topIndiaChart: Track[] = useMemo(() => {
    const filtered = curatedIndia.filter(
      (t) =>
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.artistName.toLowerCase().includes(q)
    );
    return filtered.slice(0, 8);
  }, [curatedIndia, q]);

  const topGlobalChart: Track[] = useMemo(() => {
    const liveAudius = tracks.filter((t) => t.externalSource === 'audius').slice(0, 3);
    const merged = [...curatedGlobal.slice(0, 6), ...liveAudius];
    return merged
      .filter(
        (t) =>
          !q ||
          t.title.toLowerCase().includes(q) ||
          t.artistName.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [curatedGlobal, tracks, q]);

  const showIndiaColumn =
    activeFilter === 'All Mix' ||
    activeFilter === 'Indian Hits' ||
    activeFilter === 'Bollywood Soul';

  const showGlobalColumn =
    activeFilter === 'All Mix' ||
    activeFilter === 'Global Charts' ||
    activeFilter === 'International Pop';

  return (
    <div className="space-y-8">
      {/* Top Region & Vibe Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Region and Vibe Filter"
          className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/[0.07] bg-[#111114] p-1.5"
        >
          {REGION_VIBE_TABS.map((tab) => {
            const active = activeFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveFilter(tab)}
                className={`relative rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="region-vibe-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[#3B82F6] shadow-[0_0_20px_rgba(59,130,246,0.3)]"
                  />
                )}
                <span className="relative z-10">{tab}</span>
              </button>
            );
          })}
        </div>

        <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono-code text-zinc-400">
          <span className="inline-block h-2 w-2 rounded-full bg-[#3B82F6]" />
          <span>50/50 DESI & GLOBAL CATALOG • IN / US METADATA</span>
        </div>
      </div>

      {/* Section 1: Featured Artists (Indian & Global Alternating Equally) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              Featured Artists (Indian & Global)
            </h2>
            <p className="text-xs text-zinc-400">
              Iconic voices across Mumbai, Chandigarh, Toronto, London & Los Angeles
            </p>
          </div>
          <span className="rounded-full border border-white/[0.08] bg-[#17171C] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-300">
            {visibleArtists.length} Icons
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {visibleArtists.map((artist, idx) => {
            const artistPlaylist = blockbusterPlaylists.find((p) => p.artistId === artist.id);
            const coverSrc = liveArtMap[artist.id] || artist.avatarUrl;
            const isArtistPlaying =
              Boolean(artistPlaylist?.tracks.some((t) => t.id === currentTrack.id)) &&
              isPlaying;

            return (
              <motion.div
                key={artist.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                whileHover={{ y: -3 }}
                onClick={() => {
                  if (artistPlaylist) {
                    openDetailPlaylist({
                      ...artistPlaylist,
                      coverUrl: coverSrc,
                    });
                  }
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && artistPlaylist) {
                    e.preventDefault();
                    openDetailPlaylist({ ...artistPlaylist, coverUrl: coverSrc });
                  }
                }}
                className={`group rounded-2xl border ${theme.border} ${theme.surface} ${theme.surfaceHover} p-3.5 text-center transition-colors cursor-pointer`}
              >
                <div className="relative mx-auto mb-3 h-24 w-24 sm:h-28 sm:w-28">
                  <CoverArt
                    src={coverSrc}
                    alt={artist.name}
                    gradient={artist.fallbackGradient}
                    isPlaying={isArtistPlaying}
                    className="h-full w-full rounded-full ring-2 ring-white/[0.08]"
                  />

                  <motion.button
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.92 }}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (artistPlaylist) {
                        playPlaylistQueue(artistPlaylist.tracks, 0, false);
                      }
                    }}
                    aria-label={`Play ${artist.name}`}
                    className={`absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-[#3B82F6] text-white shadow-xl transition-all cursor-pointer ${
                      isArtistPlaying
                        ? 'opacity-100 scale-100'
                        : 'opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100'
                    }`}
                  >
                    {isArtistPlaying ? (
                      <Pause className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="h-4 w-4 fill-current ml-0.5" />
                    )}
                  </motion.button>
                </div>

                <div className="flex items-center justify-center gap-1">
                  <span className="font-display text-sm font-bold text-white truncate">
                    {artist.name}
                  </span>
                  {artist.verified && (
                    <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
                  )}
                </div>

                <div className="mt-1 flex items-center justify-center gap-1.5">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                      artist.region === 'IN'
                        ? 'bg-[#3B82F6]/15 text-[#60A5FA]'
                        : 'bg-white/[0.08] text-zinc-300'
                    }`}
                  >
                    {artist.region === 'IN' ? 'INDIA' : 'GLOBAL'}
                  </span>
                  <span className="text-[10px] text-zinc-500">
                    {artist.monthlyListeners}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Section 2: All-Time Blockbuster Playlists */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <ListMusic className="h-5 w-5 text-[#3B82F6]" />
              All-Time Blockbuster Playlists
            </h2>
            <p className="text-xs text-zinc-400">
              Editorial artist essentials — click Play to queue the full blockbuster set
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visiblePlaylists.map((pl, idx) => {
            const coverSrc = liveArtMap[pl.artistId] || pl.coverUrl;
            const isPlPlaying =
              pl.tracks.some((t) => t.id === currentTrack.id) && isPlaying;

            return (
              <motion.div
                key={pl.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                whileHover={{ y: -3 }}
                onClick={() => openDetailPlaylist({ ...pl, coverUrl: coverSrc })}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openDetailPlaylist({ ...pl, coverUrl: coverSrc });
                  }
                }}
                className={`group rounded-2xl border p-4 transition-colors cursor-pointer ${theme.border} ${theme.surface} ${theme.surfaceHover}`}
              >
                <div className="relative mb-3 aspect-square w-full overflow-hidden rounded-xl">
                  <CoverArt
                    src={coverSrc}
                    alt={pl.title}
                    gradient={pl.fallbackGradient}
                    isPlaying={isPlPlaying}
                    className="h-full w-full"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md ${
                        pl.region === 'IN'
                          ? 'bg-[#3B82F6] text-white'
                          : 'bg-black/65 text-zinc-100 border border-white/15'
                      }`}
                    >
                      {pl.region === 'IN' ? 'DESI' : 'GLOBAL'}
                    </span>
                    <span className="rounded-md bg-black/65 px-2 py-0.5 text-[10px] font-mono-code text-zinc-200 backdrop-blur-md">
                      {pl.tracks.length} tracks
                    </span>
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.92 }}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playPlaylistQueue(pl.tracks, 0, false);
                    }}
                    aria-label={`Play ${pl.title}`}
                    className={`absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#3B82F6] text-white shadow-2xl transition-all cursor-pointer ${
                      isPlPlaying
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'
                    }`}
                  >
                    {isPlPlaying ? (
                      <Pause className="h-5 w-5 fill-current" />
                    ) : (
                      <Play className="h-5 w-5 fill-current ml-0.5" />
                    )}
                  </motion.button>
                </div>

                <div>
                  <h3 className="font-display text-sm font-bold text-white truncate">
                    {pl.title}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400 line-clamp-2">
                    {pl.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Section 3: Trending Right Now (Desi & Global Split Chart) */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#3B82F6]" />
            Trending Right Now (Desi & Global)
          </h2>
          <p className="text-xs text-zinc-400">
            Side-by-side live charts — full playback via YouTube IFrame Audio Bridge & LRCLIB synced lyrics
          </p>
        </div>

        <div
          className={`grid grid-cols-1 gap-6 ${
            showIndiaColumn && showGlobalColumn ? 'lg:grid-cols-2' : 'lg:grid-cols-1'
          }`}
        >
          {/* Left Column: Top India */}
          {showIndiaColumn && (
            <div className={`rounded-2xl border ${theme.border} ${theme.surface} p-5 space-y-3`}>
              <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#3B82F6]/20 text-[#60A5FA]">
                    <Disc3 className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      Top India
                    </h3>
                    <p className="text-[11px] text-zinc-500">
                      Bollywood, Sufi & Punjabi Anthems (`country=IN`)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => playPlaylistQueue(topIndiaChart, 0, false)}
                  className="rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 px-2.5 py-1 text-[11px] font-bold text-[#60A5FA] hover:bg-[#3B82F6] hover:text-white transition-colors cursor-pointer"
                >
                  Play Chart
                </button>
              </div>

              <div className="divide-y divide-white/[0.05]">
                {topIndiaChart.map((track, idx) => {
                  const playingThis = currentTrack.id === track.id && isPlaying;
                  const coverSrc = liveArtMap[track.artistId] || track.coverUrl;
                  return (
                    <div
                      key={track.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-1"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-6 text-xs font-mono-code font-bold ${
                            idx < 3 ? 'text-[#3B82F6]' : 'text-zinc-500'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <CoverArt
                          src={coverSrc}
                          alt={track.title}
                          gradient={track.fallbackGradient}
                          className="h-10 w-10 shrink-0 rounded-lg"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">
                            {track.title}
                          </div>
                          <div className="text-xs text-zinc-400 truncate">
                            {track.artistName}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="hidden sm:inline text-xs font-mono-code text-zinc-500 mr-1">
                          {formatTime(track.duration)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playPlaylistQueue(topIndiaChart, idx, true);
                          }}
                          className="rounded-lg p-1.5 text-zinc-400 hover:text-[#3B82F6] cursor-pointer"
                          title="Open Vibe Stage"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!playingThis) playPlaylistQueue(topIndiaChart, idx, false);
                            else playTrack(track, true);
                          }}
                          className="rounded-lg p-1.5 text-zinc-400 hover:text-white cursor-pointer"
                          title="Karaoke"
                        >
                          <Mic2 className="h-3.5 w-3.5" />
                        </button>
                        <motion.button
                          whileHover={{ scale: 1.08 }}
                          whileTap={{ scale: 0.92 }}
                          type="button"
                          onClick={() =>
                            playingThis
                              ? playTrack(track)
                              : playPlaylistQueue(topIndiaChart, idx, false)
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1F1F26] text-white hover:bg-[#3B82F6] transition-colors cursor-pointer"
                        >
                          {playingThis ? (
                            <Pause className="h-3.5 w-3.5 fill-current" />
                          ) : (
                            <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                          )}
                        </motion.button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Right Column: Top Global */}
          {showGlobalColumn && (
            <div className={`rounded-2xl border ${theme.border} ${theme.surface} p-5 space-y-3`}>
              <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.08] text-white">
                    <Globe className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      Top Global
                    </h3>
                    <p className="text-[11px] text-zinc-500">
                      International Pop, Stadium Rock & Audius (`country=US`)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => playPlaylistQueue(topGlobalChart, 0, false)}
                  className="rounded-lg bg-white/[0.08] border border-white/[0.12] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#3B82F6] hover:border-transparent transition-colors cursor-pointer"
                >
                  Play Chart
                </button>
              </div>

              <div className="divide-y divide-white/[0.05]">
                {topGlobalChart.map((track, idx) => {
                  const playingThis = currentTrack.id === track.id && isPlaying;
                  const coverSrc = liveArtMap[track.artistId] || track.coverUrl;
                  return (
                    <div
                      key={track.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-1"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-6 text-xs font-mono-code font-bold ${
                            idx < 3 ? 'text-[#3B82F6]' : 'text-zinc-500'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <CoverArt
                          src={coverSrc}
                          alt={track.title}
                          gradient={track.fallbackGradient}
                          className="h-10 w-10 shrink-0 rounded-lg"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">
                            {track.title}
                          </div>
                          <div className="text-xs text-zinc-400 truncate">
                            {track.artistName}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="hidden sm:inline text-xs font-mono-code text-zinc-500 mr-1">
                          {formatTime(track.duration)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playPlaylistQueue(topGlobalChart, idx, true);
                          }}
                          className="rounded-lg p-1.5 text-zinc-400 hover:text-[#3B82F6] cursor-pointer"
                          title="Open Vibe Stage"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!playingThis) playPlaylistQueue(topGlobalChart, idx, false);
                            else playTrack(track, true);
                          }}
                          className="rounded-lg p-1.5 text-zinc-400 hover:text-white cursor-pointer"
                          title="Karaoke"
                        >
                          <Mic2 className="h-3.5 w-3.5" />
                        </button>
                        <motion.button
                          whileHover={{ scale: 1.08 }}
                          whileTap={{ scale: 0.92 }}
                          type="button"
                          onClick={() =>
                            playingThis
                              ? playTrack(track)
                              : playPlaylistQueue(topGlobalChart, idx, false)
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1F1F26] text-white hover:bg-[#3B82F6] transition-colors cursor-pointer"
                        >
                          {playingThis ? (
                            <Pause className="h-3.5 w-3.5 fill-current" />
                          ) : (
                            <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                          )}
                        </motion.button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
