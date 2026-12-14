# SWAR — Next-Gen Streaming & Interactive Karaoke

> A matte-obsidian, electric-blue music streaming platform, multi-language phonetic karaoke stage, and browser-native creator studio built with a balanced **50/50 Indian & Global** musical identity.

[![License: MIT](https://img.shields.io/badge/License-MIT-3B82F6.svg?style=flat-square)](LICENSE)
[![React 18](https://img.shields.io/badge/React-18.3-61DAFB.svg?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4.0-06B6D4.svg?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6.svg?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PRs Welcome](https://img.shields.io/badge/PRs-Welcome-10B981.svg?style=flat-square)](CONTRIBUTING.md)

---

## Overview

**SWAR** combines flagship music discovery with real-time Web Audio DSP tools and multi-script karaoke so listeners can stream, customize visual atmospheres, sing along in native script or phonetic Hinglish, record open-verse duets, and export custom ringtones—**all directly in the browser with zero required API keys**.

By uniting zero-key public APIs (**Audius**, **iTunes Search**, and **LRCLIB**) alongside an optional **AI Upload & Sync Studio** (Groq Whisper + Gemini) and **Firebase** persistence, SWAR runs seamlessly out-of-the-box for any developer while scaling cleanly for full-stack creator deployments.

---

## Key Features

- **50/50 Indian & Global Curated Catalog**: Equal spotlight on iconic Indian artists (Arijit Singh, KK, Shreya Ghoshal, Diljit Dosanjh, A.R. Rahman, Atif Aslam) and Global icons (Justin Bieber, The Weeknd, Ed Sheeran, Taylor Swift, Coldplay), enriched live with `600x600` region-aware (`IN` / `US`) artwork.
- **Spotify-Inspired Artist & Playlist Detail View**: Dynamic cover-art color extraction (`extractDominantColors`) powering an ambient hero banner, "Play All" / "Shuffle" queue playback, animated active equalizers, and quick row actions for Karaoke, Ringtone clipping, and Favorites.
- **Multi-Language & Hinglish Phonetic Synced Lyrics**: Real-time auto-scrolling synced lyrics via LRCLIB (`.lrc` parser) and curated JSON objects with instant zero-interruption switching across **Original**, **Hinglish (Pronunciation)**, **Hindi**, **English**, and **Dual View**, plus click-to-seek on any lyric line.
- **Live Vibe Player & Customizer**: Full-bleed animated stage with 60fps HTML5 Canvas visualizers (`Waveform Line`, `Circular Pulse`, `Floating Particles`) synced to `AnalyserNode`, cover-art radial ambient lighting, typography switching, custom background presets/uploads, and publishable **Community Vibe Skins**.
- **Browser-Native Creator & Singer Studio (Zero Paid Dependencies)**:
  - **Karaoke Vocal Reduction**: Real-time Web Audio `BiquadFilterNode` + stereo center-channel phase cancellation.
  - **Sing & Open-Verse Duet Studio**: `MediaRecorder` mic capture with live input meter, 3-2-1 countdown, vocal/beat mix slider, and downloadable `.wav`/audio duet export.
  - **30-Second Aesthetic Ringtone Clipper**: Interactive draggable waveform window with Preview Loop, Fade In/Out toggles, and `OfflineAudioContext` `.wav` export.
- **4 Switchable Live Mood Themes**: Instant CSS/context switching across **Obsidian Pro**, **Midnight Cobalt**, **Lo-Fi Sunset**, and **Frosted Glass**.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend Framework** | React 18, TypeScript, Vite 7 |
| **Styling & Motion** | Tailwind CSS v4, Framer Motion, Lucide React |
| **Audio & DSP** | Web Audio API (`AnalyserNode`, `BiquadFilterNode`, `OfflineAudioContext`), `MediaRecorder` API, HTML5 Canvas |
| **Zero-Key Catalog APIs** | Audius Discovery API, iTunes Search API (`country=IN` & `country=US`), LRCLIB Synced `.lrc` API, YouTube IFrame Bridge |
| **Optional Cloud & AI** | Firebase Auth / Firestore / Storage, Groq Whisper (`whisper-large-v3`), Google Gemini (`gemini-2.5-flash`), YouTube Data API v3 |

---

## Architecture Overview

```mermaid
flowchart LR
    User["Listener / Singer / Creator"] --> UI["React + Tailwind + Framer Motion UI"]
    UI --> Catalog["Catalog & Search Layer"]
    UI --> AudioCtx["AudioContext & Web Audio DSP Graph"]
    UI --> FirebaseOpt["Optional Firebase (Auth / Firestore / Storage)"]

    Catalog --> Curated["Curated 50/50 Catalog (curatedCatalog.js)"]
    Catalog --> Audius["Audius Public API (Full MP3 Streams)"]
    Catalog --> iTunes["iTunes Search API (IN & US Metadata)"]
    Catalog --> LRCLIB["LRCLIB API (.LRC Synced Lyrics)"]

    AudioCtx --> Canvas["60fps VibeCanvasVisualizer"]
    AudioCtx --> Karaoke["Phase-Cancellation Karaoke Mode"]
    AudioCtx --> Duet["MediaRecorder Duet Studio"]
    AudioCtx --> Clipper["OfflineAudioContext WAV Ringtone Clipper"]

    UI --> Studio["Upload & AI Sync Studio"]
    Studio --> Pipeline["Groq Whisper + Gemini (or Local Demo Fallback)"]
```

---

## Local Setup (3 Steps)

### 1. Clone the repository
```bash
git clone https://github.com/Rohitsdr/Swar.git
cd Swar
```

### 2. Install dependencies
```bash
npm install
```

### 3. Start the development server
```bash
npm run dev
```

Open `http://localhost:5173` in your browser. All core features (curated catalog, Audius streams, iTunes metadata, LRCLIB synced lyrics, Vibe customizer, Karaoke mode, Duet Studio, and Ringtone Clipper) work immediately with **zero environment variables**.

> **Optional AI & Cloud Configuration**: Copy `.env.example` to `.env` if you want to enable Groq Whisper transcription, Gemini multi-language lyric translation, Firebase Auth/Storage persistence, or YouTube Data API search. Never commit `.env`.

```bash
cp .env.example .env
```

---

## Project Structure

```text
Swar/
├── .github/
│   └── ISSUE_TEMPLATE/        # Bug report & feature request templates
├── screenshots/               # Visual showcase assets for documentation
├── src/
│   ├── components/            # VibePlayerStage, PlaylistDetailView, Modals, Sidebar, TopHeader
│   ├── context/               # AudioContext, ThemeContext, AuthContext
│   ├── data/                  # 50/50 Indian & Global curated catalog + multi-language mock tracks
│   ├── firebase/              # Optional Firebase config, Firestore & Storage services
│   ├── services/              # Audius/iTunes/LRCLIB catalog, AI lyrics pipeline, external search
│   ├── types/                 # Shared TypeScript interfaces
│   ├── utils/                 # Web Audio DSP helpers, cover-art color extraction, time formatting
│   ├── views/                 # Home, Discover, Trending, Singers, Bands, Playlists, Library, Studio
│   ├── App.tsx                # Root workspace layout & view routing
│   └── main.tsx               # Application entrypoint
├── .env.example               # Documented optional environment variables
├── .gitignore                 # Protects secrets, dependencies, build output, and OS files
├── CONTRIBUTING.md            # Open-source contribution guidelines
├── LICENSE                    # MIT License (2026)
└── package.json
```

---

## Visual Showcase

Add screenshots to [`screenshots/`](screenshots/) to preview the app directly in GitHub:

| Screen | Description |
| :--- | :--- |
| **Home / Balanced Feed** | 50/50 Indian & Global Featured Artists, Blockbuster Playlists, and Top India vs. Top Global charts |
| **Playlist Detail View** | Dynamic cover-art ambient hero banner, "Play All" / "Shuffle", and interactive tracklist quick actions |
| **Vibe Player & Synced Lyrics** | 60fps Canvas frequency spectrum paired with Hinglish phonetic & dual-view synced lyrics |
| **Duet Studio & Ringtone Clipper** | Browser-native vocal recording mixer and 30-second offline `.wav` ringtone trimmer |

---

## Roadmap

- [ ] Collaborative real-time karaoke rooms over WebRTC / Firestore sync
- [ ] Custom playlist sharing via public links and QR codes
- [ ] Stem separation fallback via WebGPU/ONNX vocal isolation models
- [ ] Community leaderboard & creator badges for published Vibe Skins
- [ ] Automated unit & E2E verification suite (Vitest + Playwright)

---

## Contributors

Contributions are warmly welcome! Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a Pull Request, or check open issues for **Vibe Themes**, **Regional Playlists**, and **Canvas Visualizers**.

Released under the [MIT License](LICENSE).
