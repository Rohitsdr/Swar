export type ThemeId = 'obsidian-noir' | 'cyber-neon' | 'lofi-sunset' | 'frosted-glass';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  tagline: string;
  badge: string;
  appBg: string;
  ambientOrbs: string[];
  surface: string;
  surfaceHover: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentText: string;
  accentBg: string;
  accentBgHover: string;
  accentBorder: string;
  accentGlow: string;
  pillBg: string;
  gradientText: string;
  progressFill: string;
  swatchColors: [string, string, string];
}

export type NavSection =
  | 'home'
  | 'discover'
  | 'trending'
  | 'singers'
  | 'bands'
  | 'playlists'
  | 'liked'
  | 'ringtones'
  | 'studio-upload'
  | 'studio-ai'
  | 'studio-duets'
  | 'studio-vibes';

export type LyricLanguageMode =
  | 'original'
  | 'hinglish'
  | 'hindi'
  | 'english'
  | 'dual';

export interface LyricLine {
  time: number;
  endTime: number;
  original: string;
  hinglish: string;
  hindi: string;
  english: string;
  cue?: string;
}

export interface Track {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  bandId?: string;
  featuring?: string;
  genre: string;
  moodTags: string[];
  duration: number;
  bpm: number;
  musicalKey: string;
  plays: string;
  coverUrl: string;
  fallbackGradient: [string, string, string];
  audioUrl: string;
  releaseYear: number;
  languageLabel: string;
  hasNativeScript: boolean;
  lyrics: LyricLine[];
  isUserUploaded?: boolean;
  youtubeVideoId?: string;
  isExternal?: boolean;
  externalSource?: 'youtube' | 'community' | 'audius' | 'itunes';
  sourceBadge?: 'Full Track' | 'Global Catalog' | 'Studio';
  collectionName?: string;
  lyricsSource?: 'lrclib' | 'studio' | 'ai';
}

export interface Singer {
  id: string;
  name: string;
  handle: string;
  genre: string;
  location: string;
  monthlyListeners: string;
  followers: number;
  verified: boolean;
  avatarUrl: string;
  bannerGradient: [string, string];
  bio: string;
  vocalStyle: string[];
  topTrackIds: string[];
}

export interface BandMember {
  name: string;
  role: string;
}

export interface BandAlbum {
  title: string;
  year: number;
  type: 'LP' | 'EP' | 'Live Session';
  trackCount: number;
  coverGradient: [string, string];
}

export interface Band {
  id: string;
  name: string;
  genre: string;
  origin: string;
  formedYear: number;
  followers: number;
  monthlyListeners: string;
  avatarUrl: string;
  bannerGradient: [string, string];
  tagline: string;
  members: BandMember[];
  discography: BandAlbum[];
  trackIds: string[];
}

export interface Playlist {
  id: string;
  title: string;
  description: string;
  curator: string;
  mood: string;
  coverGradient: [string, string, string];
  trackIds: string[];
  isUserCreated?: boolean;
}

export interface SavedDuet {
  id: string;
  trackId: string;
  partnerName: string;
  recordedAt: string;
  harmonyScore: number;
  vocalMix: string;
  durationSec: number;
}

export interface CustomRingtone {
  id: string;
  trackId: string;
  label: string;
  startSec: number;
  endSec: number;
  format: 'M4R' | 'OGG' | 'MP3';
  isActive: boolean;
}

export interface CommunitySkin {
  id: string;
  name: string;
  creator: string;
  downloads: string;
  themeTarget: ThemeId;
  previewGradient: string;
  description: string;
  visualizerStyle: 'bars' | 'wave' | 'orbit';
}

export type VibeBackgroundPresetId =
  | 'rainy-neon'
  | 'minimal-mono'
  | 'anime-sky'
  | 'abstract-liquid'
  | 'custom';

export type VibeVisualizerStyle = 'waveform' | 'circular' | 'particles' | 'off';

export type LyricTypography =
  | 'modern-sans'
  | 'editorial-serif'
  | 'cyberpunk-mono'
  | 'handwritten-brush';

export interface VibeConfig {
  backgroundPreset: VibeBackgroundPresetId;
  customBgUrl?: string;
  blurPx: number;
  vignetteOpacity: number;
  grainEnabled?: boolean;
  visualizerStyle: VibeVisualizerStyle;
  lyricTypography: LyricTypography;
}

export interface VibeBackgroundPreset {
  id: Exclude<VibeBackgroundPresetId, 'custom'>;
  name: string;
  subtitle: string;
  imageUrl: string;
  gradientCss: string;
  accentHex: string;
}

export interface SongVibePreset {
  id: string;
  trackId: string;
  name: string;
  creator: string;
  likes: number;
  likedByMe: boolean;
  createdAt: string;
  config: VibeConfig;
}
