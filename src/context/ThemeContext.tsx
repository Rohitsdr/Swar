import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { ThemeConfig, ThemeId } from '../types/music';

export const THEMES: Record<ThemeId, ThemeConfig> = {
  'obsidian-noir': {
    id: 'obsidian-noir',
    name: 'Obsidian Pro',
    tagline: 'Pro Obsidian #0B0B0D & Electric Blue #3B82F6',
    badge: 'PRO',
    appBg: 'bg-[#0B0B0D]',
    ambientOrbs: [
      'bg-[#3B82F6]/[0.04]',
      'bg-white/[0.015]',
      'bg-[#3B82F6]/[0.02]',
    ],
    surface: 'bg-[#17171C]',
    surfaceHover: 'hover:bg-[#1F1F26]',
    surfaceElevated: 'bg-[#111114]',
    border: 'border-white/[0.07]',
    borderStrong: 'border-white/[0.14]',
    textPrimary: 'text-white',
    textSecondary: 'text-zinc-300',
    textMuted: 'text-zinc-500',
    accentText: 'text-[#3B82F6]',
    accentBg: 'bg-[#3B82F6] text-white',
    accentBgHover: 'hover:bg-[#2563EB]',
    accentBorder: 'border-[#3B82F6]/50',
    accentGlow: 'shadow-[0_0_24px_rgba(59,130,246,0.22)]',
    pillBg: 'bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/30',
    gradientText: 'from-white via-zinc-100 to-zinc-400',
    progressFill: 'bg-[#3B82F6]',
    swatchColors: ['#0B0B0D', '#3B82F6', '#FFFFFF'],
  },
  'cyber-neon': {
    id: 'cyber-neon',
    name: 'Midnight Cobalt',
    tagline: 'Deep slate obsidian with electric cyan highlights',
    badge: 'CYAN',
    appBg: 'bg-[#080B12]',
    ambientOrbs: [
      'bg-cyan-500/[0.06]',
      'bg-blue-600/[0.05]',
      'bg-sky-400/[0.04]',
    ],
    surface: 'bg-[#121622]',
    surfaceHover: 'hover:bg-[#1A2030]',
    surfaceElevated: 'bg-[#0E121B]',
    border: 'border-white/[0.08]',
    borderStrong: 'border-cyan-400/35',
    textPrimary: 'text-white',
    textSecondary: 'text-slate-300',
    textMuted: 'text-slate-500',
    accentText: 'text-cyan-400',
    accentBg: 'bg-cyan-500 text-slate-950',
    accentBgHover: 'hover:bg-cyan-400',
    accentBorder: 'border-cyan-400/50',
    accentGlow: 'shadow-[0_0_24px_rgba(34,211,238,0.2)]',
    pillBg: 'bg-cyan-400/15 text-cyan-300 border-cyan-400/30',
    gradientText: 'from-white via-cyan-100 to-cyan-400',
    progressFill: 'bg-cyan-400',
    swatchColors: ['#080B12', '#22D3EE', '#FFFFFF'],
  },
  'lofi-sunset': {
    id: 'lofi-sunset',
    name: 'Lo-Fi Amber',
    tagline: 'Warm obsidian charcoal with studio amber accents',
    badge: 'WARM',
    appBg: 'bg-[#0D0B0A]',
    ambientOrbs: [
      'bg-amber-500/[0.05]',
      'bg-orange-500/[0.04]',
      'bg-stone-500/[0.03]',
    ],
    surface: 'bg-[#181513]',
    surfaceHover: 'hover:bg-[#221D1A]',
    surfaceElevated: 'bg-[#12100E]',
    border: 'border-white/[0.07]',
    borderStrong: 'border-amber-400/35',
    textPrimary: 'text-stone-50',
    textSecondary: 'text-stone-300',
    textMuted: 'text-stone-500',
    accentText: 'text-amber-400',
    accentBg: 'bg-amber-400 text-stone-950',
    accentBgHover: 'hover:bg-amber-300',
    accentBorder: 'border-amber-400/50',
    accentGlow: 'shadow-[0_0_24px_rgba(251,191,36,0.18)]',
    pillBg: 'bg-amber-400/15 text-amber-300 border-amber-400/30',
    gradientText: 'from-stone-50 via-amber-100 to-amber-400',
    progressFill: 'bg-amber-400',
    swatchColors: ['#0D0B0A', '#F59E0B', '#FFFFFF'],
  },
  'frosted-glass': {
    id: 'frosted-glass',
    name: 'Frosted Slate',
    tagline: 'Crisp dark slate with pure silver glass depth',
    badge: 'SLATE',
    appBg: 'bg-[#0C0E12]',
    ambientOrbs: [
      'bg-slate-200/[0.04]',
      'bg-blue-400/[0.03]',
      'bg-slate-400/[0.03]',
    ],
    surface: 'bg-[#161920]/90 backdrop-blur-xl',
    surfaceHover: 'hover:bg-[#1E222B]',
    surfaceElevated: 'bg-[#111318]/95 backdrop-blur-2xl',
    border: 'border-white/[0.08]',
    borderStrong: 'border-white/25',
    textPrimary: 'text-white',
    textSecondary: 'text-slate-300',
    textMuted: 'text-slate-500',
    accentText: 'text-white',
    accentBg: 'bg-white text-slate-950',
    accentBgHover: 'hover:bg-zinc-200',
    accentBorder: 'border-white/45',
    accentGlow: 'shadow-[0_0_22px_rgba(255,255,255,0.14)]',
    pillBg: 'bg-white/10 text-white border-white/20',
    gradientText: 'from-white via-slate-200 to-slate-400',
    progressFill: 'bg-white',
    swatchColors: ['#0C0E12', '#E2E8F0', '#3B82F6'],
  },
};

export const THEME_LIST: ThemeConfig[] = [
  THEMES['obsidian-noir'],
  THEMES['cyber-neon'],
  THEMES['lofi-sunset'],
  THEMES['frosted-glass'],
];

interface ThemeContextValue {
  themeId: ThemeId;
  theme: ThemeConfig;
  setThemeId: (id: ThemeId) => void;
  visualizerStyle: 'bars' | 'wave' | 'orbit';
  setVisualizerStyle: (style: 'bars' | 'wave' | 'orbit') => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeId, setThemeId] = useState<ThemeId>(() => {
    const saved = localStorage.getItem('swar-theme-v2') as ThemeId | null;
    return saved && THEMES[saved] ? saved : 'obsidian-noir';
  });

  const [visualizerStyle, setVisualizerStyle] = useState<'bars' | 'wave' | 'orbit'>('bars');

  useEffect(() => {
    localStorage.setItem('swar-theme-v2', themeId);
    document.documentElement.setAttribute('data-swar-theme', themeId);
  }, [themeId]);

  const value = useMemo(
    () => ({
      themeId,
      theme: THEMES[themeId],
      setThemeId,
      visualizerStyle,
      setVisualizerStyle,
    }),
    [themeId, visualizerStyle]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
