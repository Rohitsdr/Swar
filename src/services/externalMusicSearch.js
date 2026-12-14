const YOUTUBE_SEARCH_URL = 'https://www.googleapis.com/youtube/v3/search';

const CURATED_EXTERNAL_CATALOG = [
  {
    youtubeVideoId: 'jfKfPfyJRdk',
    title: 'Lofi Hip Hop Radio — Beats to Relax/Study',
    artistName: 'Lofi Girl',
    genre: 'Lo-Fi Chill',
    bpm: 78,
    musicalKey: 'F Major 7',
    duration: 240,
    languageLabel: 'Instrumental • English',
    coverUrl: 'https://i.ytimg.com/vi/jfKfPfyJRdk/hqdefault.jpg',
    fallbackGradient: ['#0ea5e9', '#6366f1', '#1e1b4b'],
  },
  {
    youtubeVideoId: '4xDzrJKXOOY',
    title: 'Synthwave Radio — Chill Synth / Retro Beats',
    artistName: 'Lofi Girl Synthwave',
    genre: 'Electronic',
    bpm: 108,
    musicalKey: 'D Minor',
    duration: 230,
    languageLabel: 'English • Synth',
    coverUrl: 'https://i.ytimg.com/vi/4xDzrJKXOOY/hqdefault.jpg',
    fallbackGradient: ['#f72585', '#7209b7', '#22d3ee'],
  },
  {
    youtubeVideoId: '5qap5aO4i9A',
    title: 'Midnight Tokyo Chillhop Mix',
    artistName: 'Chillhop Music',
    genre: 'Lo-Fi Chill',
    bpm: 82,
    musicalKey: 'A Minor',
    duration: 210,
    languageLabel: 'Japanese • English',
    coverUrl: 'https://i.ytimg.com/vi/5qap5aO4i9A/hqdefault.jpg',
    fallbackGradient: ['#f59e0b', '#fb7185', '#312e81'],
  },
  {
    youtubeVideoId: 'MVPTGNGiI-4',
    title: 'Night Drive — Cyberpunk Synthwave',
    artistName: 'Cyberwave Collective',
    genre: 'Electronic',
    bpm: 124,
    musicalKey: 'G Minor',
    duration: 215,
    languageLabel: 'English',
    coverUrl: 'https://i.ytimg.com/vi/MVPTGNGiI-4/hqdefault.jpg',
    fallbackGradient: ['#06b6d4', '#8b5cf6', '#ec4899'],
  },
];

function buildExternalLyrics(title, artistName) {
  return [
    {
      time: 0,
      endTime: 10,
      original: `${title} — streaming live via Global Catalog`,
      hinglish: `${title} — ${artistName} ke saath live stream`,
      hindi: `${title} — ग्लोबल कैटलॉग पर लाइव स्ट्रीम`,
      english: `${title} — streaming live with ${artistName}`,
      cue: 'Global Stream Intro',
    },
    {
      time: 10,
      endTime: 22,
      original: 'Riding high-definition frequencies across the night',
      hinglish: 'Raat bhar chalte hain ye crisp musical frequencies',
      hindi: 'पूरी रात बहती हुई साफ़ सुथरी संगीतमय तरंगें',
      english: 'Riding high-definition frequencies across the night',
    },
    {
      time: 22,
      endTime: 36,
      original: 'Sync your Vibe Canvas and sing every chorus loud',
      hinglish: 'Apna Vibe Canvas sync karo aur khul ke gungunao',
      hindi: 'अपना वाइब कैनवास सिंक करें और हर धुन साथ गुनगुनाएं',
      english: 'Sync your Vibe Canvas and sing every chorus loud',
      cue: 'Vibe Visualizer Sync',
    },
    {
      time: 36,
      endTime: 52,
      original: 'Every melody connected — community to global stage',
      hinglish: 'Har sur juda hua — community se global stage tak',
      hindi: 'हर सुर जुड़ा हुआ — कम्युनिटी से ग्लोबल स्टेज तक',
      english: 'Every melody connected — from community to global stage',
    },
  ];
}

function parseArtistAndTitle(rawTitle, channelTitle) {
  const cleaned = String(rawTitle || '')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');
  const parts = cleaned.split(' - ');
  if (parts.length >= 2) {
    return {
      artistName: parts[0].trim(),
      title: parts.slice(1).join(' - ').trim(),
    };
  }
  return {
    artistName: String(channelTitle || 'Global Artist').replace(/ - Topic$/i, '').trim(),
    title: cleaned,
  };
}

function toExternalTrack(item) {
  return {
    id: `yt-${item.youtubeVideoId}`,
    title: item.title,
    artistId: `ext-${item.youtubeVideoId}`,
    artistName: item.artistName,
    genre: item.genre || 'Global Stream',
    moodTags: ['YouTube Audio', 'Spotify Meta'],
    duration: item.duration || 210,
    bpm: item.bpm || 104,
    musicalKey: item.musicalKey || 'C Minor',
    plays: 'Global',
    coverUrl: item.coverUrl,
    fallbackGradient: item.fallbackGradient || ['#22d3ee', '#ec4899', '#090414'],
    audioUrl: '',
    releaseYear: 2026,
    languageLabel: item.languageLabel || 'Global • Multi-Script',
    hasNativeScript: true,
    lyrics: buildExternalLyrics(item.title, item.artistName),
    youtubeVideoId: item.youtubeVideoId,
    isExternal: true,
    externalSource: 'youtube',
  };
}

/**
 * Hybrid external track search powered by YouTube Data API v3 (VITE_YOUTUBE_API_KEY)
 * with Spotify-style metadata enrichment and curated catalog fallback.
 */
export async function searchExternalMusicCatalog(queryText) {
  const q = String(queryText || '').trim();
  if (!q) return { source: 'idle', tracks: [] };

  const ytKey = import.meta.env.VITE_YOUTUBE_API_KEY;
  if (!ytKey) {
    const lower = q.toLowerCase();
    const matched = CURATED_EXTERNAL_CATALOG.filter(
      (item) =>
        item.title.toLowerCase().includes(lower) ||
        item.artistName.toLowerCase().includes(lower) ||
        item.genre.toLowerCase().includes(lower)
    );
    const list = matched.length > 0 ? matched : CURATED_EXTERNAL_CATALOG;
    return {
      source: 'curated-fallback',
      tracks: list.map(toExternalTrack),
    };
  }

  try {
    const url = `${YOUTUBE_SEARCH_URL}?part=snippet&type=video&videoCategoryId=10&maxResults=6&q=${encodeURIComponent(
      q
    )}&key=${encodeURIComponent(ytKey)}`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`YouTube API ${res.status}`);
    }
    const json = await res.json();
    const items = Array.isArray(json.items) ? json.items : [];

    const mapped = items
      .filter((it) => it?.id?.videoId)
      .map((it) => {
        const videoId = it.id.videoId;
        const snippet = it.snippet || {};
        const parsed = parseArtistAndTitle(snippet.title, snippet.channelTitle);
        const thumb =
          snippet.thumbnails?.high?.url ||
          snippet.thumbnails?.medium?.url ||
          `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

        return toExternalTrack({
          youtubeVideoId: videoId,
          title: parsed.title,
          artistName: parsed.artistName,
          genre: 'Global Stream',
          coverUrl: thumb,
          fallbackGradient: ['#06b6d4', '#ec4899', '#1e1b4b'],
        });
      });

    return {
      source: 'youtube-api',
      tracks: mapped,
    };
  } catch {
    return {
      source: 'curated-fallback',
      tracks: CURATED_EXTERNAL_CATALOG.map(toExternalTrack),
    };
  }
}
