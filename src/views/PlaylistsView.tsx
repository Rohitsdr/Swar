import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ListMusic,
  Plus,
  Play,
  Pause,
  Mic2,
  Trash2,
  X,
  Sparkles,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { CoverArt } from '../components/CoverArt';
import { formatTime } from '../utils/format';

interface PlaylistsViewProps {
  searchQuery: string;
}

export const PlaylistsView: React.FC<PlaylistsViewProps> = ({ searchQuery }) => {
  const { theme } = useTheme();
  const {
    playlists,
    tracks,
    currentTrack,
    isPlaying,
    playTrack,
    createPlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
  } = useAudio();

  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>(playlists[0]?.id ?? '');
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [mood, setMood] = useState('Late Night');
  const [trackToAdd, setTrackToAdd] = useState<string>(tracks[0]?.id ?? '');

  const q = searchQuery.trim().toLowerCase();
  const filteredPlaylists = playlists.filter(
    (pl) =>
      !q ||
      pl.title.toLowerCase().includes(q) ||
      pl.mood.toLowerCase().includes(q) ||
      pl.description.toLowerCase().includes(q)
  );

  const activePlaylist =
    playlists.find((p) => p.id === selectedPlaylistId) ?? filteredPlaylists[0] ?? playlists[0];

  const activeTracks = activePlaylist
    ? activePlaylist.trackIds
        .map((id) => tracks.find((t) => t.id === id))
        .filter((t): t is NonNullable<typeof t> => Boolean(t))
    : [];

  const availableTracksToAdd = activePlaylist
    ? tracks.filter((t) => !activePlaylist.trackIds.includes(t.id))
    : [];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createPlaylist(title, description, mood, tracks[0]?.id);
    setTitle('');
    setDescription('');
    setShowCreateModal(false);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header + Create CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className={`font-display text-lg font-bold ${theme.textPrimary}`}>
            Curated & Custom Mood Playlists
          </h3>
          <p className={`text-xs ${theme.textMuted}`}>
            Select a playlist to inspect its queue or build your own sonic mix
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={() => setShowCreateModal(true)}
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold ${theme.accentBg} ${theme.accentGlow} cursor-pointer`}
        >
          <Plus className="h-4 w-4" />
          <span>New Playlist</span>
        </motion.button>
      </div>

      {/* Playlists Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredPlaylists.map((pl) => {
          const isSelected = activePlaylist?.id === pl.id;
          return (
            <motion.button
              key={pl.id}
              type="button"
              whileHover={{ y: -3 }}
              onClick={() => setSelectedPlaylistId(pl.id)}
              className={`text-left rounded-3xl border p-4 transition-all cursor-pointer ${
                isSelected
                  ? `${theme.borderStrong} bg-white/[0.08] ${theme.accentGlow}`
                  : `${theme.border} ${theme.surface} ${theme.surfaceHover}`
              }`}
            >
              <div
                className="relative h-28 w-full overflow-hidden rounded-2xl p-3.5 flex flex-col justify-between"
                style={{
                  background: `linear-gradient(135deg, ${pl.coverGradient[0]}, ${pl.coverGradient[1]}, ${pl.coverGradient[2]})`,
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-black/50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white backdrop-blur-md">
                    {pl.mood}
                  </span>
                  <span className="rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-mono-code text-white backdrop-blur-md">
                    {pl.trackIds.length} tracks
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-white/90 text-xs font-semibold drop-shadow">
                  <ListMusic className="h-3.5 w-3.5" />
                  <span>{pl.curator}</span>
                </div>
              </div>

              <h4 className={`mt-3 font-display text-base font-bold ${theme.textPrimary}`}>
                {pl.title}
              </h4>
              <p className={`mt-1 text-xs line-clamp-2 ${theme.textMuted}`}>
                {pl.description}
              </p>
            </motion.button>
          );
        })}
      </div>

      {/* Active Playlist Detail Panel */}
      {activePlaylist && (
        <section className={`rounded-3xl border ${theme.border} ${theme.surface} p-5 sm:p-6 space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <span className={`text-[10px] font-bold uppercase tracking-wider ${theme.accentText}`}>
                {activePlaylist.mood} • Curated by {activePlaylist.curator}
              </span>
              <h3 className={`font-display text-xl sm:text-2xl font-extrabold ${theme.textPrimary}`}>
                {activePlaylist.title}
              </h3>
              <p className={`text-xs ${theme.textSecondary}`}>{activePlaylist.description}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeTracks.length > 0 && (
                <button
                  type="button"
                  onClick={() => playTrack(activeTracks[0])}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold ${theme.accentBg} cursor-pointer`}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Play Mix</span>
                </button>
              )}

              {availableTracksToAdd.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <select
                    value={
                      availableTracksToAdd.some((t) => t.id === trackToAdd)
                        ? trackToAdd
                        : availableTracksToAdd[0].id
                    }
                    onChange={(e) => setTrackToAdd(e.target.value)}
                    className={`rounded-xl border ${theme.border} bg-black/50 px-2.5 py-2 text-xs ${theme.textPrimary}`}
                  >
                    {availableTracksToAdd.map((t) => (
                      <option key={t.id} value={t.id} className="bg-zinc-900">
                        + {t.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = availableTracksToAdd.some((t) => t.id === trackToAdd)
                        ? trackToAdd
                        : availableTracksToAdd[0].id;
                      addTrackToPlaylist(activePlaylist.id, chosen);
                    }}
                    className={`rounded-xl border ${theme.borderStrong} bg-white/10 px-3 py-2 text-xs font-semibold ${theme.textPrimary} hover:bg-white/15 cursor-pointer`}
                  >
                    Add
                  </button>
                </div>
              )}
            </div>
          </div>

          {activeTracks.length === 0 ? (
            <p className={`py-6 text-center text-xs ${theme.textMuted}`}>
              This playlist is empty. Use the selector above to add tracks.
            </p>
          ) : (
            <div className="space-y-2">
              {activeTracks.map((track, idx) => {
                const playingThis = currentTrack.id === track.id && isPlaying;
                return (
                  <div
                    key={track.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/5 bg-black/25 p-2.5 hover:bg-white/[0.06] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-5 text-center text-xs font-mono-code ${theme.textMuted}`}>
                        {idx + 1}
                      </span>
                      <CoverArt
                        src={track.coverUrl}
                        alt={track.title}
                        gradient={track.fallbackGradient}
                        isPlaying={playingThis}
                        className="h-11 w-11 shrink-0 rounded-xl"
                      />
                      <div className="min-w-0">
                        <div className={`text-sm font-bold truncate ${theme.textPrimary}`}>
                          {track.title}
                        </div>
                        <div className={`text-xs truncate ${theme.textMuted}`}>
                          {track.artistName} • {track.genre}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`hidden sm:block text-xs font-mono-code ${theme.textMuted} mr-2`}>
                        {formatTime(track.duration)}
                      </span>
                      <button
                        type="button"
                        onClick={() => playTrack(track, true)}
                        className={`rounded-xl p-2 ${theme.textMuted} hover:text-white hover:bg-white/10 cursor-pointer`}
                        title="Open in Karaoke"
                      >
                        <Mic2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTrackFromPlaylist(activePlaylist.id, track.id)}
                        className={`rounded-xl p-2 ${theme.textMuted} hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer`}
                        title="Remove from playlist"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => playTrack(track)}
                        className={`flex h-8 w-8 items-center justify-center rounded-xl ${theme.accentBg} cursor-pointer`}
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
          )}
        </section>
      )}

      {/* Create Playlist Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          >
            <motion.form
              initial={{ scale: 0.94, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 12 }}
              onSubmit={handleCreate}
              className={`w-full max-w-md rounded-3xl border ${theme.borderStrong} ${theme.surfaceElevated} p-6 space-y-4 shadow-2xl`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className={`h-5 w-5 ${theme.accentText}`} />
                  <h3 className={`font-display text-lg font-bold ${theme.textPrimary}`}>
                    Create Mood Playlist
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className={`rounded-full p-1.5 ${theme.textMuted} hover:text-white`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div>
                <label className={`block text-xs font-semibold ${theme.textSecondary} mb-1`}>
                  Playlist Name
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Cyber Monsoon Drive"
                  className={`w-full rounded-xl border ${theme.border} bg-black/40 px-3.5 py-2.5 text-sm ${theme.textPrimary} focus:outline-none`}
                />
              </div>

              <div>
                <label className={`block text-xs font-semibold ${theme.textSecondary} mb-1`}>
                  Mood Tag
                </label>
                <input
                  type="text"
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                  placeholder="e.g., Late Night, Workout, Chill"
                  className={`w-full rounded-xl border ${theme.border} bg-black/40 px-3.5 py-2.5 text-sm ${theme.textPrimary} focus:outline-none`}
                />
              </div>

              <div>
                <label className={`block text-xs font-semibold ${theme.textSecondary} mb-1`}>
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the sonic atmosphere..."
                  className={`w-full rounded-xl border ${theme.border} bg-black/40 px-3.5 py-2.5 text-sm ${theme.textPrimary} focus:outline-none`}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className={`rounded-xl border ${theme.border} px-4 py-2 text-xs font-semibold ${theme.textSecondary} cursor-pointer`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`rounded-xl px-5 py-2 text-xs font-bold ${theme.accentBg} cursor-pointer`}
                >
                  Create Playlist
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
