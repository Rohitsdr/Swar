import { Track } from '../types/music';

export interface ExternalSearchResult {
  source: 'idle' | 'youtube-api' | 'curated-fallback';
  tracks: Track[];
}

export function searchExternalMusicCatalog(queryText: string): Promise<ExternalSearchResult>;
