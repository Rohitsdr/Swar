import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Heart,
  Mic2,
  BellRing,
  Play,
  Pause,
  Scissors,
  Sparkles,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { CoverArt } from '../components/CoverArt';
import { formatTime } from '../utils/format';

type LibraryTab = 'liked' | 'duets' | 'ringtones';

interface LibraryViewProps {
  searchQuery: string;
  initialTab?: LibraryTab;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  searchQuery,
  initialTab = 'liked',
}) => {
  const { theme } = useTheme();
  const {
    tracks,
    likedTrackIds,
    toggleLikeTrack,
    savedDuets,
    ringtones,
    setActiveRingtone,
    createRingtone,
    currentTrack,
    isPlaying,
    playTrack,
  } = useAudio();

  const [activeTab, setActiveTab] = useState<LibraryTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [newRingTrackId, setNewRingTrackId] = useState<string>(tracks[0]?.id ?? '');
  const [newRingLabel, setNewRingLabel] = useState<string>('');
  const [newRingStart, setNewRingStart] = useState<number>(15);
  const [newRingEnd, setNewRingEnd] = useState<number>(35);
  const [newRingFormat, setNewRingFormat] = useState<'M4R' | 'OGG' | 'MP3'>('M4R');

  const q = searchQuery.trim().toLowerCase();

  const likedTracks = tracks.filter(
    (t) =>
      likedTrackIds.includes(t.id) &&
      (!q || t.title.toLowerCase().includes(q) || t.artistName.toLowerCase().includes(q))
  );

  const handleCreateRingtone = (e: React.FormEvent) => {
    e.preventDefault();
    const targetTrack = tracks.find((t) => t.id === newRingTrackId) ?? tracks[0];
    if (!targetTrack) return;
    createRingtone({
      trackId: targetTrack.id,
      label: newRingLabel.trim() || `${targetTrack.title} — Custom Hook`,
      startSec: Math.max(0, Math.min(newRingStart, targetTrack.duration - 5)),
      endSec: Math.min(targetTrack.duration, Math.max(newRingStart + 5, newRingEnd)),
      format: newRingFormat,
      isActive: true,
    });
    setNewRingLabel('');
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className={`inline-flex rounded-2xl border ${theme.border} ${theme.surface} p-1`}>
          {[
            { id: 'liked' as LibraryTab, label: 'Liked Songs', count: likedTrackIds.length, icon: Heart },
            { id: 'duets' as LibraryTab, label: 'Saved Duets', count: savedDuets.length, icon: Mic2 },
            { id: 'ringtones' as LibraryTab, label: 'Custom Ringtones', count: ringtones.length, icon: BellRing },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  active ? theme.textPrimary : `${theme.textMuted} hover:text-white`
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="library-tab-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    className={`absolute inset-0 rounded-xl border ${theme.borderStrong} bg-white/10`}
                  />
                )}
                <Icon className={`relative z-10 h-4 w-4 ${active ? theme.accentText : ''}`} />
                <span className="relative z-10">{tab.label}</span>
                <span className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] ${theme.pillBg}`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Liked Songs Tab */}
      {activeTab === 'liked' && (
        <div className="space-y-3">
          {likedTracks.length === 0 ? (
            <div className={`rounded-2xl border ${theme.border} ${theme.surface} p-10 text-center`}>
              <Heart className={`mx-auto h-8 w-8 ${theme.textMuted}`} />
              <p className={`mt-2 text-sm ${theme.textSecondary}`}>
                No liked songs found. Tap the heart icon on any track to save it here.
              </p>
            </div>
          ) : (
            likedTracks.map((track, idx) => {
              const isCurrent = currentTrack.id === track.id;
              const playingThis = isCurrent && isPlaying;
              return (
                <motion.div
                  key={track.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className={`flex items-center justify-between gap-4 rounded-2xl border p-3.5 transition-all ${
                    isCurrent
                      ? `${theme.borderStrong} bg-white/[0.08]`
                      : `${theme.border} ${theme.surface} ${theme.surfaceHover}`
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className={`hidden sm:block w-5 text-center text-xs font-mono-code ${theme.textMuted}`}>
                      {(idx + 1).toString().padStart(2, '0')}
                    </span>
                    <CoverArt
                      src={track.coverUrl}
                      alt={track.title}
                      gradient={track.fallbackGradient}
                      isPlaying={playingThis}
                      className="h-14 w-14 shrink-0 rounded-xl"
                    />
                    <div className="min-w-0">
                      <h4 className={`font-display text-sm sm:text-base font-bold truncate ${theme.textPrimary}`}>
                        {track.title}
                      </h4>
                      <p className={`text-xs truncate ${theme.textSecondary}`}>
                        {track.artistName} • <span className={theme.textMuted}>{track.genre}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`hidden md:block text-xs font-mono-code ${theme.textMuted} mr-2`}>
                      {formatTime(track.duration)}
                    </span>
                    <button
                      type="button"
                      onClick={() => playTrack(track, true)}
                      className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl border ${theme.border} bg-white/[0.06] px-3 py-1.5 text-xs font-semibold ${theme.textPrimary} hover:bg-white/[0.12] cursor-pointer`}
                    >
                      <Mic2 className={`h-3.5 w-3.5 ${theme.accentText}`} />
                      <span>Karaoke</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleLikeTrack(track.id)}
                      className="rounded-xl p-2 text-rose-400 bg-rose-500/15 hover:bg-rose-500/25 cursor-pointer"
                      aria-label="Remove from liked songs"
                    >
                      <Heart className="h-4 w-4 fill-current" />
                    </button>
                    <button
                      type="button"
                      onClick={() => playTrack(track)}
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${theme.accentBg} cursor-pointer`}
                      aria-label={playingThis ? 'Pause' : 'Play'}
                    >
                      {playingThis ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current ml-0.5" />}
                    </button>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      )}

      {/* Saved Duets Tab */}
      {activeTab === 'duets' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {savedDuets.map((duet) => {
            const track = tracks.find((t) => t.id === duet.trackId) ?? tracks[0];
            return (
              <motion.div
                key={duet.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className={`rounded-2xl border ${theme.border} ${theme.surface} p-4 flex flex-col justify-between gap-4`}
              >
                <div className="flex items-start gap-3.5">
                  <CoverArt
                    src={track.coverUrl}
                    alt={track.title}
                    gradient={track.fallbackGradient}
                    className="h-16 w-16 shrink-0 rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${theme.pillBg}`}>
                        {duet.harmonyScore}% Harmony Sync
                      </span>
                      <span className={`text-[11px] ${theme.textMuted}`}>{duet.recordedAt}</span>
                    </div>
                    <h4 className={`mt-1.5 font-display text-base font-bold truncate ${theme.textPrimary}`}>
                      {track.title} (Duet Take)
                    </h4>
                    <p className={`text-xs ${theme.textSecondary}`}>
                      With <span className={theme.accentText}>{duet.partnerName}</span>
                    </p>
                    <p className={`mt-1 text-[11px] ${theme.textMuted}`}>
                      Mix: {duet.vocalMix} • {formatTime(duet.durationSec)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playTrack(track)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border ${theme.border} bg-white/[0.06] py-2 text-xs font-semibold ${theme.textPrimary} hover:bg-white/[0.12] cursor-pointer`}
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Play Track</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => playTrack(track, true)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold ${theme.accentBg} cursor-pointer`}
                  >
                    <Mic2 className="h-3.5 w-3.5" />
                    <span>Re-record Duet</span>
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Custom Ringtones Tab */}
      {activeTab === 'ringtones' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-3">
            {ringtones.map((ring) => {
              const track = tracks.find((t) => t.id === ring.trackId) ?? tracks[0];
              return (
                <div
                  key={ring.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 transition-all ${
                    ring.isActive
                      ? `${theme.borderStrong} bg-white/[0.08] ${theme.accentGlow}`
                      : `${theme.border} ${theme.surface}`
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <CoverArt
                      src={track.coverUrl}
                      alt={ring.label}
                      gradient={track.fallbackGradient}
                      className="h-14 w-14 shrink-0 rounded-xl"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className={`font-display text-sm sm:text-base font-bold ${theme.textPrimary}`}>
                          {ring.label}
                        </h4>
                        <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-mono-code ${theme.pillBg}`}>
                          {ring.format}
                        </span>
                      </div>
                      <p className={`text-xs ${theme.textMuted}`}>
                        Clip: {formatTime(ring.startSec)} → {formatTime(ring.endSec)} ({ring.endSec - ring.startSec}s) • From {track.title}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => playTrack(track)}
                      className={`rounded-xl border ${theme.border} bg-white/[0.06] px-3 py-1.5 text-xs font-semibold ${theme.textPrimary} hover:bg-white/[0.12] cursor-pointer`}
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveRingtone(ring.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                        ring.isActive
                          ? 'border border-emerald-400/50 bg-emerald-400/15 text-emerald-300'
                          : `${theme.accentBg}`
                      }`}
                    >
                      {ring.isActive ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Active</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Set Active</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Ringtone Clipper Form */}
          <form
            onSubmit={handleCreateRingtone}
            className={`rounded-2xl border ${theme.border} ${theme.surface} p-4 space-y-3.5 h-fit`}
          >
            <div className="flex items-center gap-2">
              <Scissors className={`h-4 w-4 ${theme.accentText}`} />
              <h4 className={`font-display text-sm font-bold ${theme.textPrimary}`}>
                Clip Custom Ringtone
              </h4>
            </div>

            <div>
              <label className={`block text-[11px] font-medium ${theme.textMuted} mb-1`}>
                Source Track
              </label>
              <select
                value={newRingTrackId}
                onChange={(e) => setNewRingTrackId(e.target.value)}
                className={`w-full rounded-xl border ${theme.border} bg-black/50 px-3 py-2 text-xs ${theme.textPrimary} focus:outline-none`}
              >
                {tracks.map((t) => (
                  <option key={t.id} value={t.id} className="bg-zinc-900">
                    {t.title} — {t.artistName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={`block text-[11px] font-medium ${theme.textMuted} mb-1`}>
                Ringtone Name
              </label>
              <input
                type="text"
                value={newRingLabel}
                onChange={(e) => setNewRingLabel(e.target.value)}
                placeholder="e.g., Midnight Drop Cut"
                className={`w-full rounded-xl border ${theme.border} bg-black/40 px-3 py-2 text-xs ${theme.textPrimary} placeholder:text-zinc-500 focus:outline-none`}
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className={`block text-[11px] font-medium ${theme.textMuted} mb-1`}>
                  Start (s)
                </label>
                <input
                  type="number"
                  min={0}
                  max={180}
                  value={newRingStart}
                  onChange={(e) => setNewRingStart(Number(e.target.value))}
                  className={`w-full rounded-xl border ${theme.border} bg-black/40 px-2.5 py-1.5 text-xs ${theme.textPrimary}`}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-medium ${theme.textMuted} mb-1`}>
                  End (s)
                </label>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={newRingEnd}
                  onChange={(e) => setNewRingEnd(Number(e.target.value))}
                  className={`w-full rounded-xl border ${theme.border} bg-black/40 px-2.5 py-1.5 text-xs ${theme.textPrimary}`}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-medium ${theme.textMuted} mb-1`}>
                  Format
                </label>
                <select
                  value={newRingFormat}
                  onChange={(e) => setNewRingFormat(e.target.value as 'M4R' | 'OGG' | 'MP3')}
                  className={`w-full rounded-xl border ${theme.border} bg-black/50 px-2 py-1.5 text-xs ${theme.textPrimary}`}
                >
                  <option value="M4R" className="bg-zinc-900">M4R</option>
                  <option value="OGG" className="bg-zinc-900">OGG</option>
                  <option value="MP3" className="bg-zinc-900">MP3</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold ${theme.accentBg} cursor-pointer`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Save & Activate Ringtone</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
