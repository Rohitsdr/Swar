import React from 'react';
import { CuratedBlockbusterPlaylist } from '../data/curatedCatalog';

export interface PlaylistDetailViewProps {
  playlist: CuratedBlockbusterPlaylist | null;
  onBack: () => void;
}

export const PlaylistDetailView: React.FC<PlaylistDetailViewProps>;
