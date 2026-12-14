const AUDIUS_DISCOVERY_API = 'https://api.audius.co';
const AUDIUS_FALLBACK_HOST = 'https://discoveryprovider.audius.co';
const AUDIUS_APP_NAME = 'VibeVerse';
const ITUNES_SEARCH_URL = 'https://itunes.apple.com/search';
const LRCLIB_BASE_URL = 'https://lrclib.net/api';

let cachedAudiusHost = null;

/**
 * Fetches an active Audius discovery provider host, falling back cleanly if unavailable.
 */
export async function getAudiusDiscoveryHost() {
  if (cachedAudiusHost) return cachedAudiusHost;
  try {
    const res = await fetch(AUDIUS_DISCOVERY_API);
    if (!res.ok) throw new Error(`Audius discovery HTTP ${res.status}`);
    const json = await res.json();
    const first = Array.isArray(json?.data) && json.data.length > 0 ? json.data[0] : null;
    if (typeof first === 'string' && first.startsWith('http')) {
      cachedAudiusHost = first.replace(/\/+$/, '');
      return cachedAudiusHost;
    }
  } catch {
    // Fallback below
  }
  cachedAudiusHost = AUDIUS_FALLBACK_HOST;
  return cachedAudiusHost;
}

function formatCompactCount(num) {
  const n = Number(num) || 0;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(Math.max(1, n));
}

function mapAudiusTrack(raw, host) {
  const artwork =
    raw?.artwork?.['1000x1000'] ||
    raw?.artwork?.['480x480'] ||
    raw?.artwork?.['150x150'] ||
    '';
  const artistName = raw?.user?.name || raw?.user?.handle || 'Audius Artist';
  const duration = Math.max(30, Number(raw?.duration) || 180);

  return {
    id: `audius-${raw.id}`,
    title: raw?.title || 'Untitled Track',
    artistId: `audius-user-${raw?.user?.id || raw.id}`,
    artistName,
    genre: raw?.genre || 'Electronic',
    moodTags: [raw?.mood || 'Audius Stream', raw?.genre || 'Full Length'].filter(Boolean),
    duration,
    bpm: 112,
    musicalKey: 'A Minor',
    plays: formatCompactCount(raw?.play_count),
    coverUrl: artwork,
    fallbackGradient: ['#3B82F6', '#1D4ED8', '#0B0B0D'],
    audioUrl: `${host}/v1/tracks/${encodeURIComponent(raw.id)}/stream?app_name=${AUDIUS_APP_NAME}`,
    releaseYear: 2026,
    languageLabel: 'Full Stream • LRCLIB Sync',
    hasNativeScript: false,
    lyrics: [],
    isExternal: true,
    externalSource: 'audius',
    sourceBadge: 'Full Track',
  };
}

/**
 * Fetches trending full-length tracks from Audius Public API.
 */
export async function getTrendingTracks(limit = 20) {
  const host = await getAudiusDiscoveryHost();
  const url = `${host}/v1/tracks/trending?app_name=${AUDIUS_APP_NAME}&limit=${limit}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Audius trending failed (${res.status})`);
  }
  const json = await res.json();
  const list = Array.isArray(json?.data) ? json.data : [];
  return list.filter((item) => item?.id).map((item) => mapAudiusTrack(item, host));
}

/**
 * Searches full-length tracks on Audius Public API.
 */
export async function searchAudiusTracks(query, limit = 20) {
  const q = String(query || '').trim();
  if (!q) return [];
  const host = await getAudiusDiscoveryHost();
  const url = `${host}/v1/tracks/search?query=${encodeURIComponent(
    q
  )}&app_name=${AUDIUS_APP_NAME}&limit=${limit}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Audius search failed (${res.status})`);
  }
  const json = await res.json();
  const list = Array.isArray(json?.data) ? json.data : [];
  return list.filter((item) => item?.id).map((item) => mapAudiusTrack(item, host));
}

function mapItunesTrack(item) {
  const artwork600 = typeof item?.artworkUrl100 === 'string'
    ? item.artworkUrl100.replace('100x100bb', '600x600bb')
    : '';
  const durationSec = Math.max(
    30,
    Math.round((Number(item?.trackTimeMillis) || 30000) / 1000)
  );
  const trackId = item?.trackId || `${Date.now()}-${Math.random()}`;

  return {
    id: `itunes-${trackId}`,
    title: item?.trackName || 'Untitled Song',
    artistId: `itunes-artist-${item?.artistId || trackId}`,
    artistName: item?.artistName || 'Global Artist',
    collectionName: item?.collectionName || '',
    genre: item?.primaryGenreName || 'Global Pop',
    moodTags: [item?.primaryGenreName || 'Global', item?.country || 'Catalog'].filter(Boolean),
    duration: durationSec,
    bpm: 105,
    musicalKey: 'C Minor',
    plays: 'Catalog',
    coverUrl: artwork600,
    fallbackGradient: ['#3B82F6', '#334155', '#0B0B0D'],
    audioUrl: item?.previewUrl || '',
    releaseYear: item?.releaseDate ? new Date(item.releaseDate).getFullYear() : 2025,
    languageLabel: `${item?.primaryGenreName || 'Global'} • LRCLIB Sync`,
    hasNativeScript: false,
    lyrics: [],
    isExternal: true,
    externalSource: 'itunes',
    sourceBadge: 'Global Catalog',
  };
}

/**
 * Searches Bollywood, Hindi, Punjabi, and global tracks via iTunes Search API.
 * Supports optional region code ('IN' or 'US') for localized catalog metadata.
 */
export async function searchGlobalCatalog(query, limit = 25, country = '') {
  const q = String(query || '').trim();
  if (!q) return [];
  const countryParam = country ? `&country=${encodeURIComponent(country)}` : '';
  const url = `${ITUNES_SEARCH_URL}?term=${encodeURIComponent(q)}&entity=song&limit=${limit}${countryParam}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`iTunes search failed (${res.status})`);
  }
  const json = await res.json();
  const results = Array.isArray(json?.results) ? json.results : [];
  return results.filter((item) => item?.previewUrl).map(mapItunesTrack);
}

/**
 * Enriches a curated track with live region-aware iTunes 600x600 artwork,
 * official track title, exact duration, and preview fallback URL.
 */
export async function enrichTrackWithItunesMetadata(trackTitle, artistName, region = 'US') {
  const country = region === 'IN' ? 'IN' : 'US';
  try {
    const matches = await searchGlobalCatalog(`${trackTitle} ${artistName}`, 3, country);
    const exact = matches.find((m) =>
      m.title.toLowerCase().includes(String(trackTitle).toLowerCase())
    ) || matches[0];
    if (!exact) return null;
    return {
      title: exact.title,
      coverUrl: exact.coverUrl,
      duration: exact.duration,
      previewUrl: exact.audioUrl,
      collectionName: exact.collectionName,
    };
  } catch {
    return null;
  }
}

/**
 * Blended global search combining Audius full-length tracks ("Full Track")
 * and region-aware iTunes catalog tracks ("Global Catalog" across IN & US).
 */
export async function searchHybridPublicCatalog(query) {
  const q = String(query || '').trim();
  if (!q) return { audius: [], itunes: [], blended: [] };

  const [audiusRes, itunesInRes, itunesUsRes] = await Promise.allSettled([
    searchAudiusTracks(q, 10),
    searchGlobalCatalog(q, 10, 'IN'),
    searchGlobalCatalog(q, 10, 'US'),
  ]);

  const audius = audiusRes.status === 'fulfilled' ? audiusRes.value : [];
  const itunesIn = itunesInRes.status === 'fulfilled' ? itunesInRes.value : [];
  const itunesUs = itunesUsRes.status === 'fulfilled' ? itunesUsRes.value : [];

  const seenItunes = new Set();
  const itunes = [];
  for (const item of [...itunesIn, ...itunesUs]) {
    const key = `${item.title.toLowerCase()}-${item.artistName.toLowerCase()}`;
    if (!seenItunes.has(key)) {
      seenItunes.add(key);
      itunes.push(item);
    }
  }

  // Interleave Audius Full Tracks and iTunes Global Catalog results cleanly
  const blended = [];
  const maxLen = Math.max(audius.length, itunes.length);
  for (let i = 0; i < maxLen; i++) {
    if (audius[i]) blended.push(audius[i]);
    if (itunes[i]) blended.push(itunes[i]);
  }

  return { audius, itunes, blended };
}

/**
 * Parses an `.lrc` string (`[mm:ss.xx] Lyric text`) into sorted timestamped lines.
 */
export function parseLrcToTimestamps(lrcString) {
  if (!lrcString || typeof lrcString !== 'string') return [];
  const lines = lrcString.split(/\r?\n/);
  const tagRegex = /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g;
  const parsed = [];

  for (const rawLine of lines) {
    const matches = [...rawLine.matchAll(tagRegex)];
    if (matches.length === 0) continue;

    const text = rawLine.replace(tagRegex, '').trim();
    if (!text) continue;

    for (const match of matches) {
      const mins = Number(match[1]);
      const secs = Number(match[2]);
      const fracRaw = match[3] || '0';
      const frac =
        fracRaw.length === 3
          ? Number(fracRaw) / 1000
          : fracRaw.length === 2
          ? Number(fracRaw) / 100
          : Number(fracRaw) / 10;

      const time = Number((mins * 60 + secs + frac).toFixed(2));
      parsed.push({
        time,
        original: text,
      });
    }
  }

  parsed.sort((a, b) => a.time - b.time);

  return parsed.map((entry, idx) => {
    const nextTime = parsed[idx + 1]?.time;
    const endTime =
      typeof nextTime === 'number' && nextTime > entry.time
        ? nextTime
        : Number((entry.time + 5).toFixed(2));
    return {
      time: entry.time,
      endTime,
      original: entry.original,
      hinglish: entry.original,
      hindi: entry.original,
      english: entry.original,
      cue: idx === 0 ? 'LRCLIB Synced' : undefined,
    };
  });
}

function buildTimedLinesFromPlain(plainLyrics, durationSec) {
  const cleanLines = String(plainLyrics || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!cleanLines.length) return [];

  const total = Math.max(30, Number(durationSec) || cleanLines.length * 4);
  const step = Number((total / cleanLines.length).toFixed(2));

  return cleanLines.map((line, idx) => ({
    time: Number((idx * step).toFixed(2)),
    endTime: Number(((idx + 1) * step).toFixed(2)),
    original: line,
    hinglish: line,
    hindi: line,
    english: line,
    cue: idx === 0 ? 'LRCLIB Plain Sync' : undefined,
  }));
}

/**
 * Fetches real-time synced `.LRC` lyrics from LRCLIB API.
 * Checks `/api/get` first, and on 404 falls back to `/api/search`.
 */
export async function fetchSyncedLyrics(trackName, artistName, durationSec = 180) {
  const cleanTrack = String(trackName || '').trim();
  const cleanArtist = String(artistName || '').trim();
  if (!cleanTrack) return [];

  try {
    const getUrl = `${LRCLIB_BASE_URL}/get?artist_name=${encodeURIComponent(
      cleanArtist
    )}&track_name=${encodeURIComponent(cleanTrack)}&duration=${Math.round(
      Number(durationSec) || 180
    )}`;

    const res = await fetch(getUrl);
    if (res.ok) {
      const data = await res.json();
      if (data?.syncedLyrics) {
        const parsed = parseLrcToTimestamps(data.syncedLyrics);
        if (parsed.length > 0) return parsed;
      }
      if (data?.plainLyrics) {
        return buildTimedLinesFromPlain(data.plainLyrics, durationSec);
      }
    }
  } catch {
    // Proceed to search fallback
  }

  try {
    const searchUrl = `${LRCLIB_BASE_URL}/search?q=${encodeURIComponent(
      `${cleanTrack} ${cleanArtist}`.trim()
    )}`;
    const searchRes = await fetch(searchUrl);
    if (!searchRes.ok) return [];
    const items = await searchRes.json();
    if (!Array.isArray(items) || items.length === 0) return [];

    const withSynced = items.find((it) => typeof it?.syncedLyrics === 'string' && it.syncedLyrics.trim());
    if (withSynced) {
      const parsed = parseLrcToTimestamps(withSynced.syncedLyrics);
      if (parsed.length > 0) return parsed;
    }

    const withPlain = items.find((it) => typeof it?.plainLyrics === 'string' && it.plainLyrics.trim());
    if (withPlain) {
      return buildTimedLinesFromPlain(withPlain.plainLyrics, durationSec);
    }
  } catch {
    // Graceful empty fallback
  }

  return [];
}

/**
 * Fetches diverse live artists & bands from Audius + iTunes (Bollywood/Hindi/Punjabi/Rock)
 * to dynamically populate the Singers and Bands dashboards.
 */
export async function fetchDynamicArtistsAndBands() {
  const [audiusResult, bollywoodResult, bandResult] = await Promise.allSettled([
    getTrendingTracks(12),
    searchGlobalCatalog('Arijit Singh Diljit Dosanjh', 12, 'IN'),
    searchGlobalCatalog('Coldplay Imagine Dragons Linkin Park', 12, 'US'),
  ]);

  const audiusTracks = audiusResult.status === 'fulfilled' ? audiusResult.value : [];
  const bollywoodTracks = bollywoodResult.status === 'fulfilled' ? bollywoodResult.value : [];
  const bandTracks = bandResult.status === 'fulfilled' ? bandResult.value : [];

  return {
    audiusTracks,
    bollywoodTracks,
    bandTracks,
  };
}
