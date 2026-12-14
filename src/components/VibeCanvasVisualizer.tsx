import React, { useEffect, useRef } from 'react';
import { useAudio } from '../context/AudioContext';
import { VibeVisualizerStyle } from '../types/music';

interface VibeCanvasVisualizerProps {
  styleMode: VibeVisualizerStyle;
  accentHex?: string;
  beatTargetRef?: React.RefObject<HTMLDivElement | null>;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  isWhite: boolean;
}

export const VibeCanvasVisualizer: React.FC<VibeCanvasVisualizerProps> = ({
  styleMode,
  accentHex = '#3B82F6',
  beatTargetRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { isPlaying, getAudioFrequencyData, getAudioTimeDomainData } = useAudio();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (styleMode === 'off') {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (beatTargetRef?.current) {
        beatTargetRef.current.style.transform = 'scale(1)';
      }
      return;
    }

    const freqData = new Uint8Array(new ArrayBuffer(128));
    const timeData = new Uint8Array(new ArrayBuffer(128));

    const particles: Particle[] = Array.from({ length: 76 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0014,
      vy: -0.0005 - Math.random() * 0.0015,
      radius: 1.4 + Math.random() * 3.2,
      alpha: 0.3 + Math.random() * 0.65,
      isWhite: i % 3 === 0,
    }));

    let rafId = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = parent.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const drawRoundedBar = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, w, h, r);
      } else {
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
      }
      ctx.fill();
    };

    const drawFrequencyHorizon = (width: number, height: number, intensityBoost = 1) => {
      const barCount = 56;
      const barGap = 4;
      const totalWidth = Math.min(width * 0.88, 960);
      const startX = (width - totalWidth) / 2;
      const barWidth = Math.max(2, (totalWidth - barGap * (barCount - 1)) / barCount);

      for (let i = 0; i < barCount; i++) {
        const binIdx = Math.floor((i / barCount) * 76);
        const raw = freqData[binIdx] / 255;
        const barH = Math.max(4, raw * Math.min(height * 0.24, 145) * intensityBoost);
        const x = startX + i * (barWidth + barGap);
        const y = height - barH - 16;

        // Crisp Electric Blue (#3B82F6) & Pure White gradient bars
        const grad = ctx.createLinearGradient(x, y, x, height - 16);
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.38, accentHex);
        grad.addColorStop(1, 'rgba(59,130,246,0.06)');

        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.24 + raw * 0.65;
        drawRoundedBar(x, y, barWidth, barH, Math.min(barWidth / 2, barH / 2));
      }
      ctx.globalAlpha = 1;
    };

    const render = () => {
      const width = canvas.clientWidth || window.innerWidth;
      const height = canvas.clientHeight || window.innerHeight;

      ctx.clearRect(0, 0, width, height);

      getAudioFrequencyData(freqData);
      getAudioTimeDomainData(timeData);

      let bassSum = 0;
      for (let i = 0; i < 12; i++) bassSum += freqData[i];
      const bassEnergy = bassSum / (12 * 255);

      // Drive 60fps GPU beat pulse directly on the album art element
      if (beatTargetRef?.current) {
        const scale = isPlaying ? 1 + bassEnergy * 0.068 : 1;
        beatTargetRef.current.style.transform = `scale3d(${scale.toFixed(4)}, ${scale.toFixed(
          4
        )}, 1)`;
      }

      if (styleMode === 'waveform') {
        drawFrequencyHorizon(width, height, 0.78);

        ctx.save();
        const sliceWidth = width / (timeData.length - 1);
        const centerY = height * 0.5;
        const ampScale = Math.min(height * 0.25, 155) * (isPlaying ? 1 : 0.22);

        // Primary Electric Blue wave
        ctx.lineWidth = 2.8 + bassEnergy * 2.2;
        ctx.strokeStyle = accentHex;
        ctx.shadowColor = accentHex;
        ctx.shadowBlur = 18 + bassEnergy * 22;

        ctx.beginPath();
        for (let i = 0; i < timeData.length; i++) {
          const normalized = (timeData[i] - 128) / 128;
          const x = i * sliceWidth;
          const y = centerY + normalized * ampScale;
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            const prevX = (i - 1) * sliceWidth;
            const prevNorm = (timeData[i - 1] - 128) / 128;
            const prevY = centerY + prevNorm * ampScale;
            ctx.quadraticCurveTo(prevX, prevY, (prevX + x) / 2, (prevY + y) / 2);
          }
        }
        ctx.stroke();

        // Crisp Pure White harmonic overtone wave
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = '#FFFFFF';
        ctx.shadowColor = '#FFFFFF';
        ctx.shadowBlur = 10;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < timeData.length; i++) {
          const normalized = (timeData[i] - 128) / 128;
          const x = i * sliceWidth;
          const y = centerY - normalized * ampScale * 0.55;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      } else if (styleMode === 'circular') {
        drawFrequencyHorizon(width, height, 0.58);

        const cx = width / 2;
        const cy = height * 0.45;
        const baseRadius = Math.min(width, height) * 0.16 + bassEnergy * 28;
        const bars = 72;

        ctx.save();
        ctx.globalAlpha = 0.3 + bassEnergy * 0.45;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.arc(cx, cy, baseRadius * 0.85, 0, Math.PI * 2);
        ctx.stroke();

        for (let i = 0; i < bars; i++) {
          const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;
          const bin = Math.floor((i / bars) * 64);
          const norm = freqData[bin] / 255;
          const mag = norm * (Math.min(width, height) * 0.14);
          const x1 = cx + Math.cos(angle) * baseRadius;
          const y1 = cy + Math.sin(angle) * baseRadius;
          const x2 = cx + Math.cos(angle) * (baseRadius + mag + 6);
          const y2 = cy + Math.sin(angle) * (baseRadius + mag + 6);

          ctx.strokeStyle = i % 3 === 0 ? '#FFFFFF' : accentHex;
          ctx.shadowColor = accentHex;
          ctx.shadowBlur = 16;
          ctx.globalAlpha = 0.45 + norm * 0.55;
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
        ctx.restore();
      } else if (styleMode === 'particles') {
        drawFrequencyHorizon(width, height, 0.92);

        ctx.save();
        const speedBoost = 1 + bassEnergy * (isPlaying ? 4.0 : 0.4);
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const bin = freqData[i % 64] / 255;
          p.x += p.vx * speedBoost;
          p.y += p.vy * speedBoost;

          if (p.y < -0.05) {
            p.y = 1.05;
            p.x = Math.random();
          }
          if (p.x < -0.05) p.x = 1.05;
          if (p.x > 1.05) p.x = -0.05;

          const px = p.x * width;
          const py = p.y * height;
          const r = p.radius * (1 + bin * 1.9);

          ctx.globalAlpha = Math.min(0.95, p.alpha * (0.5 + bin * 0.85));
          ctx.fillStyle = p.isWhite ? '#FFFFFF' : accentHex;
          ctx.shadowColor = p.isWhite ? '#FFFFFF' : accentHex;
          ctx.shadowBlur = 10 + bin * 16;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [styleMode, accentHex, isPlaying, getAudioFrequencyData, getAudioTimeDomainData, beatTargetRef]);

  if (styleMode === 'off') return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
};
