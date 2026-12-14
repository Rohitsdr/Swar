import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { AudioProvider, useAudio } from './context/AudioContext';
import { AuthModal } from './components/AuthModal';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { BottomPlayer } from './components/BottomPlayer';
import { KaraokeOverlay } from './components/KaraokeOverlay';
import { VibePlayerStage } from './components/VibePlayerStage';
import { RingtoneClipperModal } from './components/RingtoneClipperModal';
import { DuetStudioModal } from './components/DuetStudioModal';
import { PlaylistDetailView } from './components/PlaylistDetailView';
import { HomeView } from './views/HomeView';
import { DiscoverView } from './views/DiscoverView';
import { TrendingView } from './views/TrendingView';
import { LibraryView } from './views/LibraryView';
import { SingersView } from './views/SingersView';
import { BandsView } from './views/BandsView';
import { PlaylistsView } from './views/PlaylistsView';
import { StudioView } from './views/StudioView';
import { NavSection } from './types/music';

const AppShell: React.FC = () => {
  const { theme } = useTheme();
  const { coverColors, activeDetailPlaylist, closeDetailPlaylist } = useAudio();
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const handleSelectSection = (section: NavSection) => {
    closeDetailPlaylist();
    setActiveSection(section);
  };

  return (
    <div
      className={`relative flex h-screen w-full overflow-hidden ${theme.appBg} ${theme.textPrimary} transition-colors duration-300`}
    >
      {/* Dynamic Cover-Art GPU Ambient Lighting Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute -right-36 -top-36 h-[32rem] w-[32rem] rounded-full blur-[150px] opacity-[0.12] animate-ambient-a transition-colors duration-1000"
          style={{
            background: `radial-gradient(circle, ${coverColors[0]}, transparent 70%)`,
          }}
        />
        <div
          className="absolute bottom-0 left-1/4 h-96 w-96 rounded-full blur-[140px] opacity-[0.09] animate-ambient-b transition-colors duration-1000"
          style={{
            background: `radial-gradient(circle, ${coverColors[1]}, transparent 70%)`,
          }}
        />
      </div>

      {/* Fixed 260px Spotify/Linear-style Left Sidebar & Mobile Bottom Nav */}
      <Sidebar activeSection={activeSection} onSelectSection={handleSelectSection} />

      {/* Main Content Area */}
      <div className="relative z-10 flex flex-1 flex-col min-w-0 overflow-hidden">
        <TopHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} />

        <main className="flex-1 overflow-y-auto px-4 pt-5 pb-36 sm:px-6 md:pb-28">
          <div className="mx-auto max-w-7xl">
            <AnimatePresence mode="wait">
              {activeDetailPlaylist ? (
                <PlaylistDetailView
                  key={`detail-${activeDetailPlaylist.id}`}
                  playlist={activeDetailPlaylist}
                  onBack={closeDetailPlaylist}
                />
              ) : (
                <motion.div
                  key={activeSection}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                >
                {activeSection === 'home' && (
                  <HomeView onNavigate={handleSelectSection} />
                )}
                {activeSection === 'discover' && (
                  <DiscoverView searchQuery={searchQuery} />
                )}
                {activeSection === 'trending' && (
                  <TrendingView searchQuery={searchQuery} />
                )}
                {activeSection === 'singers' && (
                  <SingersView searchQuery={searchQuery} />
                )}
                {activeSection === 'bands' && (
                  <BandsView searchQuery={searchQuery} />
                )}
                {activeSection === 'playlists' && (
                  <PlaylistsView searchQuery={searchQuery} />
                )}
                {activeSection === 'liked' && (
                  <LibraryView searchQuery={searchQuery} initialTab="liked" />
                )}
                {activeSection === 'ringtones' && (
                  <LibraryView searchQuery={searchQuery} initialTab="ringtones" />
                )}
                {activeSection === 'studio-upload' && (
                  <StudioView initialTab="upload" />
                )}
                {activeSection === 'studio-ai' && (
                  <StudioView initialTab="ai" />
                )}
                {activeSection === 'studio-duets' && (
                  <StudioView initialTab="duets" />
                )}
                {activeSection === 'studio-vibes' && (
                  <StudioView initialTab="vibes" />
                )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Persistent Floating Bottom Audio Player */}
      <BottomPlayer />

      {/* Fullscreen Interactive Multi-Language Karaoke Mode */}
      <KaraokeOverlay />

      {/* Centerpiece Vibe Player Stage & Canvas Visualizer */}
      <VibePlayerStage />

      {/* Quick Ringtone Clipper Modal */}
      <RingtoneClipperModal />

      {/* Sing & Duet Recording Studio Modal */}
      <DuetStudioModal />

      {/* Gen-Z Firebase Authentication Modal */}
      <AuthModal />
    </div>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AudioProvider>
          <AppShell />
        </AudioProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
