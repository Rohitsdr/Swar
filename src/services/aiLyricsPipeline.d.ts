import { LyricLine } from '../types/music';

export interface PipelineProgress {
  stage: 'demo' | 'transcribing' | 'translating' | 'done' | 'fallback';
  message: string;
}

export interface PipelineOptions {
  audioFile: File | null;
  primaryLanguage?: string;
  durationHint?: number;
  title?: string;
  onProgress?: (progress: PipelineProgress) => void;
}

export interface PipelineResult {
  mode: 'live' | 'demo' | 'fallback';
  reason?: string;
  lyrics: LyricLine[];
}

export function generateSyncedLyricsPipeline(
  options: PipelineOptions
): Promise<PipelineResult>;
