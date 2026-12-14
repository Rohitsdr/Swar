/**
 * Browser-native Web Audio API utilities for WAV encoding, buffer decoding,
 * OfflineAudioContext ringtone slicing with fade automation, and duet mixing.
 */

export function encodeWavFromAudioBuffer(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataByteLength = length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // Linear PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // 16-bit
  writeString(36, 'data');
  view.setUint32(40, dataByteLength, true);

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(buffer.getChannelData(ch));
  }

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

/**
 * Generates a musical stereo AudioBuffer matching the track's BPM using OfflineAudioContext
 * when a remote MP3 cannot be fetched via CORS for client-side buffer slicing.
 */
async function synthesizeMusicalBackingBuffer(
  durationSec: number,
  bpm: number
): Promise<AudioBuffer> {
  const sampleRate = 44100;
  const safeDuration = Math.min(260, Math.max(20, durationSec));
  const offline = new OfflineAudioContext(2, Math.floor(safeDuration * sampleRate), sampleRate);

  const beatInterval = 60 / Math.max(60, bpm || 110);
  const chordRoots = [130.81, 146.83, 164.81, 123.47]; // C3, D3, E3, B2

  const master = offline.createGain();
  master.gain.value = 0.45;
  master.connect(offline.destination);

  let step = 0;
  for (let t = 0; t < safeDuration; t += beatInterval) {
    const chordHz = chordRoots[Math.floor(step / 4) % chordRoots.length];

    // Warm synth pad chord on downbeats
    if (step % 4 === 0) {
      [1, 1.25, 1.5].forEach((mult) => {
        const osc = offline.createOscillator();
        const g = offline.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(chordHz * mult * 2, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, Math.min(safeDuration, t + beatInterval * 3.8));
        osc.connect(g);
        g.connect(master);
        osc.start(t);
        osc.stop(Math.min(safeDuration, t + beatInterval * 3.9));
      });
    }

    // Bass pulse on each beat
    const bass = offline.createOscillator();
    const bassGain = offline.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(chordHz, t);
    bassGain.gain.setValueAtTime(0.28, t);
    bassGain.gain.exponentialRampToValueAtTime(0.001, Math.min(safeDuration, t + beatInterval * 0.85));
    bass.connect(bassGain);
    bassGain.connect(master);
    bass.start(t);
    bass.stop(Math.min(safeDuration, t + beatInterval * 0.9));

    step++;
  }

  return offline.startRendering();
}

export async function decodeTrackToAudioBuffer(
  audioUrl: string,
  durationHint: number,
  bpm: number
): Promise<AudioBuffer> {
  const ctx = new AudioContext();
  try {
    const response = await fetch(audioUrl);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const arrayBuffer = await response.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer);
    return decoded;
  } catch {
    return synthesizeMusicalBackingBuffer(durationHint, bpm);
  } finally {
    ctx.close().catch(() => {});
  }
}

export async function sliceAndFadeWithOfflineContext(
  sourceBuffer: AudioBuffer,
  startSec: number,
  endSec: number,
  fadeIn: boolean,
  fadeOut: boolean
): Promise<Blob> {
  const sampleRate = sourceBuffer.sampleRate;
  const clampedStart = Math.max(0, Math.min(startSec, sourceBuffer.duration - 1));
  const clampedEnd = Math.min(sourceBuffer.duration, Math.max(clampedStart + 1, endSec));
  const sliceDuration = clampedEnd - clampedStart;
  const frameCount = Math.max(1, Math.floor(sliceDuration * sampleRate));

  const offline = new OfflineAudioContext(
    Math.min(2, sourceBuffer.numberOfChannels),
    frameCount,
    sampleRate
  );

  const src = offline.createBufferSource();
  src.buffer = sourceBuffer;

  const gainNode = offline.createGain();
  gainNode.gain.setValueAtTime(fadeIn ? 0.001 : 1, 0);

  if (fadeIn) {
    const fadeInTime = Math.min(1.8, sliceDuration * 0.25);
    gainNode.gain.linearRampToValueAtTime(1, fadeInTime);
  }

  if (fadeOut) {
    const fadeOutTime = Math.min(2.0, sliceDuration * 0.25);
    const fadeOutStart = Math.max(0.1, sliceDuration - fadeOutTime);
    gainNode.gain.setValueAtTime(1, fadeOutStart);
    gainNode.gain.linearRampToValueAtTime(0.001, sliceDuration);
  }

  src.connect(gainNode);
  gainNode.connect(offline.destination);
  src.start(0, clampedStart, sliceDuration);

  const renderedBuffer = await offline.startRendering();
  return encodeWavFromAudioBuffer(renderedBuffer);
}

export async function mixDuetWithOfflineContext(
  beatBuffer: AudioBuffer,
  vocalBuffer: AudioBuffer,
  beatGainVal: number,
  vocalGainVal: number
): Promise<Blob> {
  const sampleRate = vocalBuffer.sampleRate;
  const mixDuration = Math.min(
    Math.max(vocalBuffer.duration, 2),
    Math.max(beatBuffer.duration, vocalBuffer.duration)
  );
  const frameCount = Math.floor(vocalBuffer.duration * sampleRate);

  const offline = new OfflineAudioContext(2, Math.max(1, frameCount), sampleRate);

  const beatSrc = offline.createBufferSource();
  beatSrc.buffer = beatBuffer;
  const beatGain = offline.createGain();
  beatGain.gain.value = beatGainVal;
  beatSrc.connect(beatGain);
  beatGain.connect(offline.destination);

  const vocalSrc = offline.createBufferSource();
  vocalSrc.buffer = vocalBuffer;
  const vocalGain = offline.createGain();
  vocalGain.gain.value = vocalGainVal;
  vocalSrc.connect(vocalGain);
  vocalGain.connect(offline.destination);

  beatSrc.start(0, 0, mixDuration);
  vocalSrc.start(0);

  const rendered = await offline.startRendering();
  return encodeWavFromAudioBuffer(rendered);
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
