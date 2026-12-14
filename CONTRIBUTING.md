# Contributing to SWAR

Thank you for helping make **SWAR** an extraordinary open-source music streaming, interactive karaoke, and creator studio platform!

## Getting Started

1. **Fork & Clone** the repository:
   ```bash
   git clone https://github.com/Rohitsdr/Swar.git
   cd Swar
   npm install
   npm run dev
   ```
2. Create a clean feature branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
3. Never commit `.env` files, personal Firebase configs, or private API keys. All optional secrets belong strictly in local `.env` (already excluded by `.gitignore`).

---

## High-Impact Ways to Contribute

### 1. Add New Vibe Themes (`src/context/ThemeContext.tsx`)
- Add a new `ThemeId` in `src/types/music.ts` and register a matching `ThemeConfig` inside `THEMES` in `src/context/ThemeContext.tsx`.
- Follow the matte obsidian/slate contrast standards and include `swatchColors`, `ambientOrbs`, `accentText`, `accentBg`, and accessible text contrast tokens.

### 2. Curate Regional Indian & Global Playlists (`src/data/curatedCatalog.js`)
- SWAR celebrates a balanced **50/50 Indian & Global** musical identity.
- Add verified artist profiles (`INDIAN_ARTISTS` or `GLOBAL_ARTISTS`) with region codes (`IN` or `US`), `vibeCategory`, high-res avatars, and blockbuster tracklists (`title`, `youtubeVideoId`, `duration`).
- Keep `src/data/curatedCatalog.d.ts` updated if you extend any exported types.

### 3. Upgrade Web Audio Visualizers (`src/components/VibeCanvasVisualizer.tsx`)
- Improve 60fps HTML5 Canvas visualizers (`waveform`, `circular`, `particles`) powered by Web Audio API `AnalyserNode` frequency bins (`Uint8Array`).
- Ensure visualizers stay responsive on resize, respect `prefers-reduced-motion` when applicable, and avoid memory leaks (`cancelAnimationFrame` cleanup).

### 4. Enhance Synced Lyrics, Karaoke & Studio Tools
- **Synced Lyrics (`src/services/musicCatalogService.js`)**: Improve `.lrc` normalization or multi-language phonetic parsing.
- **Karaoke & Ringtone DSP (`src/utils/audioProcessing.ts`)**: Refine stereo center-channel phase cancellation or offline WAV export performance.

---

## Pull Request Checklist

- [ ] Run `npm run build` (`tsc -b && vite build`) and confirm zero TypeScript or bundler errors.
- [ ] Verify the UI across mobile and desktop viewports.
- [ ] Confirm zero secrets or `.env` values are included in your diff.
- [ ] Keep commit messages concise and descriptive (e.g., `feat: add carnatic classical vibe theme`).
