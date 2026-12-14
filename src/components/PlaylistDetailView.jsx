import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BadgeCheck,
  Clock,
  Heart,
  Mic2,
  Pause,
  Play,
  Scissors,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { CoverArt } from './CoverArt';
import { formatTime } from '../utils/format';
import { extractDominantColors } from '../utils/colorExtract';
import { enrichTrackWithItunesMetadata } from '../services/musicCatalogService';

export const PlaylistDetailView = ({ playlist, onBack }) => {
  const { theme } = useTheme();
  const {
    currentTrack,
    isPlaying,
    likedTrackIds,
    playTrack,
    playPlaylistQueue,
    toggleLikeTrack,
    setIsRingtoneClipperOpen,
    setKaraokeVocalReduction,
  } = useAudio();

  const [enrichedTracks, setEnrichedTracks] = useState(playlist?.tracks || []);
  const [heroColors, setHeroColors] = useState([
    playlist?.fallbackGradient?.[0] || '#3B82F6',
    playlist?.fallbackGradient?.[1] || '#1D4ED8',
  ]);

  useEffect(() => {
    if (!playlist) return;
    setEnrichedTracks(playlist.tracks || []);

    let active = true;

    extractDominantColors(playlist.coverUrl, playlist.fallbackGradient).then((cols) => {
      if (active) setHeroColors(cols);
    });

    // Region-aware live 600x600 artwork & album enrichment for every row
    const enrichAll = async () => {
      const updated = await Promise.all(
        (playlist.tracks || []).map(async (tr) => {
          const meta = await enrichTrackWithItunesMetadata(
            tr.title,
            tr.artistName,
            playlist.region
          );
          if (!meta) return tr;
          return {
            ...tr,
            coverUrl: meta.coverUrl || tr.coverUrl,
            collectionName: meta.collectionName || tr.collectionName,
            audioUrl: tr.audioUrl || meta.previewUrl || '',
          };
        })
      );
      if (active) {
        setEnrichedTracks(updated);
        const leadCover = updated[0]?.coverUrl;
        if (leadCover) {
          const cols = await extractDominantColors(leadCover, playlist.fallbackGradient);
          if (active) setHeroColors(cols);
        }
      }
    };

    enrichAll();

    return () => {
      active = false;
    };
  }, [playlist]);

  const totalDurationSec = useMemo(
    () => enrichedTracks.reduce((sum, t) => sum + (Number(t.duration) || 0), 0),
    [enrichedTracks]
  );

  if (!playlist) return null;

  const heroCoverUrl = enrichedTracks[0]?.coverUrl || playlist.coverUrl;
  const isPlaylistActive = enrichedTracks.some((t) => t.id === currentTrack.id);
  const isPlaylistPlaying = isPlaylistActive && isPlaying;

  const handlePlayAll = () => {
    if (isPlaylistActive) {
      playTrack(currentTrack);
    } else {
      playPlaylistQueue(enrichedTracks, 0, false);
    }
  };

  const handleShufflePlay = () => {
    if (!enrichedTracks.length) return;
    const shuffled = [...enrichedTracks];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    playPlaylistQueue(shuffled, 0, false);
  };

  const formatTotalDuration = (secs) => {
    const mins = Math.floor(secs / 60);
    if (mins >= 60) {
      const hrs = Math.floor(mins / 60);
      const remMins = mins % 60;
      return `${hrs} hr ${remMins} min`;
    }
    return `${mins} min`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.22 }}
      className="space-y-6 pb-10"
    >
      {/* Top Back Breadcrumb */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className={`inline-flex items-center gap-2 rounded-xl border ${theme.border} ${theme.surface} ${theme.surfaceHover} px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer`}
        >
          <ArrowLeft className="h-4 w-4 text-[#3B82F6]" />
          <span>Back to Browse</span>
        </button>

        <span className="rounded-full border border-white/[0.08] bg-[#111114] px-3 py-1 text-[10px] font-mono-code text-zinc-400">
          {playlist.region === 'IN' ? 'INDIA EDITION' : 'GLOBAL EDITION'}
        </span>
      </div>

      {/* 1. Spotify-Inspired Hero Header Banner with Dynamic Cover-Art Ambient Backdrop */}
      <section className={`relative overflow-hidden rounded-3xl border ${theme.border} bg-[#111114] p-6 sm:p-8`}>
        {/* Dynamic Ambient Glow extracted from artist/playlist cover art */}
        <div
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full blur-[110px] opacity-40 animate-ambient-a"
          style={{ background: `radial-gradient(circle, ${heroColors[0]}, transparent 70%)` }}
        />
        <div
          className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full blur-[120px] opacity-30 animate-ambient-b"
          style={{ background: `radial-gradient(circle, ${heroColors[1]}, transparent 70%)` }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-[#0B0B0D]/40 to-[#0B0B0D]/90" />

        <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-end">
          <CoverArt
            src={heroCoverUrl}
            alt={playlist.title}
            gradient={playlist.fallbackGradient}
            isPlaying={isPlaylistPlaying}
            className="h-44 w-44 sm:h-52 sm:w-52 shrink-0 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.7)] ring-1 ring-white/15"
          />

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#3B82F6]/15 border border-[#3B82F6]/35 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#60A5FA]">
                <Sparkles className="h-3 w-3" />
                Curated Essentials
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.12] bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                <BadgeCheck className="h-3.5 w-3.5 text-[#3B82F6]" />
                Verified Artist
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
              {playlist.title}
            </h1>

            <p className="max-w-2xl text-xs sm:text-sm text-zinc-300">
              {playlist.description}
            </p>

            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 font-medium">
              <span className="font-bold text-white">{playlist.artistName}</span>
              <span>•</span>
              <span>{enrichedTracks.length} songs</span>
              <span>•</span>
              <span>{formatTotalDuration(totalDurationSec)}</span>
            </div>

            {/* Prominent Electric Blue "Play All" + "Shuffle" */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={handlePlayAll}
                className="inline-flex items-center gap-2 rounded-full bg-[#3B82F6] hover:bg-[#2563EB] px-6 py-3 text-sm font-bold text-white shadow-[0_0_28px_rgba(59,130,246,0.35)] transition-colors cursor-pointer"
              >
                {isPlaylistPlaying ? (
                  <>
                    <Pause className="h-4 w-4 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current ml-0.5" />
                    <span>Play All</span>
                  </>
                )}
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={handleShufflePlay}
                className="inline-flex items-center gap-2 rounded-full border border-white/[0.14] bg-[#17171C] hover:bg-[#1F1F26] px-5 py-3 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                <Shuffle className="h-4 w-4 text-[#3B82F6]" />
                <span>Shuffle</span>
              </motion.button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Tracklist Table */}
      <section className={`overflow-hidden rounded-2xl border ${theme.border} ${theme.surface}`}>
        {/* Table Header */}
        <div className="hidden md:grid grid-cols-12 items-center gap-4 border-b border-white/[0.07] bg-[#111114] px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
          <div className="col-span-1 text-center">#</div>
          <div className="col-span-5">Title</div>
          <div className="col-span-3">Album</div>
          <div className="col-span-2 text-right">Quick Actions</div>
          <div className="col-span-1 flex justify-end">
            <Clock className="h-3.5 w-3.5" />
          </div>
        </div>

        {/* Song Rows */}
        <div className="divide-y divide-white/[0.05]">
          {enrichedTracks.map((track, idx) => {
            const isCurrent = currentTrack.id === track.id;
            const playingThis = isCurrent && isPlaying;
            const isLiked = likedTrackIds.includes(track.id);

            return (
              <motion.div
                key={track.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.025 }}
                onClick={() => playPlaylistQueue(enrichedTracks, idx, false)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    playPlaylistQueue(enrichedTracks, idx, false);
                  }
                }}
                className={`group grid grid-cols-12 items-center gap-3 px-4 py-3 sm:px-5 transition-colors cursor-pointer ${
                  isCurrent ? 'bg-[#1F1F26]' : 'hover:bg-[#1F1F26]/75'
                }`}
              >
                {/* Col 1: Track Number or Animated Electric-Blue Equalizer Icon */}
                <div className="col-span-2 sm:col-span-1 flex items-center justify-center">
                  {playingThis ? (
                    <div
                      className="flex h-4 items-end gap-[2px]"
                      aria-label="Currently playing"
                    >
                      <span className="h-2.5 w-[3px] animate-pulse rounded-full bg-[#3B82F6]" />
                      <span
                        className="h-4 w-[3px] animate-pulse rounded-full bg-[#3B82F6]"
                        style={{ animationDelay: '150ms' }}
                      />
                      <span
                        className="h-2 w-[3px] animate-pulse rounded-full bg-[#3B82F6]"
                        style={{ animationDelay: '300ms' }}
                      />
                    </div>
                  ) : (
                    <>
                      <span
                        className={`text-xs font-mono-code font-semibold group-hover:hidden ${
                          isCurrent ? 'text-[#3B82F6]' : 'text-zinc-500'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <Play className="hidden h-4 w-4 fill-current text-[#3B82F6] group-hover:block" />
                    </>
                  )}
                </div>

                {/* Col 2: 48x48 Cover Thumbnail + Song Title */}
                <div className="col-span-7 md:col-span-5 flex items-center gap-3 min-w-0">
                  <CoverArt
                    src={track.coverUrl}
                    alt={track.title}
                    gradient={track.fallbackGradient}
                    isPlaying={playingThis}
                    className="h-12 w-12 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-bold truncate ${
                        isCurrent ? 'text-[#3B82F6]' : 'text-white'
                      }`}
                    >
                      {track.title}
                    </div>
                    <div className="text-xs text-zinc-400 truncate">
                      {track.artistName}
                    </div>
                  </div>
                </div>

                {/* Col 3: Album Name */}
                <div className="hidden md:block md:col-span-3 text-xs text-zinc-400 truncate">
                  {track.collectionName || playlist.title}
                </div>

                {/* Col 4: Quick-Action Hover Buttons (Sing/Karaoke, Ringtone, Like/Save) */}
                <div
                  className="col-span-3 md:col-span-2 flex items-center justify-end gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setKaraokeVocalReduction(true);
                      playPlaylistQueue(enrichedTracks, idx, true);
                    }}
                    title="Sing / Karaoke in Vibe Player"
                    aria-label={`Sing ${track.title} in Karaoke`}
                    className="rounded-lg p-1.5 text-zinc-400 opacity-90 md:opacity-0 group-hover:opacity-100 hover:bg-[#3B82F6]/20 hover:text-[#60A5FA] transition-all cursor-pointer"
                  >
                    <Mic2 className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playPlaylistQueue(enrichedTracks, idx, false);
                      setIsRingtoneClipperOpen(true);
                    }}
                    title="Clip 30s Ringtone"
                    aria-label={`Clip ringtone for ${track.title}`}
                    className="rounded-lg p-1.5 text-zinc-400 opacity-90 md:opacity-0 group-hover:opacity-100 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                  >
                    <Scissors className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleLikeTrack(track.id)}
                    title={isLiked ? 'Remove from Liked Songs' : 'Like / Save Song'}
                    aria-label={`Like ${track.title}`}
                    className={`rounded-lg p-1.5 transition-all cursor-pointer ${
                      isLiked
                        ? 'text-[#3B82F6] opacity-100'
                        : 'text-zinc-400 opacity-90 md:opacity-0 group-hover:opacity-100 hover:text-white'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                  </button>
                </div>

                {/* Col 5: Duration */}
                <div className="hidden md:block md:col-span-1 text-right text-xs font-mono-code text-zinc-400">
                  {formatTime(track.duration)}
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
};
