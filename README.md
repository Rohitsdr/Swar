<div align="center">
  <img src="./docs/images/brand-mark.svg" alt="SWAR Geometric X & Electric Blue Soundwave Brand Mark" width="84" height="84" />
  <h1>SWAR</h1>
  <p><strong>Next-Gen Music Streaming, Multi-Language Phonetic Karaoke & Browser Audio Studio</strong></p>
  <p><em>Obsidian matte aesthetics. 50/50 Indian & Global discovery. Zero-key real-time synced lyrics and Web Audio DSP right in your browser.</em></p>

  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-3B82F6?style=for-the-badge" alt="MIT License" /></a>
    <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-18.3-17171C?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 18" /></a>
    <a href="https://vitejs.dev/"><img src="https://img.shields.io/badge/Vite-7.3-17171C?style=for-the-badge&logo=vite&logoColor=646CFF" alt="Vite" /></a>
    <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-v4.0-17171C?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS" /></a>
    <a href="https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API"><img src="https://img.shields.io/badge/Web_Audio_API-DSP_%26_Canvas-3B82F6?style=for-the-badge" alt="Web Audio API" /></a>
    <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-Welcome-10B981?style=for-the-badge" alt="PRs Welcome" /></a>
  </p>

  <br />

  ![Platform UI Preview](./docs/images/ui-preview.png)
</div>

---

## How This Website Works

**SWAR** was engineered to solve two everyday bottlenecks in modern web music apps: **zero-dependency browser audio tooling** and **zero-friction global + Indian catalog access**. Instead of gating core playback behind paid backend proxies or static placeholder MP3s, SWAR orchestrates four specialized subsystems directly inside the client:

1. **Zero-Key Public Catalog (`src/services/musicCatalogService.js` & `src/data/curatedCatalog.js`)**:
   - **Audius Discovery API**: Dynamically selects a live decentralized discovery node (`https://api.audius.co`) to stream full-length independent and electronic tracks over CORS-enabled MP3 endpoints.
   - **Country-Aware iTunes Search API**: Queries `&country=IN` for Indian artists and `&country=US` for international icons to enrich curated playlists with official `600x600bb` artwork, album names, and track durations.
   - **LRCLIB Synced `.LRC` Engine**: Fetches exact timestamped lyrics (`[mm:ss.xx]`) via `/api/get` with automatic `/api/search` fallback and parses them into seekable lyric objects.
2. **Hybrid Playback Engine (`src/context/AudioContext.tsx`)**:
   - Unified controller that seamlessly routes playback across `HTMLAudioElement` (`crossOrigin="anonymous"`) for direct MP3/Audius/local uploads and a synchronized hidden **YouTube IFrame Audio Bridge** for full-length curated catalog hits.
   - Exposes seamless queue management (`playPlaylistQueue`), play/pause/seek, loop/shuffle, and real-time `AudioContext` `AnalyserNode` routing.
3. **Browser-Native Web Audio Studio (`src/utils/audioProcessing.ts`)**:
   - **Karaoke Vocal Reduction**: Uses `BiquadFilterNode` and real-time stereo center-channel phase cancellation to attenuate lead vocals while preserving instrumental width.
   - **Sing & Open-Verse Duet Studio**: Captures microphone vocals via `MediaRecorder` alongside live input metering, a 3-2-1 countdown, vocal/beat mix sliders, and combined audio download.
   - **30-Second Ringtone Clipper**: Renders trimmed user selections (`15–30s`) with optional Fade In / Fade Out envelopes using `OfflineAudioContext` into downloadable `.wav` files.
4. **Optional AI Upload & Cloud Persistence (`src/services/aiLyricsPipeline.js` & `src/firebase/`)**:
   - Creators can drag-and-drop audio tracks to extract line-level timestamps via **Groq Whisper (`whisper-large-v3`)** and translate each line into `original`, `hinglish_phonetic`, `hindi`, and `english` via **Google Gemini (`gemini-2.5-flash`)**—or run offline with the built-in demo sync generator.

---

## System Architecture

![System Architecture Figure](./docs/images/architecture-figure.png)

```mermaid
graph TD
    U["Listener / Singer / Creator"] --> UI["User Interface: React 18, Tailwind CSS v4, Framer Motion, 60fps HTML5 Canvas"]
    UI --> PlayEngine["Hybrid Playback Engine (AudioContext.tsx)"]
    PlayEngine --> HTMLAudio["HTML5 Audio (CORS) + Web Audio AnalyserNode"]
    PlayEngine --> YTBridge["YouTube IFrame Audio Bridge"]

    UI --> PublicAPIs["Zero-Key Public APIs"]
    PublicAPIs --> Audius["Audius Discovery API (Full-Length MP3 Streams)"]
    PublicAPIs --> iTunes["iTunes Search API (Region-Aware IN & US Metadata)"]
    PublicAPIs --> LRCLIB["LRCLIB API (Real-Time .LRC Synced Lyrics)"]

    UI --> Studio["Creator & AI Pipeline"]
    Studio --> Karaoke["Web Audio Karaoke Vocal-Reducer (BiquadFilter + Phase Cancel)"]
    Studio --> Duet["MediaRecorder Open-Verse Duet Studio"]
    Studio --> Clipper["OfflineAudioContext 30s WAV Ringtone Clipper"]
    Studio --> AIPipe["Groq Whisper + Gemini Multi-Language Translator"]
    Studio --> Firebase["Firebase (Auth, Firestore, Cloud Storage)"]

    HTMLAudio --> Karaoke
    HTMLAudio --> Clipper
```

---

## Complete Feature Breakdown

### 1. 50/50 Indian & Global Curated Catalog
Designed around an equal **Desi + Global** identity (`src/data/curatedCatalog.js` & `src/components/BalancedCatalogShowcase.tsx`):
- **Indian Icons**: Arijit Singh (*Soul & Romance*), KK (*Timeless Classics*), Shreya Ghoshal (*Melodies*), Diljit Dosanjh (*Punjabi Anthems*), A.R. Rahman (*Maestro Hits*), and Atif Aslam (*Heartbreak & Hits*).
- **Global Icons**: Justin Bieber (*Billion Club*), The Weeknd (*After Hours*), Ed Sheeran (*Global Essentials*), Taylor Swift (*Eras Anthems*), and Coldplay (*Stadium Anthems*).
- Clicking any Featured Artist or Blockbuster Playlist opens the Spotify-inspired [`PlaylistDetailView.jsx`](src/components/PlaylistDetailView.jsx) featuring cover-art radial color extraction, verified badges, "Play All" / "Shuffle", animated `#3B82F6` row equalizers, and hover quick-actions (Karaoke, Ringtone, Like).

### 2. Multi-Language & Phonetic Hinglish Synced Lyrics Switcher
- Smooth auto-scrolling lyrics stage (`src/components/VibePlayerStage.tsx` & `src/components/KaraokeOverlay.tsx`) where the active line scales into sharp focus while surrounding lines dim softly.
- **Click any lyric line** to seek playback instantaneously to that exact timestamp.
- **Zero-interruption floating pill switcher** supporting **Original**, **Hinglish (Pronunciation)**, **Hindi**, **English**, and **Dual View** (native/phonetic line paired with translation underneath).

### 3. Live "Vibe Skins" Customizer & 60fps Audio Visualizer
- Real-time `VibeCanvasVisualizer.tsx` powered by Web Audio `AnalyserNode` (`Waveform Line`, `Circular Pulse`, `Floating Particles`, or `Off`).
- **Customize Vibe Drawer (`src/components/CustomizeVibeDrawer.tsx`)**: Swap animated background presets or upload custom images/GIFs, tune blur and vignette intensity, pick lyric typography (`Modern Sans`, `Editorial Serif`, `Cyberpunk Mono`, `Handwritten Brush`), and publish reusable community **Vibe Skins** with upvotes.
- **4 Global Mood Themes (`src/context/ThemeContext.tsx`)**: **Obsidian Pro** (`#0B0B0D` + `#3B82F6`), **Midnight Cobalt**, **Lo-Fi Sunset**, and **Frosted Glass**.

### 4. Browser Karaoke Mode, Open-Verse Duet Recorder & 30s Ringtone Clipper
- **Karaoke Mode**: Toggle real-time center-channel vocal attenuation directly from the player bar or playlist rows.
- **Duet Studio (`src/components/DuetStudioModal.tsx`)**: Live mic meter, 3-2-1 countdown, Open-Verse artist vs. user verse cues, vocal/beat volume balance slider, mix preview, and local audio download.
- **Ringtone Clipper (`src/components/RingtoneClipperModal.tsx`)**: Visual waveform selector with draggable 15–30 second range, loop preview, Fade In/Out toggles, and one-click `.wav` export via `OfflineAudioContext`.

---

## Visual Figures

| Platform UI Showcase | Hybrid System Architecture |
| :---: | :---: |
| ![Platform UI Preview](./docs/images/ui-preview.png) | ![System Architecture Figure](./docs/images/architecture-figure.png) |
| *Pro Obsidian (`#0B0B0D`) + Electric Blue (`#3B82F6`) workspace with 50/50 Indian & Global artists, Vibe Player stage, and synced lyrics.* | *End-to-end architecture connecting Zero-Key Public APIs, Hybrid Playback, Web Audio DSP tools, and optional AI/Firebase services.* |

---

## Security & Directory Structure

- **Zero Secrets Committed**: `.gitignore` strictly excludes `.env`, `.env.local`, `.env.*.local`, `node_modules/`, `dist/`, `*.tsbuildinfo`, and OS caches.
- **Open-Source Governance**: Licensed under the [MIT License](LICENSE) with contributor workflows in [CONTRIBUTING.md](CONTRIBUTING.md) and templates under `.github/ISSUE_TEMPLATE/`.

```text
Swar/
├── .github/
│   └── ISSUE_TEMPLATE/
│       ├── bug_report.md
│       └── feature_request.md
├── docs/
│   └── images/
│       ├── architecture-figure.png
│       ├── brand-mark.svg
│       └── ui-preview.png
├── src/
│   ├── components/
│   │   ├── AuthModal.tsx
│   │   ├── BalancedCatalogShowcase.tsx
│   │   ├── BottomPlayer.tsx
│   │   ├── BrandLogo.tsx
│   │   ├── CoverArt.tsx
│   │   ├── CustomizeVibeDrawer.tsx
│   │   ├── DuetStudioModal.tsx
│   │   ├── KaraokeOverlay.tsx
│   │   ├── PlaylistDetailView.jsx
│   │   ├── RingtoneClipperModal.tsx
│   │   ├── Sidebar.tsx
│   │   ├── TopHeader.tsx
│   │   ├── VibeCanvasVisualizer.tsx
│   │   └── VibePlayerStage.tsx
│   ├── context/
│   │   ├── AudioContext.tsx
│   │   ├── AuthContext.tsx
│   │   └── ThemeContext.tsx
│   ├── data/
│   │   ├── curatedCatalog.js
│   │   └── mockData.ts
│   ├── firebase/
│   │   ├── config.js
│   │   ├── firestoreService.js
│   │   └── storageService.js
│   ├── services/
│   │   ├── aiLyricsPipeline.js
│   │   ├── externalMusicSearch.js
│   │   └── musicCatalogService.js
│   ├── types/
│   │   └── music.ts
│   ├── utils/
│   │   ├── audioProcessing.ts
│   │   ├── colorExtract.ts
│   │   └── format.ts
│   ├── views/
│   │   ├── BandsView.tsx
│   │   ├── DiscoverView.tsx
│   │   ├── HomeView.tsx
│   │   ├── LibraryView.tsx
│   │   ├── PlaylistsView.tsx
│   │   ├── SingersView.tsx
│   │   ├── StudioView.tsx
│   │   └── TrendingView.tsx
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── .gitignore
├── CONTRIBUTING.md
├── index.html
├── LICENSE
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Quick Start Guide

### 1. Clone the repository
```bash
git clone https://github.com/Rohitsdr/Swar.git
cd Swar
```

### 2. Install dependencies
```bash
npm install
```

### 3. Run the development server
```bash
npm run dev
```

Visit `http://localhost:5173` in your browser. All core features—including curated Indian/Global playback, Audius streams, iTunes metadata, LRCLIB synced lyrics, Vibe customization, Karaoke vocal reduction, Duet recording, and Ringtone clipping—run immediately with **zero `.env` configuration**.

### Optional Environment Variables (`.env`)

Copy `.env.example` to `.env` only if you want to unlock AI upload transcription/translation, cloud persistence, or YouTube Data API search:

```bash
cp .env.example .env
```

| Variable | Required? | Purpose |
| :--- | :---: | :--- |
| `VITE_GROQ_API_KEY` | Optional | Groq Whisper (`whisper-large-v3`) timestamped transcription in Creator Studio |
| `VITE_GEMINI_API_KEY` | Optional | Gemini (`gemini-2.5-flash`) multi-language & Hinglish phonetic lyric translation |
| `VITE_FIREBASE_API_KEY` (+ Firebase config vars) | Optional | Firebase Authentication, Firestore songs/skins/playlists, and Storage uploads |
| `VITE_YOUTUBE_API_KEY` | Optional | YouTube Data API v3 search expansion inside the global search bar |

> **Built-In Zero-Key Fallback**: When `.env` variables are omitted, SWAR automatically runs on Audius, iTunes Search, LRCLIB, local demo authentication, and the built-in Creator Studio demo sync generator.

---

## Contributing & License

Contributions, new Vibe themes, curated regional playlists, and visualizer enhancements are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) to get started.

Licensed under the [MIT License](LICENSE) — © 2026 SWAR Contributors.
