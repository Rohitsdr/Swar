/**
 * Extracts dominant primary & secondary RGB hex colors from cover artwork
 * using an offscreen HTML5 Canvas, with instant fallback to the track's palette.
 */
export async function extractDominantColors(
  imageUrl: string,
  fallback: [string, string, string?]
): Promise<[string, string]> {
  const safeFallback: [string, string] = [
    fallback?.[0] || '#3B82F6',
    fallback?.[1] || '#1D4ED8',
  ];

  if (!imageUrl) return safeFallback;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    const timeoutId = window.setTimeout(() => resolve(safeFallback), 2200);

    img.onload = () => {
      window.clearTimeout(timeoutId);
      try {
        const canvas = document.createElement('canvas');
        const size = 24;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(safeFallback);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;

        const buckets = new Map<string, { r: number; g: number; b: number; count: number; score: number }>();
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 128) continue;

          // Quantize to 24-step color buckets
          const qr = Math.round(r / 24) * 24;
          const qg = Math.round(g / 24) * 24;
          const qb = Math.round(b / 24) * 24;
          const key = `${qr},${qg},${qb}`;

          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const saturation = max === 0 ? 0 : (max - min) / max;
          const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          // Prefer vibrant mid-tone colors over pure black/white
          const weight =
            1 + saturation * 2.5 + (luminance > 0.12 && luminance < 0.88 ? 1.2 : 0);

          const existing = buckets.get(key);
          if (existing) {
            existing.r += r;
            existing.g += g;
            existing.b += b;
            existing.count += 1;
            existing.score += weight;
          } else {
            buckets.set(key, { r, g, b, count: 1, score: weight });
          }
        }

        const ranked = Array.from(buckets.values()).sort((a, b) => b.score - a.score);
        if (ranked.length === 0) {
          resolve(safeFallback);
          return;
        }

        const toHex = (bucket: { r: number; g: number; b: number; count: number }) => {
          const rr = Math.min(255, Math.round(bucket.r / bucket.count))
            .toString(16)
            .padStart(2, '0');
          const gg = Math.min(255, Math.round(bucket.g / bucket.count))
            .toString(16)
            .padStart(2, '0');
          const bb = Math.min(255, Math.round(bucket.b / bucket.count))
            .toString(16)
            .padStart(2, '0');
          return `#${rr}${gg}${bb}`;
        };

        const primary = toHex(ranked[0]);
        const secondary = ranked[1] ? toHex(ranked[1]) : safeFallback[1];
        resolve([primary, secondary]);
      } catch {
        resolve(safeFallback);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timeoutId);
      resolve(safeFallback);
    };

    img.src = imageUrl;
  });
}
