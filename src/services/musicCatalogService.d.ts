import { Track, LyricLine } from '../types/music';

export interface HybridSearchCatalogResult {
  audius: Track[];
  itunes: Track[];
  blended: Track[];
}

export interface DynamicCatalogPayload {
  audiusTracks: Track[];
  bollywoodTracks: Track[];
  bandTracks: Track[];
}

export interface EnrichedMetadata {
  title: string;
  coverUrl: string;
  duration: number;
  previewUrl: string;
  collectionName?: string;
}

export function getAudiusDiscoveryHost(): Promise<string>;
export function getTrendingTracks(limit?: number): Promise<Track[]>;
export function searchAudiusTracks(query: string, limit?: number): Promise<Track[]>;
export function searchGlobalCatalog(
  query: string,
  limit?: number,
  country?: 'IN' | 'US' | ''
): Promise<Track[]>;
export function enrichTrackWithItunesMetadata(
  trackTitle: string,
  artistName: string,
  region?: 'IN' | 'GLOBAL' | 'US'
): Promise<EnrichedMetadata | null>;
export function searchHybridPublicCatalog(query: string): Promise<HybridSearchCatalogResult>;
export function parseLrcToTimestamps(lrcString: string): LyricLine[];
export function fetchSyncedLyrics(
  trackName: string,
  artistName: string,
  durationSec?: number
): Promise<LyricLine[]>;
export function fetchDynamicArtistsAndBands(): Promise<DynamicCatalogPayload>;
