import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Disc3,
  Users,
  Calendar,
  MapPin,
  Play,
  Pause,
  Mic2,
  UserPlus,
  UserCheck,
  Sparkles,
} from 'lucide-react';
import { INITIAL_BANDS } from '../data/mockData';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { CoverArt } from '../components/CoverArt';
import { formatFollowers, formatTime } from '../utils/format';
import { fetchDynamicArtistsAndBands } from '../services/musicCatalogService';
import { Band, Track } from '../types/music';

interface BandsViewProps {
  searchQuery: string;
}

export const BandsView: React.FC<BandsViewProps> = ({ searchQuery }) => {
  const { theme } = useTheme();
  const {
    tracks,
    currentTrack,
    isPlaying,
    playTrack,
    playExternalTrack,
    followedBandIds,
    toggleFollowBand,
    setIsVibePlayerOpen,
  } = useAudio();

  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [dynamicBands, setDynamicBands] = useState<Band[]>([]);
  const [dynamicBandTracksById, setDynamicBandTracksById] = useState<Record<string, Track>>({});
  const [loadingBands, setLoadingBands] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    fetchDynamicArtistsAndBands()
      .then(({ bandTracks }) => {
        if (!active) return;
        const grouped = new Map<string, Track[]>();
        const idxMap: Record<string, Track> = {};
        for (const tr of bandTracks) {
          idxMap[tr.id] = tr;
          const key = tr.artistName.trim().toLowerCase();
          if (!grouped.has(key)) grouped.set(key, []);
          grouped.get(key)!.push(tr);
        }

        const existingNames = new Set(INITIAL_BANDS.map((b) => b.name.toLowerCase()));
        const built: Band[] = [];
        for (const [, list] of grouped.entries()) {
          if (built.length >= 4) break;
          const head = list[0];
          if (existingNames.has(head.artistName.toLowerCase())) continue;
          const albums = Array.from(
            new Set(list.map((t) => t.collectionName).filter(Boolean))
          ).slice(0, 3);

          built.push({
            id: `dyn-band-${head.artistId}`,
            name: head.artistName,
            genre: head.genre,
            origin: 'Global Touring Band',
            formedYear: head.releaseYear || 2020,
            followers: 1850000 + built.length * 410000,
            monthlyListeners: '8.4M',
            avatarUrl: head.coverUrl,
            bannerGradient: [head.fallbackGradient[0], head.fallbackGradient[1]],
            tagline: `Live band catalog featuring ${list.length} playable tracks & synced LRCLIB lyrics.`,
            members: [
              { name: head.artistName, role: 'Full Band Ensemble' },
              { name: 'Live Studio Unit', role: 'Drums, Guitars & Synths' },
            ],
            discography: (albums.length ? albums : [head.title]).map((albumTitle, aIdx) => ({
              title: String(albumTitle),
              year: head.releaseYear || 2024,
              type: aIdx === 0 ? 'LP' : 'EP',
              trackCount: 10,
              coverGradient: [head.fallbackGradient[0], head.fallbackGradient[1]],
            })),
            trackIds: list.slice(0, 3).map((t) => t.id),
          });
        }

        setDynamicBandTracksById(idxMap);
        setDynamicBands(built);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingBands(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const allBands = useMemo(() => [...INITIAL_BANDS, ...dynamicBands], [dynamicBands]);

  const bandGenres = useMemo(
    () => ['All', ...Array.from(new Set(allBands.map((b) => b.genre)))],
    [allBands]
  );

  const q = searchQuery.trim().toLowerCase();
  const filteredBands = allBands.filter((b) => {
    const matchesGenre = selectedGenre === 'All' || b.genre === selectedGenre;
    if (!matchesGenre) return false;
    if (!q) return true;
    return (
      b.name.toLowerCase().includes(q) ||
      b.genre.toLowerCase().includes(q) ||
      b.origin.toLowerCase().includes(q) ||
      b.members.some((m) => m.name.toLowerCase().includes(q))
    );
  });

  const totalAlbums = allBands.reduce((sum, b) => sum + b.discography.length, 0);

  return (
    <div className="space-y-6 pb-8">
      {/* Bands Dashboard Summary Header */}
      <div className={`rounded-2xl border ${theme.border} ${theme.surface} p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4`}>
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#3B82F6]">
            BANDS & COLLECTIVES DASHBOARD
          </span>
          <h2 className="font-display text-2xl font-extrabold text-white mt-0.5">
            Live Bands & Discographies
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Explore full band lineups, studio LPs, live sessions, and multi-track anthems
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="rounded-xl border border-white/[0.07] bg-[#111114] px-4 py-2 text-center">
            <div className="font-display text-base font-bold text-white">{allBands.length}</div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">Bands</div>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-[#111114] px-4 py-2 text-center">
            <div className="font-display text-base font-bold text-[#60A5FA]">{totalAlbums}</div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">Releases</div>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-[#111114] px-4 py-2 text-center">
            <div className="font-display text-base font-bold text-white">{followedBandIds.length}</div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">Followed</div>
          </div>
        </div>
      </div>

      {/* Genre Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {bandGenres.map((genre) => {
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

      {/* Dynamic Bands Loading Skeleton */}
      {loadingBands && (
        <div className={`rounded-2xl border ${theme.border} ${theme.surface} p-6 animate-pulse space-y-4`}>
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 rounded-2xl bg-white/10" />
            <div className="flex-1 space-y-2.5">
              <div className="h-5 w-1/3 rounded bg-white/10" />
              <div className="h-3.5 w-1/2 rounded bg-white/5" />
            </div>
          </div>
        </div>
      )}

      {/* Band Profiles */}
      {filteredBands.map((band, idx) => {
        const isFollowing = followedBandIds.includes(band.id);
        const followers = band.followers + (isFollowing ? 1 : 0);
        const bandTracks = [
          ...tracks.filter(
            (t) => band.trackIds.includes(t.id) || t.bandId === band.id
          ),
          ...band.trackIds
            .map((tid) => dynamicBandTracksById[tid])
            .filter((t): t is Track => Boolean(t) && !tracks.some((ex) => ex.id === t.id)),
        ];

        return (
          <motion.section
            key={band.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className={`overflow-hidden rounded-2xl border ${theme.border} ${theme.surface}`}
          >
            {/* Pro Obsidian Header Strip */}
            <div className="border-b border-white/[0.07] bg-[#111114] p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <CoverArt
                    src={band.avatarUrl}
                    alt={band.name}
                    gradient={band.bannerGradient}
                    className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-2xl"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#3B82F6]/15 border border-[#3B82F6]/30 px-2 py-0.5 text-[10px] font-bold uppercase text-[#60A5FA]">
                        {band.genre}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-zinc-400">
                        <Calendar className="h-3 w-3" />
                        Est. {band.formedYear}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-zinc-400">
                        <MapPin className="h-3 w-3" />
                        {band.origin}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold text-white">
                      {band.name}
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-zinc-400">
                      {band.tagline}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-start sm:self-center">
                  <div className="text-right hidden sm:block">
                    <div className="font-display text-base font-bold text-white">
                      {formatFollowers(followers)}
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      {band.monthlyListeners} monthly
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFollowBand(band.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                      isFollowing
                        ? 'border border-white/[0.14] bg-[#1F1F26] text-white'
                        : 'bg-[#3B82F6] text-white hover:bg-[#2563EB]'
                    }`}
                  >
                    {isFollowing ? (
                      <>
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Following Band</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>Follow Band</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* 3-Column Band Dashboard: Lineup + Discography + Playable Tracks */}
            <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-3">
              <div className="space-y-3">
                <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
                  <Users className="h-3.5 w-3.5 text-[#3B82F6]" />
                  Band Lineup ({band.members.length})
                </h4>
                <div className="space-y-2">
                  {band.members.map((member) => (
                    <div
                      key={member.name}
                      className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#111114] px-3 py-2.5"
                    >
                      <span className="text-xs font-semibold text-white">
                        {member.name}
                      </span>
                      <span className="text-[11px] text-zinc-400">{member.role}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
                  <Disc3 className="h-3.5 w-3.5 text-[#3B82F6]" />
                  Discography
                </h4>
                <div className="space-y-2">
                  {band.discography.map((release) => (
                    <div
                      key={release.title}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-[#111114] p-2.5"
                    >
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
                        style={{
                          background: `linear-gradient(135deg, ${release.coverGradient[0]}aa, #17171C)`,
                        }}
                      >
                        <Disc3 className="h-5 w-5 text-white/85" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-white truncate">
                          {release.title}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          {release.year} • {release.type} • {release.trackCount} tracks
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
                  <Play className="h-3.5 w-3.5 text-[#3B82F6]" />
                  Playable Anthems
                </h4>
                <div className="space-y-2">
                  {bandTracks.map((track) => {
                    const playingThis = currentTrack.id === track.id && isPlaying;
                    return (
                      <div
                        key={track.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#111114] hover:bg-[#1F1F26] p-2.5 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CoverArt
                            src={track.coverUrl}
                            alt={track.title}
                            gradient={track.fallbackGradient}
                            isPlaying={playingThis}
                            className="h-11 w-11 shrink-0 rounded-lg"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">
                              {track.title}
                            </div>
                            <div className="text-[11px] text-zinc-400">
                              {track.bpm} BPM • {formatTime(track.duration)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (!playingThis) {
                                if (track.isExternal) playExternalTrack(track, true);
                                else playTrack(track);
                              }
                              setIsVibePlayerOpen(true);
                            }}
                            className="rounded-lg border border-white/[0.08] bg-[#17171C] p-1.5 text-[#3B82F6] hover:bg-[#252530] cursor-pointer"
                            title="Open Vibe Stage"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              track.isExternal ? playExternalTrack(track, true) : playTrack(track, true)
                            }
                            className="rounded-lg border border-white/[0.08] bg-[#17171C] p-1.5 text-zinc-300 hover:text-white cursor-pointer"
                            title="Karaoke"
                          >
                            <Mic2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              track.isExternal ? playExternalTrack(track, false) : playTrack(track)
                            }
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3B82F6] text-white hover:bg-[#2563EB] cursor-pointer"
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
            </div>
          </motion.section>
        );
      })}
    </div>
  );
};
