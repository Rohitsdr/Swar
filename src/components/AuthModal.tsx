import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Mail, Lock, User, LogIn, Loader2 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export const AuthModal: React.FC = () => {
  const { theme } = useTheme();
  const {
    isAuthModalOpen,
    setIsAuthModalOpen,
    isFirebaseReady,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(name, email, password);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isAuthModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl"
        >
          <motion.div
            initial={{ scale: 0.94, y: 18 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: 12 }}
            className={`relative w-full max-w-md overflow-hidden rounded-3xl border ${theme.borderStrong} ${theme.surfaceElevated} p-6 shadow-2xl`}
          >
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${theme.accentBg} ${theme.accentGlow}`}>
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className={`font-display text-lg font-bold ${theme.textPrimary}`}>
                    {mode === 'login' ? 'Welcome back to SWAR' : 'Join the SWAR Studio'}
                  </h3>
                  <p className={`text-[11px] ${theme.textMuted}`}>
                    {isFirebaseReady
                      ? 'Firebase Auth • Sync likes, Vibe Skins & uploads'
                      : 'Demo Auth Mode (add VITE_FIREBASE_* keys in .env for cloud sync)'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(false)}
                className={`rounded-xl p-1.5 ${theme.textMuted} hover:text-white cursor-pointer`}
                aria-label="Close login modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Mode Switcher */}
            <div className={`mb-4 grid grid-cols-2 rounded-2xl border ${theme.border} bg-black/40 p-1`}>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg(null);
                }}
                className={`rounded-xl py-2 text-xs font-bold transition-colors cursor-pointer ${
                  mode === 'login' ? theme.accentBg : theme.textMuted
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMsg(null);
                }}
                className={`rounded-xl py-2 text-xs font-bold transition-colors cursor-pointer ${
                  mode === 'signup' ? theme.accentBg : theme.textMuted
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Google Sign-In Button */}
            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogle}
              className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-white/20 bg-white text-slate-950 py-2.5 text-xs font-bold hover:bg-zinc-200 transition-colors cursor-pointer disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="my-4 flex items-center gap-3 text-[11px] text-zinc-500">
              <span className="h-px flex-1 bg-white/10" />
              <span>or use email</span>
              <span className="h-px flex-1 bg-white/10" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'signup' && (
                <div className="relative">
                  <User className={`absolute left-3.5 top-3 h-4 w-4 ${theme.textMuted}`} />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Creator / Artist Name"
                    className={`w-full rounded-xl border ${theme.border} bg-black/45 pl-10 pr-3.5 py-2.5 text-sm ${theme.textPrimary} focus:outline-none`}
                  />
                </div>
              )}

              <div className="relative">
                <Mail className={`absolute left-3.5 top-3 h-4 w-4 ${theme.textMuted}`} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className={`w-full rounded-xl border ${theme.border} bg-black/45 pl-10 pr-3.5 py-2.5 text-sm ${theme.textPrimary} focus:outline-none`}
                />
              </div>

              <div className="relative">
                <Lock className={`absolute left-3.5 top-3 h-4 w-4 ${theme.textMuted}`} />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 chars)"
                  className={`w-full rounded-xl border ${theme.border} bg-black/45 pl-10 pr-3.5 py-2.5 text-sm ${theme.textPrimary} focus:outline-none`}
                />
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-bold ${theme.accentBg} ${theme.accentGlow} cursor-pointer disabled:opacity-60`}
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                <span>{mode === 'login' ? 'Sign In' : 'Create SWAR Account'}</span>
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
