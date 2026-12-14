import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  UploadCloud,
  Sparkles,
  CheckCircle2,
  FileAudio,
  Image as ImageIcon,
  Wand2,
  Plus,
  Trash2,
  Clock,
  Languages,
  Loader2,
  Sliders,
  Music,
  Mic2,
  Play,
  Radio,
  Paintbrush,
  ThumbsUp,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { useAuth } from '../context/AuthContext';
import { LyricLine, Track } from '../types/music';
import {
  generateSyncedLyricsPipeline,
  PipelineProgress,
} from '../services/aiLyricsPipeline';
import { uploadMediaToStorage } from '../firebase/storageService';
import { CoverArt } from '../components/CoverArt';
import { formatTime } from '../utils/format';

export type StudioTab = 'upload' | 'ai' | 'duets' | 'vibes';

interface StudioViewProps {
  initialTab?: StudioTab;
}

const COVER_PRESETS: { name: string; gradient: [string, string, string] }[] = [
  { name: 'Electric Obsidian', gradient: ['#3B82F6', '#1D4ED8', '#0B0B0D'] },
  { name: 'Steel Slate', gradient: ['#94A3B8', '#334155', '#0B0B0D'] },
  { name: 'Warm Amber', gradient: ['#F59E0B', '#B45309', '#111114'] },
  { name: 'Emerald Pulse', gradient: ['#10B981', '#047857', '#0B0B0D'] },
];

const GENRE_TAG_OPTIONS = [
  'Punjabi Synth-Pop',
  'Indie Hindi',
  'English R&B',
  'Lo-Fi Chill',
  'Rock Band',
  'Electronic',
  'Midnight Drive',
  'Acoustic',
];

const PRIMARY_LANGUAGES = ['Hindi', 'Punjabi', 'English', 'Japanese', 'Spanish', 'Auto'];

export const StudioView: React.FC<StudioViewProps> = ({ initialTab = 'upload' }) => {
  const { theme } = useTheme();
  const {
    tracks,
    publishTrack,
    setIsVibePlayerOpen,
    setIsDuetStudioOpen,
    savedDuets,
    playTrack,
    songVibePresets,
    toggleLikeVibePreset,
    applySongVibePreset,
  } = useAudio();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Upload Form State
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioObjectUrl, setAudioObjectUrl] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState<number>(48);
  const [isDraggingAudio, setIsDraggingAudio] = useState(false);

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverImageUrl, setCoverImageUrl] = useState<string>('');
  const [isPublishing, setIsPublishing] = useState(false);
  const [coverPresetIdx, setCoverPresetIdx] = useState(0);

  const [title, setTitle] = useState('');
  const [artistName, setArtistName] = useState('');
  const [selectedGenres, setSelectedGenres] = useState<string[]>(['Indie Hindi']);
  const [customTagInput, setCustomTagInput] = useState('');
  const [primaryLanguage, setPrimaryLanguage] = useState('Hindi');
  const [bpm, setBpm] = useState(112);
  const [musicalKey, setMusicalKey] = useState('A Minor');

  // AI Pipeline State
  const [isGenerating, setIsGenerating] = useState(false);
  const [pipelineStatus, setPipelineStatus] = useState<PipelineProgress | null>(null);
  const [pipelineMode, setPipelineMode] = useState<'live' | 'demo' | 'fallback' | null>(null);

  // Inline Lyrics Timing Editor State
  const [lyricsLines, setLyricsLines] = useState<LyricLine[]>([
    {
      time: 0,
      endTime: 8,
      original: 'नीली रोशनी में भीगी ये शाम है',
      hinglish: 'Neeli roshni mein bheegi ye shaam hai',
      hindi: 'नीली रोशनी में भीगी हुई यह हसीन शाम है',
      english: 'This evening is drenched in electric blue light',
      cue: 'Intro',
    },
    {
      time: 8,
      endTime: 16,
      original: 'धड़कनों के संग चलता हर कलाम है',
      hinglish: 'Dhadkanon ke sang chalta har kalaam hai',
      hindi: 'दिल की धड़कनों के साथ हर गीत बहता है',
      english: 'Every lyric flows in step with our heartbeats',
    },
  ]);

  // Stem & Pitch Console
  const [vocalsLevel, setVocalsLevel] = useState(85);
  const [drumsLevel, setDrumsLevel] = useState(90);
  const [bassLevel, setBassLevel] = useState(88);
  const [pitchShift, setPitchShift] = useState(0);
  const [publishedSuccess, setPublishedSuccess] = useState(false);

  const handleAudioFile = (file: File | undefined) => {
    if (!file) return;
    if (audioObjectUrl) {
      URL.revokeObjectURL(audioObjectUrl);
    }
    const url = URL.createObjectURL(file);
    setAudioFile(file);
    setAudioObjectUrl(url);
    if (!title) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }

    const probe = new Audio(url);
    probe.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        setAudioDuration(Math.round(probe.duration));
      }
    });
  };

  const handleCoverImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (coverImageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(coverImageUrl);
    }
    setCoverFile(file);
    setCoverImageUrl(URL.createObjectURL(file));
  };

  const toggleGenreTag = (tag: string) => {
    setSelectedGenres((prev) =>
      prev.includes(tag)
        ? prev.length > 1
          ? prev.filter((t) => t !== tag)
          : prev
        : [...prev, tag]
    );
  };

  const handleAddCustomTag = () => {
    const trimmed = customTagInput.trim();
    if (!trimmed) return;
    if (!selectedGenres.includes(trimmed)) {
      setSelectedGenres((prev) => [...prev, trimmed]);
    }
    setCustomTagInput('');
  };

  const handleRunAiPipeline = async () => {
    setIsGenerating(true);
    setPipelineStatus({
      stage: 'transcribing',
      message: 'Initializing Groq Whisper + Gemini 2.5 Flash sync pipeline...',
    });

    try {
      const result = await generateSyncedLyricsPipeline({
        audioFile,
        primaryLanguage,
        durationHint: audioDuration,
        title: title.trim() || audioFile?.name || 'Studio Track',
        onProgress: (progress) => setPipelineStatus(progress),
      });
      setPipelineMode(result.mode);
      if (result.lyrics.length > 0) {
        setLyricsLines(result.lyrics);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const updateLineField = (
    idx: number,
    field: keyof LyricLine,
    value: string | number
  ) => {
    setLyricsLines((prev) =>
      prev.map((line, i) => (i === idx ? { ...line, [field]: value } : line))
    );
  };

  const addLyricLine = () => {
    const last = lyricsLines[lyricsLines.length - 1];
    const nextStart = last ? Number(last.endTime) : 0;
    const nextEnd = nextStart + 6;
    setLyricsLines((prev) => [
      ...prev,
      {
        time: nextStart,
        endTime: nextEnd,
        original: 'New lyric line',
        hinglish: 'New lyric line (phonetic)',
        hindi: 'नई पंक्ति का अनुवाद',
        english: 'New lyric line translation',
      },
    ]);
  };

  const removeLyricLine = (idx: number) => {
    setLyricsLines((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const buildTrackPayload = (uploadedAudioUrl: string | null, uploadedCoverUrl: string): Track => {
    const sortedLyrics = [...lyricsLines].sort((a, b) => a.time - b.time);
    return {
      id: `track-user-${Date.now()}`,
      title: title.trim() || 'Untitled AI Sync Track',
      artistId: user?.uid || 'user-creator',
      artistName: artistName.trim() || user?.displayName || 'Independent Creator',
      genre: selectedGenres[0] || 'Indie Hindi',
      moodTags: selectedGenres.slice(0, 3),
      duration: Math.max(audioDuration, sortedLyrics[sortedLyrics.length - 1]?.endTime || 60),
      bpm,
      musicalKey,
      plays: '1',
      coverUrl: uploadedCoverUrl,
      fallbackGradient: COVER_PRESETS[coverPresetIdx].gradient,
      audioUrl:
        uploadedAudioUrl ?? 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3',
      releaseYear: 2026,
      languageLabel: `${primaryLanguage} • Multi-Script`,
      hasNativeScript: true,
      lyrics: sortedLyrics,
      isUserUploaded: true,
    };
  };

  const handlePublish = async (openVibeStage: boolean) => {
    setIsPublishing(true);
    try {
      const finalAudioUrl = audioFile
        ? await uploadMediaToStorage(audioFile, 'songs', user?.uid || 'guest')
        : audioObjectUrl;
      const finalCoverUrl = coverFile
        ? await uploadMediaToStorage(coverFile, 'covers', user?.uid || 'guest')
        : coverImageUrl;

      const newTrack = buildTrackPayload(finalAudioUrl, finalCoverUrl);
      publishTrack(newTrack);
      setPublishedSuccess(true);
      setTimeout(() => setPublishedSuccess(false), 3500);
      if (openVibeStage) {
        setIsVibePlayerOpen(true);
      }
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Studio Dashboard Header + Mode Tabs */}
      <div className={`rounded-2xl border ${theme.border} ${theme.surface} p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4`}>
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3B82F6]">
            CREATOR & SINGER STUDIO
          </span>
          <h2 className="font-display text-2xl font-extrabold text-white mt-0.5">
            Audio Mastering, AI Sync & Vocal Hub
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Upload stems, auto-sync 4-script lyrics with Groq Whisper + Gemini, record Open-Verse Duets, or craft Vibe Skins
          </p>
        </div>

        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-white/[0.07] bg-[#111114] p-1">
          {[
            { id: 'upload' as StudioTab, label: 'Upload Track', icon: UploadCloud },
            { id: 'ai' as StudioTab, label: 'AI Lyrics Sync', icon: Wand2 },
            { id: 'duets' as StudioTab, label: 'Open-Verse Duets', icon: Radio },
            { id: 'vibes' as StudioTab, label: 'Vibe Skin Builder', icon: Paintbrush },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-zinc-400 hover:bg-[#1F1F26] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1 & Tab 2: Upload Track & AI Lyrics Sync Workspace */}
      {(activeTab === 'upload' || activeTab === 'ai') && (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left 7 Cols: Drag-and-Drop Audio + Metadata + AI Trigger */}
            <div
              className={`lg:col-span-7 rounded-2xl border ${theme.border} ${theme.surface} p-5 sm:p-6 space-y-5`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                    <UploadCloud className="h-5 w-5 text-[#3B82F6]" />
                    Track Upload & Metadata
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Groq Whisper (`whisper-large-v3`) timestamps + Gemini 2.5 Flash 4-script translation
                  </p>
                </div>
                <span className="rounded-md border border-[#3B82F6]/30 bg-[#3B82F6]/15 px-2.5 py-1 text-[10px] font-bold uppercase text-[#60A5FA]">
                  .MP3 • .WAV • .M4A
                </span>
              </div>

              {/* Drag-and-Drop Audio Uploader */}
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingAudio(true);
                }}
                onDragLeave={() => setIsDraggingAudio(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingAudio(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) handleAudioFile(dropped);
                }}
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all cursor-pointer ${
                  isDraggingAudio
                    ? 'border-[#3B82F6] bg-[#3B82F6]/10'
                    : 'border-white/[0.12] bg-[#111114] hover:border-[#3B82F6]/50'
                }`}
              >
                <input
                  type="file"
                  accept=".mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/mp4,audio/*"
                  onChange={(e) => handleAudioFile(e.target.files?.[0])}
                  className="hidden"
                />
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#3B82F6] text-white mb-3">
                  <FileAudio className="h-6 w-6" />
                </div>
                {audioFile ? (
                  <div>
                    <p className="text-sm font-bold text-[#60A5FA]">{audioFile.name}</p>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {(audioFile.size / (1024 * 1024)).toFixed(2)} MB • Duration {audioDuration}s • Ready for AI Sync
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Drag & drop .mp3, .wav, or .m4a here, or click to browse
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">
                      Or run AI Demo Sync directly with the built-in studio master
                    </p>
                  </div>
                )}
              </label>

              {/* Metadata Inputs */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Song Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Midnight Patiala"
                    className="w-full rounded-xl border border-white/[0.08] bg-[#111114] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Singer / Band Name
                  </label>
                  <input
                    type="text"
                    value={artistName}
                    onChange={(e) => setArtistName(e.target.value)}
                    placeholder="e.g., Aarav Sen & The Paperboats"
                    className="w-full rounded-xl border border-white/[0.08] bg-[#111114] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Primary Language
                  </label>
                  <select
                    value={primaryLanguage}
                    onChange={(e) => setPrimaryLanguage(e.target.value)}
                    className="w-full rounded-xl border border-white/[0.08] bg-[#111114] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  >
                    {PRIMARY_LANGUAGES.map((lang) => (
                      <option key={lang} value={lang} className="bg-[#111114]">
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">
                      BPM
                    </label>
                    <input
                      type="number"
                      min={50}
                      max={210}
                      value={bpm}
                      onChange={(e) => setBpm(Number(e.target.value))}
                      className="w-full rounded-xl border border-white/[0.08] bg-[#111114] px-3 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">
                      Musical Key
                    </label>
                    <input
                      type="text"
                      value={musicalKey}
                      onChange={(e) => setMusicalKey(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.08] bg-[#111114] px-3 py-2.5 text-sm text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Genre Tags */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-zinc-300">
                  Genre & Vibe Tags
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {GENRE_TAG_OPTIONS.map((tag) => {
                    const active = selectedGenres.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleGenreTag(tag)}
                        className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#3B82F6] border-transparent text-white'
                            : 'border-white/[0.08] bg-[#111114] text-zinc-400 hover:text-white'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                  {selectedGenres
                    .filter((g) => !GENRE_TAG_OPTIONS.includes(g))
                    .map((custom) => (
                      <button
                        key={custom}
                        type="button"
                        onClick={() => toggleGenreTag(custom)}
                        className="rounded-full bg-[#3B82F6] px-3 py-1 text-xs font-semibold text-white cursor-pointer"
                      >
                        {custom} ×
                      </button>
                    ))}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={customTagInput}
                    onChange={(e) => setCustomTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomTag();
                      }
                    }}
                    placeholder="Add custom tag (e.g., Desi Trap)..."
                    className="flex-1 rounded-xl border border-white/[0.08] bg-[#111114] px-3 py-1.5 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomTag}
                    className="rounded-xl border border-white/[0.08] bg-[#1F1F26] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2A2A34] cursor-pointer"
                  >
                    + Tag
                  </button>
                </div>
              </div>

              {/* AI Pipeline Trigger */}
              <div className="rounded-2xl border border-[#3B82F6]/30 bg-[#3B82F6]/[0.06] p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#60A5FA]">
                      <Wand2 className="h-3.5 w-3.5" />
                      2-Stage AI Lyrics & Translation Pipeline
                    </h4>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Groq Whisper (`whisper-large-v3`) timestamps + Gemini 2.5 Flash 4-script output
                    </p>
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    disabled={isGenerating}
                    onClick={handleRunAiPipeline}
                    className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] px-5 py-2.5 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Syncing AI Lyrics...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        <span>Generate AI Synced Lyrics</span>
                      </>
                    )}
                  </motion.button>
                </div>

                {pipelineStatus && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.1] bg-[#111114] px-3 py-2 text-xs text-zinc-200">
                    <span>{pipelineStatus.message}</span>
                    {pipelineMode && (
                      <span className="shrink-0 rounded bg-[#3B82F6]/20 px-2 py-0.5 text-[10px] font-bold uppercase text-[#60A5FA]">
                        {pipelineMode}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right 5 Cols: Cover Image Uploader + Stem Console */}
            <div className="lg:col-span-5 space-y-5">
              <div className={`rounded-2xl border ${theme.border} ${theme.surface} p-5 sm:p-6 space-y-4`}>
                <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-[#3B82F6]" />
                  Cover Artwork Uploader
                </h3>

                <div className="flex items-center gap-4">
                  <div
                    className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-white/[0.1] flex items-center justify-center"
                    style={{
                      background: `linear-gradient(135deg, ${COVER_PRESETS[coverPresetIdx].gradient[0]}, ${COVER_PRESETS[coverPresetIdx].gradient[1]}, ${COVER_PRESETS[coverPresetIdx].gradient[2]})`,
                    }}
                  >
                    {coverImageUrl ? (
                      <img
                        src={coverImageUrl}
                        alt="Uploaded cover preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Music className="h-9 w-9 text-white/75" />
                    )}
                  </div>

                  <div className="flex-1 space-y-2.5">
                    <label className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#1F1F26] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#2A2A34] cursor-pointer">
                      <UploadCloud className="h-3.5 w-3.5 text-[#3B82F6]" />
                      <span>{coverImageUrl ? 'Change Cover Image' : 'Upload Cover Image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCoverImageFile}
                        className="hidden"
                      />
                    </label>

                    <div className="flex items-center gap-2">
                      {COVER_PRESETS.map((preset, idx) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => {
                            setCoverImageUrl('');
                            setCoverPresetIdx(idx);
                          }}
                          title={preset.name}
                          className={`h-7 w-7 rounded-lg transition-transform cursor-pointer ${
                            !coverImageUrl && coverPresetIdx === idx
                              ? 'scale-110 ring-2 ring-[#3B82F6]'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                          style={{
                            background: `linear-gradient(135deg, ${preset.gradient[0]}, ${preset.gradient[1]}, ${preset.gradient[2]})`,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className={`rounded-2xl border ${theme.border} ${theme.surface} p-5 sm:p-6 space-y-4`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                    <Sliders className="h-4 w-4 text-[#3B82F6]" />
                    Mastering & Stem Console
                  </h3>
                  <span className="rounded bg-[#3B82F6]/15 border border-[#3B82F6]/30 px-2 py-0.5 text-[10px] font-bold text-[#60A5FA]">
                    32-BIT FLOAT
                  </span>
                </div>

                {[
                  { label: 'Lead Vocals', value: vocalsLevel, setter: setVocalsLevel, icon: Mic2 },
                  { label: '808 & Bass', value: bassLevel, setter: setBassLevel, icon: Music },
                  { label: 'Drums & Snap', value: drumsLevel, setter: setDrumsLevel, icon: Wand2 },
                ].map((stem) => {
                  const Icon = stem.icon;
                  return (
                    <div key={stem.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="flex items-center gap-1.5 text-zinc-300">
                          <Icon className="h-3.5 w-3.5 text-[#3B82F6]" />
                          {stem.label}
                        </span>
                        <span className="font-mono-code text-white">{stem.value}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={stem.value}
                        onChange={(e) => stem.setter(Number(e.target.value))}
                        className="swar-range w-full h-1.5 rounded-full bg-white/15"
                      />
                    </div>
                  );
                })}

                <div className="border-t border-white/[0.07] pt-3 flex items-center justify-between text-xs">
                  <span className="text-zinc-300">Pitch Transpose</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPitchShift((p) => Math.max(-6, p - 1))}
                      className="rounded-lg border border-white/[0.1] bg-[#111114] px-2.5 py-1 font-bold hover:bg-[#1F1F26] cursor-pointer"
                    >
                      -1
                    </button>
                    <span className="font-mono-code font-bold text-[#60A5FA] w-10 text-center">
                      {pitchShift >= 0 ? `+${pitchShift}` : pitchShift} st
                    </span>
                    <button
                      type="button"
                      onClick={() => setPitchShift((p) => Math.min(6, p + 1))}
                      className="rounded-lg border border-white/[0.1] bg-[#111114] px-2.5 py-1 font-bold hover:bg-[#1F1F26] cursor-pointer"
                    >
                      +1
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Inline Multi-Language Lyrics Timing Editor */}
          <section className={`rounded-2xl border ${theme.border} ${theme.surface} p-5 sm:p-6 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                  <Languages className="h-5 w-5 text-[#3B82F6]" />
                  Inline Multi-Language Lyrics & Timing Editor
                </h3>
                <p className="text-xs text-zinc-400">
                  Fine-tune start/end timestamps, Original script, Hinglish phonetic guide, Hindi, and English lines
                </p>
              </div>

              <button
                type="button"
                onClick={addLyricLine}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#1F1F26] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#2A2A34] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-[#3B82F6]" />
                <span>Add Lyric Line</span>
              </button>
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {lyricsLines.map((line, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-white/[0.07] bg-[#111114] p-3.5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#3B82F6]/15 border border-[#3B82F6]/30 px-2 py-0.5 text-[10px] font-mono-code font-bold text-[#60A5FA]">
                        Line #{idx + 1}
                      </span>

                      <div className="flex items-center gap-1.5 text-xs">
                        <Clock className="h-3.5 w-3.5 text-zinc-500" />
                        <label className="text-[11px] text-zinc-500">Start(s)</label>
                        <input
                          type="number"
                          step={0.5}
                          min={0}
                          value={line.time}
                          onChange={(e) => updateLineField(idx, 'time', Number(e.target.value))}
                          className="w-16 rounded-lg border border-white/[0.08] bg-[#17171C] px-2 py-1 text-xs font-mono-code text-white"
                        />
                        <label className="text-[11px] text-zinc-500">End(s)</label>
                        <input
                          type="number"
                          step={0.5}
                          min={0.5}
                          value={line.endTime}
                          onChange={(e) => updateLineField(idx, 'endTime', Number(e.target.value))}
                          className="w-16 rounded-lg border border-white/[0.08] bg-[#17171C] px-2 py-1 text-xs font-mono-code text-white"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={line.cue ?? ''}
                        onChange={(e) => updateLineField(idx, 'cue', e.target.value)}
                        placeholder="Cue (e.g., Chorus)"
                        className="w-32 rounded-lg border border-white/[0.08] bg-[#17171C] px-2.5 py-1 text-[11px] text-white"
                      />
                      <button
                        type="button"
                        onClick={() => removeLyricLine(idx)}
                        aria-label="Delete lyric line"
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase text-zinc-500 mb-1">
                        Original Script
                      </label>
                      <input
                        type="text"
                        value={line.original}
                        onChange={(e) => updateLineField(idx, 'original', e.target.value)}
                        className="w-full rounded-xl border border-white/[0.08] bg-[#17171C] px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase text-zinc-500 mb-1">
                        Hinglish (Phonetic)
                      </label>
                      <input
                        type="text"
                        value={line.hinglish}
                        onChange={(e) => updateLineField(idx, 'hinglish', e.target.value)}
                        className="w-full rounded-xl border border-white/[0.08] bg-[#17171C] px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase text-zinc-500 mb-1">
                        Hindi (Meaning)
                      </label>
                      <input
                        type="text"
                        value={line.hindi}
                        onChange={(e) => updateLineField(idx, 'hindi', e.target.value)}
                        className="w-full rounded-xl border border-white/[0.08] bg-[#17171C] px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase text-zinc-500 mb-1">
                        English (Meaning)
                      </label>
                      <input
                        type="text"
                        value={line.english}
                        onChange={(e) => updateLineField(idx, 'english', e.target.value)}
                        className="w-full rounded-xl border border-white/[0.08] bg-[#17171C] px-3 py-2 text-xs text-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
              {publishedSuccess ? (
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Published to Discover & streaming with synced multi-language lyrics!</span>
                </div>
              ) : (
                <span className="text-xs text-zinc-400">
                  {lyricsLines.length} synced lyric lines ready to publish
                </span>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={isPublishing}
                  onClick={() => handlePublish(false)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#1F1F26] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#2A2A34] cursor-pointer disabled:opacity-60"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{isPublishing ? 'Uploading...' : 'Publish & Stream'}</span>
                </button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  disabled={isPublishing}
                  onClick={() => handlePublish(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] px-6 py-2.5 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{isPublishing ? 'Saving...' : 'Publish & Open Vibe Player'}</span>
                </motion.button>
              </div>
            </div>
          </section>
        </>
      )}

      {/* Tab 3: Open-Verse Duets Studio Workspace */}
      {activeTab === 'duets' && (
        <div className="space-y-6">
          <div className={`rounded-2xl border ${theme.border} ${theme.surface} p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
            <div>
              <h3 className="font-display text-xl font-bold text-white flex items-center gap-2">
                <Radio className="h-5 w-5 text-[#3B82F6]" />
                Open-Verse Duet Booth
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Record your own vocals over any backing track with a 3-2-1 countdown, live mic input meter, and Vocal vs. Beat `.wav` mixing.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsDuetStudioOpen(true)}
              className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
            >
              <Mic2 className="h-4 w-4" />
              <span>Launch Duet Recorder</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {savedDuets.map((duet) => {
              const track = tracks.find((t) => t.id === duet.trackId) ?? tracks[0];
              return (
                <div
                  key={duet.id}
                  className={`rounded-2xl border ${theme.border} ${theme.surface} p-4 flex items-center justify-between gap-4`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <CoverArt
                      src={track.coverUrl}
                      alt={track.title}
                      gradient={track.fallbackGradient}
                      className="h-14 w-14 shrink-0 rounded-xl"
                    />
                    <div className="min-w-0">
                      <span className="rounded bg-[#3B82F6]/15 px-2 py-0.5 text-[10px] font-bold text-[#60A5FA]">
                        {duet.harmonyScore}% Harmony Sync
                      </span>
                      <h4 className="font-display text-sm font-bold text-white truncate mt-1">
                        {track.title} (Duet)
                      </h4>
                      <p className="text-xs text-zinc-400 truncate">
                        {duet.partnerName} • {duet.vocalMix} • {formatTime(duet.durationSec)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playTrack(track);
                      setIsDuetStudioOpen(true);
                    }}
                    className="shrink-0 rounded-xl border border-white/[0.1] bg-[#1F1F26] px-3 py-2 text-xs font-bold text-white hover:bg-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Record Over
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 4: Vibe Skin Builder Workspace */}
      {activeTab === 'vibes' && (
        <div className="space-y-6">
          <div className={`rounded-2xl border ${theme.border} ${theme.surface} p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
            <div>
              <h3 className="font-display text-xl font-bold text-white flex items-center gap-2">
                <Paintbrush className="h-5 w-5 text-[#3B82F6]" />
                Vibe Skin Builder & Community Presets
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Open the centerpiece Vibe Stage to upload custom GIFs/images, tune blur/vignette, pick Web Audio visualizers, and publish skins.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsVibePlayerOpen(true)}
              className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>Open Vibe Skin Builder</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {songVibePresets.map((preset) => {
              const track = tracks.find((t) => t.id === preset.trackId) ?? tracks[0];
              return (
                <div
                  key={preset.id}
                  className={`rounded-2xl border ${theme.border} ${theme.surface} p-4 flex flex-col justify-between gap-4`}
                >
                  <div className="flex items-start gap-3">
                    <CoverArt
                      src={track.coverUrl}
                      alt={track.title}
                      gradient={track.fallbackGradient}
                      className="h-12 w-12 shrink-0 rounded-xl"
                    />
                    <div className="min-w-0">
                      <h4 className="font-display text-sm font-bold text-white truncate">
                        {preset.name}
                      </h4>
                      <p className="text-xs text-zinc-400 truncate">
                        For {track.title} • by {preset.creator}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] font-mono-code text-zinc-400">
                        <span className="rounded bg-[#111114] px-2 py-0.5">
                          {preset.config.visualizerStyle}
                        </span>
                        <span className="rounded bg-[#111114] px-2 py-0.5">
                          {preset.config.lyricTypography}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => toggleLikeVibePreset(preset.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        preset.likedByMe
                          ? 'border-[#3B82F6]/40 bg-[#3B82F6]/15 text-[#60A5FA]'
                          : 'border-white/[0.08] bg-[#111114] text-zinc-400 hover:text-white'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      <span>{preset.likes}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playTrack(track);
                        applySongVibePreset(preset);
                        setIsVibePlayerOpen(true);
                      }}
                      className="rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                    >
                      Apply & Preview
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
