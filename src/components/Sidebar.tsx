import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Compass,
  Flame,
  Mic,
  Users,
  ListMusic,
  Heart,
  Scissors,
  UploadCloud,
  Wand2,
  Radio,
  Paintbrush,
  ChevronDown,
} from 'lucide-react';
import { NavSection } from '../types/music';
import { useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { BrandLogo } from './BrandLogo';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
}

interface SidebarItem {
  id: NavSection;
  label: string;
  icon: React.FC<{ className?: string }>;
  count?: number;
}

interface SidebarGroup {
  key: 'menu' | 'explore' | 'studio';
  title: string;
  badge?: string;
  highlighted?: boolean;
  items: SidebarItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({ activeSection, onSelectSection }) => {
  const { theme } = useTheme();
  const { likedTrackIds, ringtones, savedDuets, playlists } = useAudio();

  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({
    menu: false,
    explore: false,
    studio: false,
  });

  const toggleGroup = (key: string) => {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const groups: SidebarGroup[] = [
    {
      key: 'menu',
      title: 'MENU',
      items: [
        { id: 'home', label: 'Home', icon: Home },
        { id: 'discover', label: 'Discover', icon: Compass },
        { id: 'trending', label: 'Trending Vibes', icon: Flame },
      ],
    },
    {
      key: 'explore',
      title: 'EXPLORE & LIBRARY',
      items: [
        { id: 'singers', label: 'Singers', icon: Mic },
        { id: 'bands', label: 'Bands', icon: Users },
        { id: 'playlists', label: 'Playlists', icon: ListMusic, count: playlists.length },
        { id: 'liked', label: 'Liked Songs', icon: Heart, count: likedTrackIds.length },
        { id: 'ringtones', label: 'Ringtone Vault', icon: Scissors, count: ringtones.length },
      ],
    },
    {
      key: 'studio',
      title: 'CREATOR & SINGER STUDIO',
      badge: 'STUDIO',
      highlighted: true,
      items: [
        { id: 'studio-upload', label: 'Upload Track', icon: UploadCloud },
        { id: 'studio-ai', label: 'AI Lyrics Sync', icon: Wand2 },
        { id: 'studio-duets', label: 'Open-Verse Duets', icon: Radio, count: savedDuets.length },
        { id: 'studio-vibes', label: 'Vibe Skin Builder', icon: Paintbrush },
      ],
    },
  ];

  const mobileNavItems: {
    id: NavSection;
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'discover', label: 'Discover', icon: Compass },
    { id: 'trending', label: 'Trending', icon: Flame },
    { id: 'singers', label: 'Singers', icon: Mic },
    { id: 'liked', label: 'Library', icon: Heart },
    { id: 'studio-upload', label: 'Studio', icon: UploadCloud },
  ];

  return (
    <>
      {/* Sleek 260px Fixed Spotify/Linear-style Left Sidebar */}
      <aside
        className={`hidden md:flex w-[260px] shrink-0 flex-col border-r ${theme.border} ${theme.surfaceElevated} select-none`}
      >
        {/* Top-Left Brand Lockup */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-white/[0.06]">
          <button
            type="button"
            onClick={() => onSelectSection('home')}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <BrandLogo
              size={34}
              className="transition-transform duration-200 group-hover:scale-105"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display text-base font-extrabold tracking-tight text-white">
                  SWAR
                </span>
                <span className="rounded bg-[#3B82F6]/15 border border-[#3B82F6]/30 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-[#60A5FA]">
                  PRO
                </span>
              </div>
              <p className="text-[10px] text-zinc-500 font-medium">Audio & Vocal Platform</p>
            </div>
          </button>
        </div>

        {/* Scrollable 3-Section Collapsible Navigation */}
        <nav
          aria-label="Primary Sidebar Navigation"
          className="flex-1 overflow-y-auto px-3 py-3 space-y-4"
        >
          {groups.map((group) => {
            const isCollapsed = Boolean(collapsed[group.key]);
            return (
              <div
                key={group.key}
                className={
                  group.highlighted
                    ? 'rounded-2xl border border-[#3B82F6]/20 bg-[#3B82F6]/[0.04] p-2'
                    : 'px-0.5'
                }
              >
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  className="flex w-full items-center justify-between px-2 py-1.5 text-left cursor-pointer group"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`text-[10px] font-bold tracking-[0.08em] uppercase truncate ${
                        group.highlighted ? 'text-[#60A5FA]' : 'text-zinc-500'
                      } group-hover:text-zinc-300 transition-colors`}
                    >
                      {group.title}
                    </span>
                    {group.badge && (
                      <span className="shrink-0 rounded-full bg-[#3B82F6] px-1.5 py-0.5 text-[8px] font-extrabold tracking-wider text-white">
                        {group.badge}
                      </span>
                    )}
                  </div>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 text-zinc-500 transition-transform duration-200 ${
                      isCollapsed ? '-rotate-90' : 'rotate-0'
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {!isCollapsed && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className="overflow-hidden mt-1 space-y-0.5"
                    >
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const isActive = activeSection === item.id;
                        return (
                          <motion.button
                            key={item.id}
                            whileTap={{ scale: 0.98 }}
                            type="button"
                            onClick={() => onSelectSection(item.id)}
                            className={`group relative flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[#1F1F26] text-white'
                                : 'text-zinc-400 hover:bg-[#17171C] hover:text-zinc-100'
                            }`}
                          >
                            {isActive && (
                              <motion.span
                                layoutId="sidebar-electric-rail"
                                transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                                className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[#3B82F6]"
                              />
                            )}
                            <span className="flex items-center gap-2.5 min-w-0 pl-1">
                              <Icon
                                className={`h-4 w-4 shrink-0 transition-colors ${
                                  isActive
                                    ? 'text-[#3B82F6]'
                                    : 'text-zinc-500 group-hover:text-zinc-300'
                                }`}
                              />
                              <span className="truncate">{item.label}</span>
                            </span>
                            {typeof item.count === 'number' && (
                              <span
                                className={`ml-2 rounded-md px-1.5 py-0.5 text-[10px] font-mono-code ${
                                  isActive
                                    ? 'bg-[#3B82F6]/20 text-[#60A5FA]'
                                    : 'bg-white/[0.04] text-zinc-500'
                                }`}
                              >
                                {item.count}
                              </span>
                            )}
                          </motion.button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        {/* Bottom Minimal Status Footer */}
        <div className="border-t border-white/[0.07] px-4 py-3">
          <div className="flex items-center justify-between text-[11px] text-zinc-500">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3B82F6]" />
              Web Audio DSP Ready
            </span>
            <span className="font-mono-code text-[10px] text-zinc-600">v2.6</span>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className={`fixed bottom-0 left-0 right-0 z-40 flex md:hidden items-center justify-around border-t ${theme.border} ${theme.surfaceElevated} px-1 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]`}
      >
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`relative flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-medium transition-colors cursor-pointer ${
                isActive ? 'text-white' : 'text-zinc-500'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="mobile-electric-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-[#3B82F6]/20 border border-[#3B82F6]/35"
                />
              )}
              <Icon className={`relative z-10 h-4 w-4 ${isActive ? 'text-[#3B82F6]' : ''}`} />
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
