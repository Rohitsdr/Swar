import { Playlist, SongVibePreset, Track } from '../types/music';

export interface FirebaseUserLike {
  uid: string;
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
}

export function upsertUserProfile(user: FirebaseUserLike): Promise<void>;
export function syncUserLikesToFirestore(uid: string, likedTrackIds: string[]): Promise<void>;
export function fetchSongsFromFirestore(): Promise<Track[]>;
export function saveSongToFirestore(track: Track, uid?: string): Promise<void>;
export function fetchVibeSkinsFromFirestore(): Promise<SongVibePreset[]>;
export function saveVibeSkinToFirestore(preset: SongVibePreset, uid?: string): Promise<void>;
export function toggleVibeSkinLikeInFirestore(presetId: string, delta: number): Promise<void>;
export function fetchPlaylistsFromFirestore(): Promise<Playlist[]>;
export function savePlaylistToFirestore(playlist: Playlist, uid?: string): Promise<void>;
