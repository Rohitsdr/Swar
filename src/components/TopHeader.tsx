import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Sparkles,
  Palette,
  Check,
  X,
  Globe,
  Play,
  LogIn,
  LogOut,
  Loader2,
  Music2,
} from 'lucide-react';
import { THEME_LIST, useTheme } from '../context/ThemeContext';
import { useAudio } from '../context/AudioContext';
import { useAuth } from '../context/AuthContext';
import { Track } from '../types/music';
import { searchHybridPublicCatalog } from '../services/musicCatalogService';
import { CoverArt } from './CoverArt';
import { BrandLogo } from './BrandLogo';

interface TopHeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  searchQuery,
  onSearchChange,
}) => {
  const { theme, themeId, setThemeId } = useTheme();
  const {
    tracks,
    playTrack,
    playExternalTrack,
    setIsVibePlayerOpen,
  } = useAudio();
  const { user, setIsAuthModalOpen, signOut } = useAuth();

  const [themesDropdownOpen, setThemesDropdownOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [externalResults, setExternalResults] = useState<Track[]>([]);
  const [searchingExternal, setSearchingExternal] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const themeMenuRef = useRef<HTMLDivElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchContainerRef.current && !searchContainerRef.current.contains(target)) {
        setSearchFocused(false);
      }
      if (themeMenuRef.current && !themeMenuRef.current.contains(target)) {
        setThemesDropdownOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleDocClick);
    return () => document.removeEventListener('mousedown', handleDocClick);
  }, []);

  // Debounced Hybrid Search (Audius Full Tracks + iTunes Global Catalog)
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setExternalResults([]);
      setSearchError(null);
      setSearchingExternal(false);
      return;
    }

    let cancelled = false;
    setSearchingExternal(true);
    setSearchError(null);

    const timer = window.setTimeout(async () => {
      try {
        const res = await searchHybridPublicCatalog(q);
        if (!cancelled) {
          setExternalResults(res.blended);
        }
      } catch {
        if (!cancelled) {
          setSearchError('Could not reach external music APIs.');
          setExternalResults([]);
        }
      } finally {
        if (!cancelled) {
          setSearchingExternal(false);
        }
      }
    }, 340);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery]);

  const internalMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return tracks
      .filter(
        (t) =>
          !t.isExternal &&
          (t.title.toLowerCase().includes(q) ||
            t.artistName.toLowerCase().includes(q) ||
            t.genre.toLowerCase().includes(q))
      )
      .slice(0, 4);
  }, [tracks, searchQuery]);

  const showDropdown = searchFocused && searchQuery.trim().length > 0;

  return (
    <header
      className={`sticky top-0 z-30 border-b ${theme.border} ${theme.surfaceElevated} px-4 py-3 sm:px-6`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        {/* Mobile-only compact brand */}
        <div className="flex md:hidden items-center gap-2 shrink-0">
          <BrandLogo size={28} />
          <span className="font-display text-sm font-bold text-white">SWAR</span>
        </div>

        {/* Minimal Global Hybrid Search Bar */}
        <div ref={searchContainerRef} className="relative flex-1 max-w-xl">
          <div
            className={`relative flex items-center rounded-xl border ${theme.border} ${theme.surface} px-3.5 py-2 transition-colors focus-within:border-[#3B82F6]/60`}
          >
            <Search className="h-4 w-4 shrink-0 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Search tracks, artists, bands, or YouTube catalog..."
              className="ml-2.5 w-full bg-transparent text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            />
            {searchingExternal && (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin text-[#3B82F6]" />
            )}
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="ml-1 rounded-full p-0.5 text-zinc-500 hover:text-white cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Hybrid Global Search Dropdown */}
          <AnimatePresence>
            {showDropdown && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className={`absolute left-0 right-0 mt-2 max-h-[65vh] overflow-y-auto rounded-2xl border ${theme.borderStrong} ${theme.surfaceElevated} p-3 shadow-2xl z-50 space-y-3`}
              >
                <div>
                  <div className="px-1 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                    <Music2 className="h-3 w-3 text-[#3B82F6]" />
                    Library & Community ({internalMatches.length})
                  </div>
                  {internalMatches.length === 0 ? (
                    <p className="px-2 py-1.5 text-xs text-zinc-500">
                      No local tracks matched "{searchQuery}".
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {internalMatches.map((track) => (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => {
                            playTrack(track);
                            setIsVibePlayerOpen(true);
                            setSearchFocused(false);
                          }}
                          className="flex w-full items-center justify-between gap-2.5 rounded-xl p-2 text-left hover:bg-[#1F1F26] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <CoverArt
                              src={track.coverUrl}
                              alt={track.title}
                              gradient={track.fallbackGradient}
                              className="h-9 w-9 shrink-0 rounded-lg"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate text-white">
                                {track.title}
                              </div>
                              <div className="text-[11px] truncate text-zinc-400">
                                {track.artistName} • {track.genre}
                              </div>
                            </div>
                          </div>
                          <Play className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-t border-white/[0.07] pt-2.5">
                  <div className="flex items-center justify-between px-1 pb-1.5">
                    <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#60A5FA]">
                      <Globe className="h-3 w-3" />
                      Audius & iTunes Global Catalog ({externalResults.length})
                    </span>
                    <span className="text-[9px] font-mono-code text-zinc-500">
                      ZERO-KEY LIVE API
                    </span>
                  </div>

                  {searchingExternal ? (
                    <div className="space-y-1.5 py-1">
                      {[1, 2, 3].map((row) => (
                        <div
                          key={row}
                          className="flex items-center justify-between gap-2.5 rounded-xl bg-[#17171C] p-2 animate-pulse"
                        >
                          <div className="flex items-center gap-2.5 flex-1">
                            <div className="h-9 w-9 rounded-lg bg-white/10 shrink-0" />
                            <div className="space-y-1.5 flex-1">
                              <div className="h-3 w-2/3 rounded bg-white/10" />
                              <div className="h-2.5 w-1/2 rounded bg-white/5" />
                            </div>
                          </div>
                          <div className="h-5 w-16 rounded-md bg-white/10" />
                        </div>
                      ))}
                    </div>
                  ) : searchError ? (
                    <p className="px-2 py-2 text-xs text-rose-400">{searchError}</p>
                  ) : externalResults.length === 0 ? (
                    <p className="px-2 py-1.5 text-xs text-zinc-500">
                      No external matches found for "{searchQuery}".
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {externalResults.map((track) => {
                        const isAudius = track.externalSource === 'audius';
                        return (
                          <button
                            key={track.id}
                            type="button"
                            onClick={() => {
                              playExternalTrack(track, true);
                              setSearchFocused(false);
                            }}
                            className="flex w-full items-center justify-between gap-2.5 rounded-xl p-2 text-left hover:bg-[#1F1F26] transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <CoverArt
                                src={track.coverUrl}
                                alt={track.title}
                                gradient={track.fallbackGradient}
                                className="h-9 w-9 shrink-0 rounded-lg"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-semibold truncate text-white">
                                  {track.title}
                                </div>
                                <div className="text-[11px] truncate text-zinc-400">
                                  {track.artistName}
                                  {track.collectionName ? ` • ${track.collectionName}` : ''}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded-lg border px-2 py-0.5 text-[10px] font-bold ${
                                isAudius
                                  ? 'bg-[#3B82F6]/20 border-[#3B82F6]/40 text-[#60A5FA]'
                                  : 'bg-white/[0.06] border-white/[0.12] text-zinc-200'
                              }`}
                            >
                              {track.sourceBadge ?? (isAudius ? 'Full Track' : 'Global Catalog')}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: Minimal Theme/Vibe Quick Toggle + User Profile Pill */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Theme & Vibe Quick Toggle */}
          <div ref={themeMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setThemesDropdownOpen((o) => !o)}
              className={`flex items-center gap-2 rounded-xl border ${theme.border} ${theme.surface} ${theme.surfaceHover} px-3 py-2 text-xs font-medium text-white transition-colors cursor-pointer`}
              title="Switch visual theme or launch Vibe Stage"
            >
              <Palette className={`h-3.5 w-3.5 ${theme.accentText}`} />
              <span className="hidden sm:inline">{theme.name}</span>
            </button>

            <AnimatePresence>
              {themesDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.15 }}
                  className={`absolute right-0 mt-2 w-60 rounded-2xl border ${theme.borderStrong} ${theme.surfaceElevated} p-2 shadow-2xl z-50 space-y-1`}
                >
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Appearance Mood
                  </div>
                  {THEME_LIST.map((item) => {
                    const active = item.id === themeId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setThemeId(item.id);
                          setThemesDropdownOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                          active ? 'bg-[#1F1F26] text-white' : 'text-zinc-400 hover:bg-[#17171C] hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-3 w-3 rounded-full border border-white/20"
                            style={{ backgroundColor: item.swatchColors[1] }}
                          />
                          <div>
                            <div className="font-semibold">{item.name}</div>
                            <div className="text-[10px] text-zinc-500">{item.badge}</div>
                          </div>
                        </div>
                        {active && <Check className={`h-3.5 w-3.5 ${theme.accentText}`} />}
                      </button>
                    );
                  })}

                  <div className="border-t border-white/[0.07] pt-1.5 mt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setThemesDropdownOpen(false);
                        setIsVibePlayerOpen(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#60A5FA] hover:bg-[#3B82F6]/10 cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Open Centerpiece Vibe Stage</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* User Profile Pill */}
          {user ? (
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((o) => !o)}
                className={`flex items-center gap-2 rounded-full border ${theme.border} ${theme.surface} ${theme.surfaceHover} pl-1.5 pr-3 py-1 text-xs font-semibold text-white transition-colors cursor-pointer`}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#3B82F6] text-[11px] font-bold text-white">
                    {user.displayName.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden sm:inline max-w-[100px] truncate">
                  {user.displayName}
                </span>
              </button>

              {userMenuOpen && (
                <div
                  className={`absolute right-0 mt-2 w-52 rounded-2xl border ${theme.borderStrong} ${theme.surfaceElevated} p-2 shadow-2xl z-50 space-y-1`}
                >
                  <div className="px-2.5 py-1.5 border-b border-white/[0.07]">
                    <div className="text-xs font-bold truncate text-white">
                      {user.displayName}
                    </div>
                    <div className="text-[10px] truncate text-zinc-500">
                      {user.email}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      signOut();
                      setUserMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#0B0B0D] px-3.5 py-2 text-xs font-bold hover:bg-zinc-200 transition-colors cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
