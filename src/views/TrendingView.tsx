import React from 'react';
import { motion } from 'framer-motion';
import { Flame, Play, Pause, Sparkles, Mic2, Heart, Activity } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { CoverArt } from '../components/CoverArt';
import { formatTime } from '../utils/format';

interface TrendingViewProps {
  searchQuery: string;
}

export const TrendingView: React.FC<TrendingViewProps> = ({ searchQuery }) => {
  const { theme } = useTheme();
  const {
    tracks,
    currentTrack,
    isPlaying,
    playTrack,
    likedTrackIds,
    toggleLikeTrack,
    songVibePresets,
    setIsVibePlayerOpen,
  } = useAudio();

  const q = searchQuery.trim().toLowerCase();
  const rankedTracks = tracks.filter(
    (t) =>
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.artistName.toLowerCase().includes(q) ||
      t.genre.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6 pb-8">
      <div className={`rounded-2xl border ${theme.border} ${theme.surface} p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4`}>
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3B82F6]">
            <Flame className="h-3.5 w-3.5" />
            REAL-TIME CHARTS
          </span>
          <h2 className="font-display text-2xl font-extrabold text-white mt-1">
            Trending Vibes Global 50
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Ranked by active streams, karaoke duet sessions, and community Vibe Skin upvotes
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (rankedTracks[0]) {
              playTrack(rankedTracks[0]);
              setIsVibePlayerOpen(true);
            }
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>Play #1 Trending</span>
        </button>
      </div>

      <div className={`overflow-hidden rounded-2xl border ${theme.border} ${theme.surface}`}>
        <div className="hidden md:grid grid-cols-12 gap-4 border-b border-white/[0.07] bg-[#111114] px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
          <div className="col-span-1">#</div>
          <div className="col-span-5">Track</div>
          <div className="col-span-2">Genre / Key</div>
          <div className="col-span-2">Plays & Skins</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {rankedTracks.map((track, idx) => {
            const playingThis = currentTrack.id === track.id && isPlaying;
            const isLiked = likedTrackIds.includes(track.id);
            const skinCount = songVibePresets.filter((p) => p.trackId === track.id).length;

            return (
              <motion.div
                key={track.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                className={`grid grid-cols-1 md:grid-cols-12 items-center gap-3 px-4 py-3.5 sm:px-5 transition-colors ${
                  playingThis ? 'bg-[#1F1F26]' : 'hover:bg-[#1F1F26]/70'
                }`}
              >
                <div className="hidden md:flex col-span-1 items-center gap-1.5 font-mono-code text-sm font-bold">
                  <span className={idx < 3 ? 'text-[#3B82F6]' : 'text-zinc-500'}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>

                <div className="col-span-5 flex items-center gap-3 min-w-0">
                  <CoverArt
                    src={track.coverUrl}
                    alt={track.title}
                    gradient={track.fallbackGradient}
                    isPlaying={playingThis}
                    className="h-12 w-12 shrink-0 rounded-xl"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="md:hidden text-xs font-mono-code text-[#3B82F6] font-bold">
                        #{idx + 1}
                      </span>
                      <h4 className="font-display text-sm font-bold text-white truncate">
                        {track.title}
                      </h4>
                    </div>
                    <p className="text-xs text-zinc-400 truncate">
                      {track.artistName} • {track.languageLabel}
                    </p>
                  </div>
                </div>

                <div className="col-span-2 hidden md:block">
                  <div className="text-xs font-medium text-zinc-200">{track.genre}</div>
                  <div className="text-[11px] font-mono-code text-zinc-500">
                    {track.bpm} BPM • {track.musicalKey}
                  </div>
                </div>

                <div className="col-span-2 hidden md:block">
                  <div className="flex items-center gap-1 text-xs font-semibold text-white">
                    <Activity className="h-3.5 w-3.5 text-[#3B82F6]" />
                    <span>{track.plays}</span>
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    {skinCount} Vibe {skinCount === 1 ? 'Skin' : 'Skins'} • {formatTime(track.duration)}
                  </div>
                </div>

                <div className="col-span-2 flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleLikeTrack(track.id)}
                    className={`rounded-lg p-2 cursor-pointer ${
                      isLiked ? 'text-[#3B82F6]' : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!playingThis) playTrack(track);
                      setIsVibePlayerOpen(true);
                    }}
                    className="rounded-lg border border-white/[0.08] bg-[#111114] p-2 text-zinc-300 hover:text-white cursor-pointer"
                    title="Open Vibe Stage"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#3B82F6]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => playTrack(track, true)}
                    className="rounded-lg border border-white/[0.08] bg-[#111114] p-2 text-zinc-300 hover:text-white cursor-pointer"
                    title="Karaoke"
                  >
                    <Mic2 className="h-3.5 w-3.5" />
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.92 }}
                    type="button"
                    onClick={() => playTrack(track)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#3B82F6] text-white hover:bg-[#2563EB] cursor-pointer shadow-lg"
                  >
                    {playingThis ? (
                      <Pause className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="h-4 w-4 fill-current ml-0.5" />
                    )}
                  </motion.button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
