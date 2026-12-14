import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import {
  CustomRingtone,
  LyricLanguageMode,
  LyricLine,
  Playlist,
  SavedDuet,
  SongVibePreset,
  Track,
  VibeConfig,
} from '../types/music';
import type { CuratedBlockbusterPlaylist } from '../data/curatedCatalog';
import {
  DEFAULT_VIBE_CONFIG,
  INITIAL_PLAYLISTS,
  INITIAL_RINGTONES,
  INITIAL_SAVED_DUETS,
  INITIAL_SONG_VIBE_PRESETS,
  INITIAL_TRACKS,
} from '../data/mockData';
import { useAuth } from './AuthContext';
import { extractDominantColors } from '../utils/colorExtract';
import {
  enrichTrackWithItunesMetadata,
  fetchSyncedLyrics,
  getTrendingTracks,
} from '../services/musicCatalogService';
import {
  fetchPlaylistsFromFirestore,
  fetchSongsFromFirestore,
  fetchVibeSkinsFromFirestore,
  savePlaylistToFirestore,
  saveSongToFirestore,
  saveVibeSkinToFirestore,
  syncUserLikesToFirestore,
  toggleVibeSkinLikeInFirestore,
} from '../firebase/firestoreService';

interface YTPlayerInstance {
  loadVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        elementId: string,
        options: {
          height?: string | number;
          width?: string | number;
          videoId?: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: () => void;
            onStateChange?: (event: { data: number }) => void;
            onError?: () => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

type RepeatMode = 'off' | 'all' | 'one';

interface AudioContextValue {
  tracks: Track[];
  currentTrack: Track;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  isKaraokeOpen: boolean;
  isVibePlayerOpen: boolean;
  isRingtoneClipperOpen: boolean;
  isDuetStudioOpen: boolean;
  karaokeVocalReduction: boolean;
  lyricLanguageMode: LyricLanguageMode;
  usingFallbackAudio: boolean;
  isCatalogLoading: boolean;
  catalogError: string | null;
  lyricsLoading: boolean;
  analyserNode: AnalyserNode | null;
  coverColors: [string, string];
  currentVibeConfig: VibeConfig;
  songVibePresets: SongVibePreset[];
  likedTrackIds: string[];
  followedSingerIds: string[];
  followedBandIds: string[];
  playlists: Playlist[];
  savedDuets: SavedDuet[];
  ringtones: CustomRingtone[];
  activeDetailPlaylist: CuratedBlockbusterPlaylist | null;
  openDetailPlaylist: (playlist: CuratedBlockbusterPlaylist) => void;
  closeDetailPlaylist: () => void;
  setKaraokeVocalReduction: (enabled: boolean) => void;
  playTrack: (track: Track, openKaraoke?: boolean) => void;
  playExternalTrack: (track: Track, openVibeStage?: boolean) => void;
  playPlaylistQueue: (playlistTracks: Track[], startIndex?: number, openVibeStage?: boolean) => void;
  togglePlay: () => void;
  seekTo: (time: number) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setIsKaraokeOpen: (open: boolean) => void;
  setIsVibePlayerOpen: (open: boolean) => void;
  setIsRingtoneClipperOpen: (open: boolean) => void;
  setIsDuetStudioOpen: (open: boolean) => void;
  toggleKaraokeVocalReduction: () => void;
  setLyricLanguageMode: (mode: LyricLanguageMode) => void;
  refreshTrendingCatalog: () => Promise<void>;
  updateVibeConfig: (trackId: string, partial: Partial<VibeConfig>) => void;
  publishSongVibePreset: (trackId: string, name: string, creator?: string) => SongVibePreset;
  toggleLikeVibePreset: (presetId: string) => void;
  applySongVibePreset: (preset: SongVibePreset) => void;
  getAudioFrequencyData: (target: Uint8Array<ArrayBuffer>) => void;
  getAudioTimeDomainData: (target: Uint8Array<ArrayBuffer>) => void;
  toggleLikeTrack: (trackId: string) => void;
  toggleFollowSinger: (singerId: string) => void;
  toggleFollowBand: (bandId: string) => void;
  createPlaylist: (title: string, description: string, mood: string, initialTrackId?: string) => void;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  saveDuet: (duet: Omit<SavedDuet, 'id' | 'recordedAt'>) => void;
  createRingtone: (ringtone: Omit<CustomRingtone, 'id'>) => void;
  setActiveRingtone: (id: string) => void;
  publishTrack: (track: Track) => void;
}

const AudioPlayerContext = createContext<AudioContextValue | undefined>(undefined);

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [tracks, setTracks] = useState<Track[]>(INITIAL_TRACKS);
  const [currentTrackId, setCurrentTrackId] = useState<string>(INITIAL_TRACKS[0].id);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(INITIAL_TRACKS[0].duration);
  const [volume, setVolumeState] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [isKaraokeOpen, setIsKaraokeOpen] = useState<boolean>(false);
  const [isVibePlayerOpen, setIsVibePlayerOpen] = useState<boolean>(false);
  const [isRingtoneClipperOpen, setIsRingtoneClipperOpen] = useState<boolean>(false);
  const [isDuetStudioOpen, setIsDuetStudioOpen] = useState<boolean>(false);
  const [karaokeVocalReduction, setKaraokeVocalReduction] = useState<boolean>(false);
  const [lyricLanguageMode, setLyricLanguageMode] = useState<LyricLanguageMode>('original');
  const [activeDetailPlaylist, setActiveDetailPlaylist] =
    useState<CuratedBlockbusterPlaylist | null>(null);
  const [usingFallbackAudio, setUsingFallbackAudio] = useState<boolean>(false);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  const [songVibePresets, setSongVibePresets] = useState<SongVibePreset[]>(
    INITIAL_SONG_VIBE_PRESETS
  );
  const [vibeConfigsByTrack, setVibeConfigsByTrack] = useState<Record<string, VibeConfig>>(() => {
    const initial: Record<string, VibeConfig> = {};
    for (const preset of INITIAL_SONG_VIBE_PRESETS) {
      if (!initial[preset.trackId]) {
        initial[preset.trackId] = { ...preset.config };
      }
    }
    return initial;
  });

  const [likedTrackIds, setLikedTrackIds] = useState<string[]>([
    'track-punjabi-synth',
    'track-indie-hindi',
    'track-lofi-chill',
  ]);
  const [followedSingerIds, setFollowedSingerIds] = useState<string[]>([
    'singer-diljit-nova',
    'singer-kehlani-rae',
  ]);
  const [followedBandIds, setFollowedBandIds] = useState<string[]>([
    'band-crimson-voltage',
  ]);
  const [playlists, setPlaylists] = useState<Playlist[]>(INITIAL_PLAYLISTS);
  const [savedDuets, setSavedDuets] = useState<SavedDuet[]>(INITIAL_SAVED_DUETS);
  const [ringtones, setRingtones] = useState<CustomRingtone[]>(INITIAL_RINGTONES);

  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const localAudioRef = useRef<HTMLAudioElement | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const webAudioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaSourceConnectedRef = useRef<boolean>(false);
  const dryGainRef = useRef<GainNode | null>(null);
  const karaokeWetGainRef = useRef<GainNode | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef<boolean>(false);
  const ytPollTimerRef = useRef<number | null>(null);
  const [ytFallbackActive, setYtFallbackActive] = useState<boolean>(false);
  const [coverColors, setCoverColors] = useState<[string, string]>(['#3B82F6', '#1D4ED8']);
  const [isCatalogLoading, setIsCatalogLoading] = useState<boolean>(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState<boolean>(false);
  const fetchedLyricsIdsRef = useRef<Set<string>>(new Set());
  const enrichedMetadataIdsRef = useRef<Set<string>>(new Set());

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) ?? tracks[0],
    [tracks, currentTrackId]
  );

  // Dynamically extract dominant colors from the playing track's cover art
  useEffect(() => {
    let active = true;
    extractDominantColors(currentTrack.coverUrl, currentTrack.fallbackGradient).then((cols) => {
      if (active) setCoverColors(cols);
    });
    return () => {
      active = false;
    };
  }, [currentTrack.id, currentTrack.coverUrl, currentTrack.fallbackGradient]);

  const currentVibeConfig = useMemo(
    () => vibeConfigsByTrack[currentTrack.id] ?? DEFAULT_VIBE_CONFIG,
    [vibeConfigsByTrack, currentTrack.id]
  );

  const isLocalSourceUrl = useCallback((sourceUrl: string) => {
    if (!sourceUrl) return false;
    return (
      sourceUrl.startsWith('blob:') ||
      sourceUrl.startsWith('data:') ||
      sourceUrl.startsWith(window.location.origin) ||
      sourceUrl.includes('/v1/tracks/')
    );
  }, []);

  const getActiveHtmlAudio = useCallback(
    (sourceUrl: string) =>
      isLocalSourceUrl(sourceUrl) ? localAudioRef.current : remoteAudioRef.current,
    [isLocalSourceUrl]
  );

  const ensureWebAudioAnalyser = useCallback(
    (sourceUrl: string) => {
      const AudioCtx = window.AudioContext;
      if (!AudioCtx) return;

      if (!webAudioCtxRef.current) {
        webAudioCtxRef.current = new AudioCtx();
      }
      const ctx = webAudioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      if (!analyserRef.current) {
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.82;
        analyserRef.current = analyser;
        setAnalyserNode(analyser);
      }

      if (isLocalSourceUrl(sourceUrl) && localAudioRef.current && !mediaSourceConnectedRef.current) {
        try {
          const src = ctx.createMediaElementSource(localAudioRef.current);

        // Dry path
        const dryGain = ctx.createGain();
        dryGain.gain.value = karaokeVocalReduction ? 0 : 1;
        dryGainRef.current = dryGain;
        src.connect(dryGain);
        dryGain.connect(analyserRef.current);

        // Karaoke Vocal Reduction DSP path:
        // 1) Stereo center-channel phase cancellation (L - R and R - L)
        const splitter = ctx.createChannelSplitter(2);
        const merger = ctx.createChannelMerger(2);
        const invertR = ctx.createGain();
        invertR.gain.value = -1;
        const invertL = ctx.createGain();
        invertL.gain.value = -1;

        src.connect(splitter);
        // Left side channel = L - R
        splitter.connect(merger, 0, 0);
        splitter.connect(invertR, 1);
        invertR.connect(merger, 0, 0);

        // Right side channel = R - L
        splitter.connect(merger, 1, 1);
        splitter.connect(invertL, 0);
        invertL.connect(merger, 0, 1);

        // 2) BiquadFilterNode vocal-band suppression + instrumental bass/air boost
        const vocalNotchFilter = ctx.createBiquadFilter();
        vocalNotchFilter.type = 'peaking';
        vocalNotchFilter.frequency.value = 1400;
        vocalNotchFilter.Q.value = 0.85;
        vocalNotchFilter.gain.value = -14;

        const instrumentalBassBoost = ctx.createBiquadFilter();
        instrumentalBassBoost.type = 'lowshelf';
        instrumentalBassBoost.frequency.value = 160;
        instrumentalBassBoost.gain.value = 6.5;

        const instrumentalAirBoost = ctx.createBiquadFilter();
        instrumentalAirBoost.type = 'highshelf';
        instrumentalAirBoost.frequency.value = 8500;
        instrumentalAirBoost.gain.value = 3.5;

        const karaokeWetGain = ctx.createGain();
        karaokeWetGain.gain.value = karaokeVocalReduction ? 1.15 : 0;
        karaokeWetGainRef.current = karaokeWetGain;

        merger.connect(vocalNotchFilter);
        vocalNotchFilter.connect(instrumentalBassBoost);
        instrumentalBassBoost.connect(instrumentalAirBoost);
        instrumentalAirBoost.connect(karaokeWetGain);
        karaokeWetGain.connect(analyserRef.current);

        analyserRef.current.connect(ctx.destination);
        mediaSourceConnectedRef.current = true;
      } catch {
        mediaSourceConnectedRef.current = false;
      }
    }
  }, [karaokeVocalReduction, isLocalSourceUrl]);

  // Smoothly crossfade dry vs. karaoke vocal-reduction DSP path
  useEffect(() => {
    const ctx = webAudioCtxRef.current;
    if (ctx && dryGainRef.current && karaokeWetGainRef.current) {
      const now = ctx.currentTime;
      dryGainRef.current.gain.setTargetAtTime(karaokeVocalReduction ? 0 : 1, now, 0.04);
      karaokeWetGainRef.current.gain.setTargetAtTime(karaokeVocalReduction ? 1.15 : 0, now, 0.04);
    }
  }, [karaokeVocalReduction]);

  const toggleKaraokeVocalReduction = useCallback(() => {
    setKaraokeVocalReduction((prev) => !prev);
  }, []);

  // Initialize dedicated remote & local-DSP HTMLAudioElements
  useEffect(() => {
    const remoteAudio = new Audio();
    remoteAudio.preload = 'metadata';
    remoteAudioRef.current = remoteAudio;

    const localAudio = new Audio();
    localAudio.crossOrigin = 'anonymous';
    localAudio.preload = 'metadata';
    localAudioRef.current = localAudio;

    return () => {
      remoteAudio.pause();
      remoteAudio.src = '';
      localAudio.pause();
      localAudio.src = '';
    };
  }, []);

  const stopFallbackTimer = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const nextTrack = useCallback(() => {
    setTracks((latestTracks) => {
      const idx = latestTracks.findIndex((t) => t.id === currentTrackId);
      let nextIdx = (idx + 1) % latestTracks.length;
      if (isShuffle && latestTracks.length > 1) {
        do {
          nextIdx = Math.floor(Math.random() * latestTracks.length);
        } while (nextIdx === idx);
      }
      const next = latestTracks[nextIdx];
      if (next) {
        setCurrentTrackId(next.id);
        setCurrentTime(0);
        setDuration(next.duration);
        setIsPlaying(true);
      }
      return latestTracks;
    });
  }, [currentTrackId, isShuffle]);

  const prevTrack = useCallback(() => {
    if (currentTime > 4) {
      setCurrentTime(0);
      const activeAudio = getActiveHtmlAudio(currentTrack.audioUrl);
      if (activeAudio && !usingFallbackAudio) {
        activeAudio.currentTime = 0;
      }
      return;
    }
    const idx = tracks.findIndex((t) => t.id === currentTrackId);
    const prevIdx = (idx - 1 + tracks.length) % tracks.length;
    const prev = tracks[prevIdx];
    if (prev) {
      setCurrentTrackId(prev.id);
      setCurrentTime(0);
      setDuration(prev.duration);
      setIsPlaying(true);
    }
  }, [currentTime, currentTrackId, currentTrack.audioUrl, getActiveHtmlAudio, tracks, usingFallbackAudio]);

  // Wire audio element events across both remote & local elements
  useEffect(() => {
    const remoteAudio = remoteAudioRef.current;
    const localAudio = localAudioRef.current;
    if (!remoteAudio || !localAudio) return;

    const attach = (audioEl: HTMLAudioElement, expectsLocal: boolean) => {
      const handleTimeUpdate = () => {
        if (!usingFallbackAudio && isLocalSourceUrl(currentTrack.audioUrl) === expectsLocal) {
          setCurrentTime(audioEl.currentTime);
        }
      };
      const handleLoadedMetadata = () => {
        if (
          isLocalSourceUrl(currentTrack.audioUrl) === expectsLocal &&
          Number.isFinite(audioEl.duration) &&
          audioEl.duration > 0
        ) {
          setDuration(audioEl.duration);
        }
      };
      const handleEnded = () => {
        if (isLocalSourceUrl(currentTrack.audioUrl) !== expectsLocal) return;
        if (repeatMode === 'one') {
          audioEl.currentTime = 0;
          audioEl.play().catch(() => {});
        } else if (repeatMode === 'all' || isShuffle) {
          nextTrack();
        } else {
          setIsPlaying(false);
        }
      };
      const handleError = () => {
        if (isLocalSourceUrl(currentTrack.audioUrl) === expectsLocal) {
          setUsingFallbackAudio(true);
        }
      };

      audioEl.addEventListener('timeupdate', handleTimeUpdate);
      audioEl.addEventListener('loadedmetadata', handleLoadedMetadata);
      audioEl.addEventListener('ended', handleEnded);
      audioEl.addEventListener('error', handleError);

      return () => {
        audioEl.removeEventListener('timeupdate', handleTimeUpdate);
        audioEl.removeEventListener('loadedmetadata', handleLoadedMetadata);
        audioEl.removeEventListener('ended', handleEnded);
        audioEl.removeEventListener('error', handleError);
      };
    };

    const detachRemote = attach(remoteAudio, false);
    const detachLocal = attach(localAudio, true);

    return () => {
      detachRemote();
      detachLocal();
    };
  }, [repeatMode, isShuffle, nextTrack, usingFallbackAudio, currentTrack.audioUrl, isLocalSourceUrl]);

  // Hydrate community songs, vibeSkins, and playlists from Firestore when configured
  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      const [remoteSongs, remoteSkins, remotePlaylists] = await Promise.all([
        fetchSongsFromFirestore(),
        fetchVibeSkinsFromFirestore(),
        fetchPlaylistsFromFirestore(),
      ]);
      if (!active) return;

      if (remoteSongs.length > 0) {
        const normalizedSongs: Track[] = remoteSongs.map((s) => ({
          ...s,
          moodTags: Array.isArray(s.moodTags) ? s.moodTags : ['Community'],
          fallbackGradient:
            Array.isArray(s.fallbackGradient) && s.fallbackGradient.length >= 2
              ? s.fallbackGradient
              : ['#22d3ee', '#7209b7', '#090414'],
          lyrics: Array.isArray(s.lyrics) ? s.lyrics : [],
        }));
        setTracks((prev) => {
          const seen = new Set(normalizedSongs.map((s) => s.id));
          return [...normalizedSongs, ...prev.filter((p) => !seen.has(p.id))];
        });
      }
      if (remoteSkins.length > 0) {
        const normalizedSkins: SongVibePreset[] = remoteSkins.map((sk) => ({
          ...sk,
          config: sk.config ? { ...DEFAULT_VIBE_CONFIG, ...sk.config } : { ...DEFAULT_VIBE_CONFIG },
        }));
        setSongVibePresets((prev) => {
          const seen = new Set(normalizedSkins.map((s) => s.id));
          return [...normalizedSkins, ...prev.filter((p) => !seen.has(p.id))];
        });
      }
      if (remotePlaylists.length > 0) {
        const normalizedPlaylists: Playlist[] = remotePlaylists.map((pl) => ({
          ...pl,
          trackIds: Array.isArray(pl.trackIds) ? pl.trackIds : [],
          coverGradient:
            Array.isArray(pl.coverGradient) && pl.coverGradient.length >= 3
              ? pl.coverGradient
              : ['#22d3ee', '#ec4899', '#1e1b4b'],
        }));
        setPlaylists((prev) => {
          const seen = new Set(normalizedPlaylists.map((p) => p.id));
          return [...normalizedPlaylists, ...prev.filter((p) => !seen.has(p.id))];
        });
      }
    };
    hydrate();
    return () => {
      active = false;
    };
  }, []);

  // Load live Audius trending full-length tracks on launch
  const refreshTrendingCatalog = useCallback(async () => {
    setIsCatalogLoading(true);
    setCatalogError(null);
    try {
      const audiusTracks = await getTrendingTracks(20);
      if (audiusTracks.length > 0) {
        setTracks((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          const fresh = audiusTracks.filter((t) => !seen.has(t.id));
          return [...prev, ...fresh];
        });
      }
    } catch (err: unknown) {
      setCatalogError(
        err instanceof Error ? err.message : 'Unable to reach Audius discovery node.'
      );
    } finally {
      setIsCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshTrendingCatalog();
  }, [refreshTrendingCatalog]);

  // Automatically fetch LRCLIB synced .LRC lyrics when playing a track without lyrics
  useEffect(() => {
    if (
      currentTrack.lyrics.length > 0 ||
      fetchedLyricsIdsRef.current.has(currentTrack.id)
    ) {
      return;
    }

    let active = true;
    fetchedLyricsIdsRef.current.add(currentTrack.id);
    setLyricsLoading(true);

    fetchSyncedLyrics(currentTrack.title, currentTrack.artistName, currentTrack.duration)
      .then((lrcLines) => {
        if (!active) return;
        const resolvedLines: LyricLine[] =
          lrcLines.length > 0
            ? lrcLines
            : [
                {
                  time: 0,
                  endTime: Math.max(20, currentTrack.duration),
                  original: `${currentTrack.title} — ${currentTrack.artistName}`,
                  hinglish: `${currentTrack.title} — ${currentTrack.artistName}`,
                  hindi: `${currentTrack.title} — ${currentTrack.artistName}`,
                  english: 'Instrumental / No synced .LRC lyrics found on LRCLIB',
                  cue: 'Live Audio Stream',
                },
              ];

        setTracks((prev) =>
          prev.map((t) =>
            t.id === currentTrack.id
              ? {
                  ...t,
                  lyrics: resolvedLines,
                  lyricsSource: lrcLines.length > 0 ? 'lrclib' : t.lyricsSource,
                }
              : t
          )
        );
      })
      .finally(() => {
        if (active) setLyricsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [currentTrack.id, currentTrack.title, currentTrack.artistName, currentTrack.duration, currentTrack.lyrics.length]);

  // Automatically enrich curated tracks with live region-aware iTunes 600x600 artwork & duration
  useEffect(() => {
    if (
      !currentTrack.id.startsWith('curated-') ||
      enrichedMetadataIdsRef.current.has(currentTrack.id)
    ) {
      return;
    }

    let active = true;
    enrichedMetadataIdsRef.current.add(currentTrack.id);
    const region = currentTrack.moodTags.includes('Top India') ? 'IN' : 'US';

    enrichTrackWithItunesMetadata(currentTrack.title, currentTrack.artistName, region).then(
      (meta) => {
        if (!active || !meta) return;
        setTracks((prev) =>
          prev.map((t) =>
            t.id === currentTrack.id
              ? {
                  ...t,
                  coverUrl: meta.coverUrl || t.coverUrl,
                  collectionName: meta.collectionName || t.collectionName,
                  audioUrl: t.audioUrl || meta.previewUrl || '',
                }
              : t
          )
        );
      }
    );

    return () => {
      active = false;
    };
  }, [currentTrack.id, currentTrack.title, currentTrack.artistName, currentTrack.moodTags]);

  // Load YouTube IFrame API lazily when an external YouTube track is active
  const ensureYouTubePlayer = useCallback(
    (videoId: string) => {
      const initInstance = () => {
        if (!window.YT?.Player) return;
        if (ytPlayerRef.current) {
          if (ytReadyRef.current) {
            ytPlayerRef.current.loadVideoById(videoId);
          }
          return;
        }
        ytPlayerRef.current = new window.YT.Player('swar-yt-iframe-host', {
          height: '1',
          width: '1',
          videoId,
          playerVars: {
            autoplay: 1,
            controls: 0,
            playsinline: 1,
            rel: 0,
          },
          events: {
            onReady: () => {
              ytReadyRef.current = true;
              setYtFallbackActive(false);
              if (ytPlayerRef.current) {
                ytPlayerRef.current.setVolume(isMuted ? 0 : Math.round(volume * 100));
                ytPlayerRef.current.playVideo();
              }
            },
            onStateChange: (event) => {
              if (event.data === window.YT?.PlayerState?.ENDED) {
                if (repeatMode === 'one') {
                  ytPlayerRef.current?.seekTo(0, true);
                  ytPlayerRef.current?.playVideo();
                } else if (repeatMode === 'all' || isShuffle) {
                  nextTrack();
                } else {
                  setIsPlaying(false);
                }
              }
            },
            onError: () => {
              setYtFallbackActive(true);
            },
          },
        });
      };

      if (window.YT?.Player) {
        initInstance();
        return;
      }

      const existingScript = document.getElementById('swar-yt-iframe-script');
      if (!existingScript) {
        const tag = document.createElement('script');
        tag.id = 'swar-yt-iframe-script';
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.onerror = () => setYtFallbackActive(true);
        document.head.appendChild(tag);
      }

      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevCallback?.();
        initInstance();
      };

      window.setTimeout(() => {
        if (!ytReadyRef.current) {
          setYtFallbackActive(true);
        }
      }, 4500);
    },
    [isMuted, volume, repeatMode, isShuffle, nextTrack]
  );

  // Load track source when currentTrack changes
  useEffect(() => {
    const remoteAudio = remoteAudioRef.current;
    const localAudio = localAudioRef.current;
    setUsingFallbackAudio(false);
    setYtFallbackActive(false);
    setCurrentTime(0);
    setDuration(currentTrack.duration);

    if (currentTrack.youtubeVideoId) {
      remoteAudio?.pause();
      localAudio?.pause();
      if (isPlaying) {
        ensureYouTubePlayer(currentTrack.youtubeVideoId);
      }
      return;
    }

    if (ytReadyRef.current && ytPlayerRef.current) {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch {
        // Ignore
      }
    }

    const useLocal = isLocalSourceUrl(currentTrack.audioUrl);
    const activeAudio = useLocal ? localAudio : remoteAudio;
    const inactiveAudio = useLocal ? remoteAudio : localAudio;
    inactiveAudio?.pause();

    if (!activeAudio) return;
    activeAudio.src = currentTrack.audioUrl;
    activeAudio.volume = isMuted ? 0 : volume;
    activeAudio.load();

    if (isPlaying) {
      activeAudio.play().catch(() => {
        setUsingFallbackAudio(true);
      });
    }
  }, [currentTrack.id, currentTrack.audioUrl, currentTrack.youtubeVideoId, isLocalSourceUrl]);

  // Sync play/pause state (Remote HTML5 Audio OR Local WebAudio DSP OR Hidden YouTube IFrame Player)
  useEffect(() => {
    const activeAudio = getActiveHtmlAudio(currentTrack.audioUrl);
    stopFallbackTimer();
    if (ytPollTimerRef.current !== null) {
      window.clearInterval(ytPollTimerRef.current);
      ytPollTimerRef.current = null;
    }

    if (currentTrack.youtubeVideoId) {
      remoteAudioRef.current?.pause();
      localAudioRef.current?.pause();
      if (isPlaying) {
        ensureYouTubePlayer(currentTrack.youtubeVideoId);
        if (ytReadyRef.current && ytPlayerRef.current && !ytFallbackActive) {
          try {
            ytPlayerRef.current.playVideo();
          } catch {
            setYtFallbackActive(true);
          }
          ytPollTimerRef.current = window.setInterval(() => {
            if (!ytPlayerRef.current) return;
            try {
              const ct = ytPlayerRef.current.getCurrentTime();
              const dur = ytPlayerRef.current.getDuration();
              if (Number.isFinite(ct)) setCurrentTime(ct);
              if (Number.isFinite(dur) && dur > 0) setDuration(dur);
            } catch {
              // Ignore transient player polling error
            }
          }, 250);
        } else {
          fallbackTimerRef.current = window.setInterval(() => {
            setCurrentTime((prev) => {
              if (prev + 0.25 >= duration) {
                if (repeatMode === 'one') return 0;
                window.setTimeout(() => nextTrack(), 0);
                return 0;
              }
              return prev + 0.25;
            });
          }, 250);
        }
      } else if (ytReadyRef.current && ytPlayerRef.current) {
        try {
          ytPlayerRef.current.pauseVideo();
        } catch {
          // Ignore
        }
      }
      return () => {
        stopFallbackTimer();
        if (ytPollTimerRef.current !== null) {
          window.clearInterval(ytPollTimerRef.current);
          ytPollTimerRef.current = null;
        }
      };
    }

    if (isPlaying) {
      ensureWebAudioAnalyser(currentTrack.audioUrl);
      if (usingFallbackAudio) {
        fallbackTimerRef.current = window.setInterval(() => {
          setCurrentTime((prev) => {
            if (prev + 0.25 >= duration) {
              if (repeatMode === 'one') return 0;
              window.setTimeout(() => nextTrack(), 0);
              return 0;
            }
            return prev + 0.25;
          });
        }, 250);
      } else if (activeAudio) {
        activeAudio.play().catch(() => {
          setUsingFallbackAudio(true);
        });
      }
    } else if (activeAudio) {
      activeAudio.pause();
    }

    return () => stopFallbackTimer();
  }, [
    isPlaying,
    usingFallbackAudio,
    ytFallbackActive,
    duration,
    repeatMode,
    nextTrack,
    stopFallbackTimer,
    ensureWebAudioAnalyser,
    ensureYouTubePlayer,
    getActiveHtmlAudio,
    currentTrack.audioUrl,
    currentTrack.youtubeVideoId,
  ]);

  // Sync volume & mute across HTML5 Audio & YouTube IFrame Player
  useEffect(() => {
    const vol = isMuted ? 0 : volume;
    if (remoteAudioRef.current) remoteAudioRef.current.volume = vol;
    if (localAudioRef.current) localAudioRef.current.volume = vol;
    if (ytReadyRef.current && ytPlayerRef.current) {
      try {
        if (isMuted) ytPlayerRef.current.mute();
        else {
          ytPlayerRef.current.unMute();
          ytPlayerRef.current.setVolume(Math.round(volume * 100));
        }
      } catch {
        // Ignore
      }
    }
  }, [volume, isMuted]);

  const playTrack = useCallback(
    (track: Track, openKaraoke = false) => {
      if (track.id === currentTrackId) {
        setIsPlaying((prev) => (openKaraoke ? true : !prev));
      } else {
        setCurrentTrackId(track.id);
        setCurrentTime(0);
        setDuration(track.duration);
        setIsPlaying(true);
      }
      if (openKaraoke) {
        setIsKaraokeOpen(true);
      }
    },
    [currentTrackId]
  );

  const playExternalTrack = useCallback((track: Track, openVibeStage = true) => {
    setTracks((prev) => {
      if (prev.some((t) => t.id === track.id)) return prev;
      return [track, ...prev];
    });
    setCurrentTrackId(track.id);
    setCurrentTime(0);
    setDuration(track.duration);
    setIsPlaying(true);
    if (openVibeStage) {
      setIsVibePlayerOpen(true);
    }
  }, []);

  const openDetailPlaylist = useCallback((playlist: CuratedBlockbusterPlaylist) => {
    setActiveDetailPlaylist(playlist);
  }, []);

  const closeDetailPlaylist = useCallback(() => {
    setActiveDetailPlaylist(null);
  }, []);

  const playPlaylistQueue = useCallback(
    (playlistTracks: Track[], startIndex = 0, openVibeStage = false) => {
      if (!playlistTracks.length) return;
      const target = playlistTracks[startIndex] ?? playlistTracks[0];
      setTracks((prev) => {
        const incomingIds = new Set(playlistTracks.map((t) => t.id));
        return [...playlistTracks, ...prev.filter((t) => !incomingIds.has(t.id))];
      });
      setCurrentTrackId(target.id);
      setCurrentTime(0);
      setDuration(target.duration);
      setIsPlaying(true);
      if (openVibeStage) {
        setIsVibePlayerOpen(true);
      }
    },
    []
  );

  const togglePlay = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  const seekTo = useCallback(
    (time: number) => {
      const clamped = Math.max(0, Math.min(time, duration));
      setCurrentTime(clamped);
      if (currentTrack.youtubeVideoId && ytReadyRef.current && ytPlayerRef.current) {
        try {
          ytPlayerRef.current.seekTo(clamped, true);
        } catch {
          // Ignore
        }
        return;
      }
      const activeAudio = getActiveHtmlAudio(currentTrack.audioUrl);
      if (activeAudio && !usingFallbackAudio) {
        activeAudio.currentTime = clamped;
      }
    },
    [duration, usingFallbackAudio, currentTrack.youtubeVideoId, currentTrack.audioUrl, getActiveHtmlAudio]
  );

  const setVolume = useCallback((vol: number) => {
    setVolumeState(Math.max(0, Math.min(1, vol)));
    if (vol > 0) setIsMuted(false);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const toggleShuffle = useCallback(() => {
    setIsShuffle((prev) => !prev);
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const toggleLikeTrack = useCallback(
    (trackId: string) => {
      setLikedTrackIds((prev) => {
        const next = prev.includes(trackId)
          ? prev.filter((id) => id !== trackId)
          : [...prev, trackId];
        if (user?.uid) {
          syncUserLikesToFirestore(user.uid, next).catch(() => {});
        }
        return next;
      });
    },
    [user?.uid]
  );

  const toggleFollowSinger = useCallback((singerId: string) => {
    setFollowedSingerIds((prev) =>
      prev.includes(singerId) ? prev.filter((id) => id !== singerId) : [...prev, singerId]
    );
  }, []);

  const toggleFollowBand = useCallback((bandId: string) => {
    setFollowedBandIds((prev) =>
      prev.includes(bandId) ? prev.filter((id) => id !== bandId) : [...prev, bandId]
    );
  }, []);

  const createPlaylist = useCallback(
    (title: string, description: string, mood: string, initialTrackId?: string) => {
      const gradients: [string, string, string][] = [
        ['#22d3ee', '#ec4899', '#1e1b4b'],
        ['#f59e0b', '#fb7185', '#312e81'],
        ['#a855f7', '#6366f1', '#09090b'],
        ['#10b981', '#0ea5e9', '#0f172a'],
      ];
      const pick = gradients[playlists.length % gradients.length];
      const newPl: Playlist = {
        id: `pl-${Date.now()}`,
        title: title.trim() || 'Untitled Mix',
        description: description.trim() || 'Custom user-curated SWAR session.',
        curator: 'You',
        mood: mood || 'Custom Vibe',
        coverGradient: pick,
        trackIds: initialTrackId ? [initialTrackId] : [],
        isUserCreated: true,
      };
      setPlaylists((prev) => [newPl, ...prev]);
      savePlaylistToFirestore(newPl, user?.uid).catch(() => {});
    },
    [playlists.length, user?.uid]
  );

  const addTrackToPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id === playlistId && !pl.trackIds.includes(trackId)) {
            const updated = { ...pl, trackIds: [...pl.trackIds, trackId] };
            savePlaylistToFirestore(updated, user?.uid).catch(() => {});
            return updated;
          }
          return pl;
        })
      );
    },
    [user?.uid]
  );

  const removeTrackFromPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id === playlistId) {
            const updated = { ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) };
            savePlaylistToFirestore(updated, user?.uid).catch(() => {});
            return updated;
          }
          return pl;
        })
      );
    },
    [user?.uid]
  );

  const saveDuet = useCallback((duet: Omit<SavedDuet, 'id' | 'recordedAt'>) => {
    const newDuet: SavedDuet = {
      ...duet,
      id: `duet-${Date.now()}`,
      recordedAt: 'Just now',
    };
    setSavedDuets((prev) => [newDuet, ...prev]);
  }, []);

  const createRingtone = useCallback((ringtone: Omit<CustomRingtone, 'id'>) => {
    const newRingtone: CustomRingtone = {
      ...ringtone,
      id: `ring-${Date.now()}`,
    };
    setRingtones((prev) => [
      newRingtone,
      ...prev.map((r) => (newRingtone.isActive ? { ...r, isActive: false } : r)),
    ]);
  }, []);

  const setActiveRingtone = useCallback((id: string) => {
    setRingtones((prev) => prev.map((r) => ({ ...r, isActive: r.id === id })));
  }, []);

  const publishTrack = useCallback(
    (track: Track) => {
      setTracks((prev) => [track, ...prev]);
      setCurrentTrackId(track.id);
      setCurrentTime(0);
      setDuration(track.duration);
      setIsPlaying(true);
      saveSongToFirestore(track, user?.uid).catch(() => {});
    },
    [user?.uid]
  );

  const updateVibeConfig = useCallback((trackId: string, partial: Partial<VibeConfig>) => {
    setVibeConfigsByTrack((prev) => ({
      ...prev,
      [trackId]: {
        ...(prev[trackId] ?? DEFAULT_VIBE_CONFIG),
        ...partial,
      },
    }));
  }, []);

  const publishSongVibePreset = useCallback(
    (trackId: string, name: string, creator?: string): SongVibePreset => {
      const config = vibeConfigsByTrack[trackId] ?? DEFAULT_VIBE_CONFIG;
      const authorLabel = creator || (user?.displayName ? `@${user.displayName.replace(/\s+/g, '').toLowerCase()}` : '@you');
      const newPreset: SongVibePreset = {
        id: `vibe-${Date.now()}`,
        trackId,
        name: name.trim() || 'Custom Vibe Skin',
        creator: authorLabel,
        likes: 1,
        likedByMe: true,
        createdAt: 'Just now',
        config: { ...config },
      };
      setSongVibePresets((prev) => [newPreset, ...prev]);
      saveVibeSkinToFirestore(newPreset, user?.uid).catch(() => {});
      return newPreset;
    },
    [vibeConfigsByTrack, user?.displayName, user?.uid]
  );

  const toggleLikeVibePreset = useCallback((presetId: string) => {
    setSongVibePresets((prev) =>
      prev.map((preset) => {
        if (preset.id !== presetId) return preset;
        const nextLiked = !preset.likedByMe;
        toggleVibeSkinLikeInFirestore(presetId, nextLiked ? 1 : -1).catch(() => {});
        return {
          ...preset,
          likedByMe: nextLiked,
          likes: Math.max(0, preset.likes + (nextLiked ? 1 : -1)),
        };
      })
    );
  }, []);

  const applySongVibePreset = useCallback((preset: SongVibePreset) => {
    setVibeConfigsByTrack((prev) => ({
      ...prev,
      [preset.trackId]: { ...preset.config },
    }));
  }, []);

  const getAudioFrequencyData = useCallback(
    (target: Uint8Array<ArrayBuffer>) => {
      const analyser = analyserRef.current;
      if (analyser && mediaSourceConnectedRef.current && isPlaying) {
        analyser.getByteFrequencyData(target);
        let sum = 0;
        for (let i = 0; i < target.length; i += 4) {
          sum += target[i];
        }
        if (sum > 0) return;
      }

      if (!isPlaying) {
        for (let i = 0; i < target.length; i++) {
          target[i] = Math.max(8, Math.round(target[i] * 0.88));
        }
        return;
      }

      const now = performance.now() * 0.001;
      const beatFreq = (currentTrack.bpm || 110) / 60;
      const beatPhase = (now * beatFreq) % 1;
      const kickPulse = Math.pow(Math.max(0, 1 - beatPhase * 2.2), 2);
      const snarePulse = Math.pow(Math.max(0, 1 - Math.abs(beatPhase - 0.5) * 4), 2);

      for (let i = 0; i < target.length; i++) {
        const ratio = i / target.length;
        const bassWeight = Math.max(0, 1 - ratio * 2.6) * kickPulse * 140;
        const midWeight = Math.exp(-Math.pow((ratio - 0.38) * 3.5, 2)) * snarePulse * 115;
        const harmonic =
          (Math.sin(now * 4.2 + i * 0.35) * 0.5 + 0.5) * 65 +
          (Math.cos(now * 7.5 - i * 0.22) * 0.5 + 0.5) * 40;
        const rolloff = 1 - ratio * 0.45;
        const val = Math.min(255, Math.max(12, (bassWeight + midWeight + harmonic) * rolloff));
        target[i] = Math.round(target[i] * 0.35 + val * 0.65);
      }
    },
    [isPlaying, currentTrack.bpm]
  );

  const getAudioTimeDomainData = useCallback(
    (target: Uint8Array<ArrayBuffer>) => {
      const analyser = analyserRef.current;
      if (analyser && mediaSourceConnectedRef.current && isPlaying) {
        analyser.getByteTimeDomainData(target);
        let deviation = 0;
        for (let i = 0; i < target.length; i += 4) {
          deviation += Math.abs(target[i] - 128);
        }
        if (deviation > 0) return;
      }

      if (!isPlaying) {
        for (let i = 0; i < target.length; i++) {
          target[i] = 128;
        }
        return;
      }

      const now = performance.now() * 0.001;
      const beatFreq = (currentTrack.bpm || 110) / 60;
      const pulse = 0.6 + 0.4 * Math.sin(now * beatFreq * Math.PI * 2);

      for (let i = 0; i < target.length; i++) {
        const t = i / target.length;
        const wave =
          Math.sin(t * Math.PI * 6 + now * 7.5) * 38 * pulse +
          Math.sin(t * Math.PI * 14 - now * 11.2) * 20 +
          Math.cos(t * Math.PI * 3 + now * 3.4) * 18;
        target[i] = Math.min(255, Math.max(0, Math.round(128 + wave)));
      }
    },
    [isPlaying, currentTrack.bpm]
  );

  const value = useMemo(
    () => ({
      tracks,
      currentTrack,
      isPlaying,
      currentTime,
      duration,
      volume,
      isMuted,
      isShuffle,
      repeatMode,
      isKaraokeOpen,
      isVibePlayerOpen,
      isRingtoneClipperOpen,
      isDuetStudioOpen,
      karaokeVocalReduction,
      lyricLanguageMode,
      activeDetailPlaylist,
      openDetailPlaylist,
      closeDetailPlaylist,
      setKaraokeVocalReduction,
      usingFallbackAudio,
      isCatalogLoading,
      catalogError,
      lyricsLoading,
      analyserNode,
      coverColors,
      currentVibeConfig,
      songVibePresets,
      likedTrackIds,
      followedSingerIds,
      followedBandIds,
      playlists,
      savedDuets,
      ringtones,
      playTrack,
      playExternalTrack,
      playPlaylistQueue,
      togglePlay,
      seekTo,
      nextTrack,
      prevTrack,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      setIsKaraokeOpen,
      setIsVibePlayerOpen,
      setIsRingtoneClipperOpen,
      setIsDuetStudioOpen,
      toggleKaraokeVocalReduction,
      setLyricLanguageMode,
      refreshTrendingCatalog,
      updateVibeConfig,
      publishSongVibePreset,
      toggleLikeVibePreset,
      applySongVibePreset,
      getAudioFrequencyData,
      getAudioTimeDomainData,
      toggleLikeTrack,
      toggleFollowSinger,
      toggleFollowBand,
      createPlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      saveDuet,
      createRingtone,
      setActiveRingtone,
      publishTrack,
    }),
    [
      tracks,
      currentTrack,
      isPlaying,
      currentTime,
      duration,
      volume,
      isMuted,
      isShuffle,
      repeatMode,
      isKaraokeOpen,
      isVibePlayerOpen,
      isRingtoneClipperOpen,
      isDuetStudioOpen,
      karaokeVocalReduction,
      lyricLanguageMode,
      activeDetailPlaylist,
      openDetailPlaylist,
      closeDetailPlaylist,
      usingFallbackAudio,
      isCatalogLoading,
      catalogError,
      lyricsLoading,
      analyserNode,
      coverColors,
      currentVibeConfig,
      songVibePresets,
      likedTrackIds,
      followedSingerIds,
      followedBandIds,
      playlists,
      savedDuets,
      ringtones,
      playTrack,
      playExternalTrack,
      playPlaylistQueue,
      togglePlay,
      seekTo,
      nextTrack,
      prevTrack,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      toggleKaraokeVocalReduction,
      updateVibeConfig,
      publishSongVibePreset,
      toggleLikeVibePreset,
      applySongVibePreset,
      getAudioFrequencyData,
      getAudioTimeDomainData,
      toggleLikeTrack,
      toggleFollowSinger,
      toggleFollowBand,
      createPlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      saveDuet,
      createRingtone,
      setActiveRingtone,
      publishTrack,
    ]
  );

  return (
    <AudioPlayerContext.Provider value={value}>
      {children}
      {/* Hidden YouTube IFrame Player container synced with Vibe Player & Mini-Player */}
      <div
        className="fixed -left-[9999px] -top-[9999px] h-1 w-1 pointer-events-none opacity-0"
        aria-hidden="true"
      >
        <div id="swar-yt-iframe-host" />
      </div>
    </AudioPlayerContext.Provider>
  );
};

export const useAudio = (): AudioContextValue => {
  const context = useContext(AudioPlayerContext);
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
};
