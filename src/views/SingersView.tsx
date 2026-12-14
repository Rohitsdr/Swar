import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BadgeCheck,
  MapPin,
  Play,
  Pause,
  Mic2,
  UserPlus,
  UserCheck,
  Headphones,
  Sparkles,
  Users,
} from 'lucide-react';
import { INITIAL_SINGERS } from '../data/mockData';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { CoverArt } from '../components/CoverArt';
import { formatFollowers, formatTime } from '../utils/format';
import { fetchDynamicArtistsAndBands } from '../services/musicCatalogService';
import { Singer, Track } from '../types/music';

interface SingersViewProps {
  searchQuery: string;
}

export const SingersView: React.FC<SingersViewProps> = ({ searchQuery }) => {
  const { theme } = useTheme();
  const {
    tracks,
    currentTrack,
    isPlaying,
    playTrack,
    playExternalTrack,
    followedSingerIds,
    toggleFollowSinger,
    setIsVibePlayerOpen,
  } = useAudio();

  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [dynamicSingers, setDynamicSingers] = useState<Singer[]>([]);
  const [dynamicTracksById, setDynamicTracksById] = useState<Record<string, Track>>({});
  const [loadingSingers, setLoadingSingers] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    fetchDynamicArtistsAndBands()
      .then(({ audiusTracks, bollywoodTracks }) => {
        if (!active) return;
        const combined = [...bollywoodTracks, ...audiusTracks];
        const mapByArtist = new Map<string, Track[]>();
        const trackIndex: Record<string, Track> = {};

        for (const tr of combined) {
          trackIndex[tr.id] = tr;
          const key = tr.artistName.trim().toLowerCase();
          if (!mapByArtist.has(key)) mapByArtist.set(key, []);
          mapByArtist.get(key)!.push(tr);
        }

        const existingNames = new Set(INITIAL_SINGERS.map((s) => s.name.toLowerCase()));
        const built: Singer[] = [];

        for (const [, artistTracks] of mapByArtist.entries()) {
          if (built.length >= 9) break;
          const lead = artistTracks[0];
          if (existingNames.has(lead.artistName.toLowerCase())) continue;
          built.push({
            id: `dyn-singer-${lead.artistId}`,
            name: lead.artistName,
            handle: `@${lead.artistName.replace(/[^a-zA-Z0-9]/g, '').toLowerCase().slice(0, 14) || 'artist'}`,
            genre: lead.genre,
            location: lead.externalSource === 'audius' ? 'Audius Network' : 'Global Catalog',
            monthlyListeners: lead.externalSource === 'audius' ? '1.8M' : '4.5M',
            followers: 420000 + built.length * 95000,
            verified: true,
            avatarUrl: lead.coverUrl,
            bannerGradient: [lead.fallbackGradient[0], lead.fallbackGradient[1]],
            bio: `Streaming ${lead.sourceBadge ?? 'live'} releases including "${lead.title}" with real-time LRCLIB synced lyrics.`,
            vocalStyle: [lead.genre, lead.sourceBadge ?? 'Live Catalog'],
            topTrackIds: artistTracks.slice(0, 2).map((t) => t.id),
          });
        }

        setDynamicTracksById(trackIndex);
        setDynamicSingers(built);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingSingers(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const allSingers = useMemo(
    () => [...INITIAL_SINGERS, ...dynamicSingers],
    [dynamicSingers]
  );

  const genres = useMemo(() => {
    const g = Array.from(new Set(allSingers.map((s) => s.genre)));
    return ['All', ...g];
  }, [allSingers]);

  const q = searchQuery.trim().toLowerCase();
  const filteredSingers = allSingers.filter((s) => {
    const matchesGenre = selectedGenre === 'All' || s.genre === selectedGenre;
    if (!matchesGenre) return false;
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.genre.toLowerCase().includes(q) ||
      s.location.toLowerCase().includes(q) ||
      s.vocalStyle.some((v) => v.toLowerCase().includes(q))
    );
  });

  const spotlightSinger = filteredSingers[0] ?? INITIAL_SINGERS[0];
  const spotlightTrack =
    tracks.find(
      (t) => spotlightSinger.topTrackIds.includes(t.id) || t.artistId === spotlightSinger.id
    ) ?? tracks[0];

  return (
    <div className="space-y-6 pb-8">
      {/* Singers Dashboard Header + KPI Strip */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className={`lg:col-span-8 rounded-2xl border ${theme.border} ${theme.surface} p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5`}>
          <div className="flex items-center gap-4 min-w-0">
            <CoverArt
              src={spotlightSinger.avatarUrl}
              alt={spotlightSinger.name}
              gradient={spotlightSinger.bannerGradient}
              className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-2xl"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#3B82F6]/15 border border-[#3B82F6]/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#60A5FA]">
                  Featured Vocalist
                </span>
                <span className="text-xs text-zinc-500">{spotlightSinger.genre}</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white truncate">
                  {spotlightSinger.name}
                </h2>
                {spotlightSinger.verified && (
                  <BadgeCheck className="h-5 w-5 text-[#3B82F6] shrink-0" />
                )}
              </div>
              <p className="text-xs text-zinc-400 line-clamp-2 mt-1">
                {spotlightSinger.bio}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (spotlightTrack) {
                  playTrack(spotlightTrack);
                  setIsVibePlayerOpen(true);
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold ${theme.accentBg} ${theme.accentBgHover} cursor-pointer`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Stream Spotlight</span>
            </button>
          </div>
        </div>

        <div className={`lg:col-span-4 rounded-2xl border ${theme.border} ${theme.surface} p-5 grid grid-cols-3 lg:grid-cols-1 gap-3`}>
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#3B82F6]" />
              Verified Singers
            </span>
            <span className="font-display text-base font-bold text-white">
              {allSingers.length}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400 flex items-center gap-1.5">
              <UserCheck className="h-3.5 w-3.5 text-[#3B82F6]" />
              Following
            </span>
            <span className="font-display text-base font-bold text-white">
              {followedSingerIds.length}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400 flex items-center gap-1.5">
              <Headphones className="h-3.5 w-3.5 text-[#3B82F6]" />
              Monthly Reach
            </span>
            <span className="font-display text-base font-bold text-[#60A5FA]">
              25.6M
            </span>
          </div>
        </div>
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
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#3B82F6] border-transparent text-white'
                  : `${theme.border} ${theme.surface} ${theme.surfaceHover} text-zinc-400 hover:text-white`
              }`}
            >
              {genre}
            </button>
          );
        })}
      </div>

      {/* Dynamic Singers Loading Skeletons */}
      {loadingSingers && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((sk) => (
            <div
              key={sk}
              className={`rounded-2xl border ${theme.border} ${theme.surface} p-5 animate-pulse space-y-4`}
            >
              <div className="flex items-center gap-3">
                <div className="h-14 w-14 rounded-xl bg-white/10" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-2/3 rounded bg-white/10" />
                  <div className="h-3 w-1/2 rounded bg-white/5" />
                </div>
              </div>
              <div className="h-16 rounded-xl bg-white/5" />
            </div>
          ))}
        </div>
      )}

      {/* Singer Cards Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {filteredSingers.map((singer, idx) => {
          const isFollowing = followedSingerIds.includes(singer.id);
          const followerCount = singer.followers + (isFollowing ? 1 : 0);
          const topTracks = [
            ...tracks.filter(
              (t) => singer.topTrackIds.includes(t.id) || t.artistId === singer.id
            ),
            ...singer.topTrackIds
              .map((tid) => dynamicTracksById[tid])
              .filter((t): t is Track => Boolean(t) && !tracks.some((ex) => ex.id === t.id)),
          ];

          return (
            <motion.article
              key={singer.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className={`overflow-hidden rounded-2xl border ${theme.border} ${theme.surface} flex flex-col justify-between transition-colors hover:border-white/[0.15]`}
            >
              <div>
                <div className="bg-[#111114] border-b border-white/[0.06] px-5 py-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="group/avatar relative shrink-0">
                      <CoverArt
                        src={singer.avatarUrl}
                        alt={singer.name}
                        gradient={singer.bannerGradient}
                        className="h-14 w-14 rounded-xl"
                      />
                      {topTracks[0] && (
                        <motion.button
                          whileHover={{ scale: 1.08 }}
                          whileTap={{ scale: 0.92 }}
                          type="button"
                          onClick={() =>
                            topTracks[0].isExternal
                              ? playExternalTrack(topTracks[0], false)
                              : playTrack(topTracks[0])
                          }
                          aria-label={`Play ${singer.name}`}
                          className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/55 opacity-0 group-hover/avatar:opacity-100 transition-opacity cursor-pointer"
                        >
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#3B82F6] text-white shadow-lg">
                            {currentTrack.id === topTracks[0].id && isPlaying ? (
                              <Pause className="h-3.5 w-3.5 fill-current" />
                            ) : (
                              <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                            )}
                          </span>
                        </motion.button>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-display text-base font-bold text-white truncate">
                          {singer.name}
                        </h3>
                        {singer.verified && (
                          <BadgeCheck className="h-4 w-4 text-[#3B82F6] shrink-0" />
                        )}
                      </div>
                      <div className="text-xs text-zinc-400 truncate">
                        {singer.handle} • {singer.genre}
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-zinc-500 mt-0.5">
                        <MapPin className="h-3 w-3" />
                        <span>{singer.location}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleFollowSinger(singer.id)}
                    className={`shrink-0 inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      isFollowing
                        ? 'border border-white/[0.14] bg-[#1F1F26] text-white'
                        : 'bg-[#3B82F6] text-white hover:bg-[#2563EB]'
                    }`}
                  >
                    {isFollowing ? (
                      <>
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Following</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>Follow</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="p-5 space-y-3.5">
                  <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/[0.06] bg-[#111114] p-3">
                    <div>
                      <div className="font-display text-sm font-bold text-white">
                        {formatFollowers(followerCount)}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                        Followers
                      </div>
                    </div>
                    <div>
                      <div className="font-display text-sm font-bold text-[#60A5FA]">
                        {singer.monthlyListeners}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                        Monthly Listeners
                      </div>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-zinc-300">
                    {singer.bio}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {singer.vocalStyle.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-white/[0.08] bg-[#111114] px-2 py-0.5 text-[10px] font-medium text-zinc-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border-t border-white/[0.06] bg-[#111114]/60 px-5 py-3 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Signature Tracks
                </div>
                {topTracks.map((track) => {
                  const playingThis = currentTrack.id === track.id && isPlaying;
                  return (
                    <div
                      key={track.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[#17171C] hover:bg-[#1F1F26] p-2 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CoverArt
                          src={track.coverUrl}
                          alt={track.title}
                          gradient={track.fallbackGradient}
                          className="h-9 w-9 shrink-0 rounded-lg"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {track.title}
                          </div>
                          <div className="text-[10px] text-zinc-400">
                            {track.plays} plays • {formatTime(track.duration)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (track.isExternal) {
                              playExternalTrack(track, false);
                              setIsVibePlayerOpen(true);
                            } else {
                              playTrack(track, true);
                            }
                          }}
                          className="rounded-lg p-1.5 text-zinc-400 hover:text-white cursor-pointer"
                          title="Launch Karaoke"
                        >
                          <Mic2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            topTracks[0].isExternal
                              ? playExternalTrack(topTracks[0], false)
                              : playTrack(topTracks[0])
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#3B82F6] text-white hover:bg-[#2563EB] cursor-pointer"
                          aria-label={playingThis ? 'Pause' : 'Play'}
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
            </motion.article>
          );
        })}
      </div>
    </div>
  );
};
