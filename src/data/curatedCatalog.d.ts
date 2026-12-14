import { Track } from '../types/music';

export interface CuratedSongEntry {
  title: string;
  youtubeVideoId?: string;
  duration: number;
  coverUrl?: string;
  previewUrl?: string;
}

export interface CuratedArtist {
  id: string;
  name: string;
  region: 'IN' | 'GLOBAL';
  vibeCategory: 'Indian Hits' | 'Global Charts' | 'Bollywood Soul' | 'International Pop';
  genre: string;
  verified: boolean;
  monthlyListeners: string;
  accentColor: string;
  fallbackGradient: [string, string, string];
  avatarUrl: string;
  playlistTitle: string;
  playlistDescription: string;
  tracks: CuratedSongEntry[];
}

export interface CuratedBlockbusterPlaylist {
  id: string;
  artistId: string;
  artistName: string;
  region: 'IN' | 'GLOBAL';
  vibeCategory: string;
  title: string;
  description: string;
  coverUrl: string;
  fallbackGradient: [string, string, string];
  tracks: Track[];
}

export declare const INDIAN_ARTISTS: CuratedArtist[];
export declare const GLOBAL_ARTISTS: CuratedArtist[];
export function getAlternatingFeaturedArtists(): CuratedArtist[];
export function buildCuratedTrack(
  artist: CuratedArtist,
  songEntry: CuratedSongEntry,
  index?: number
): Track;
export function getAllTimeBlockbusterPlaylists(): CuratedBlockbusterPlaylist[];
export function getCuratedTopIndiaTracks(): Track[];
export function getCuratedTopGlobalTracks(): Track[];
