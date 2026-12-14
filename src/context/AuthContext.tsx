import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../firebase/config';
import { upsertUserProfile } from '../firebase/firestoreService';

export interface SwarUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  isDemoUser?: boolean;
}

interface AuthContextValue {
  user: SwarUser | null;
  loading: boolean;
  isFirebaseReady: boolean;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SwarUser | null>(() => {
    try {
      const saved = localStorage.getItem('swar-demo-user');
      return saved ? (JSON.parse(saved) as SwarUser) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        const mapped: SwarUser = {
          uid: fbUser.uid,
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'SWAR Creator',
          email: fbUser.email || '',
          photoURL: fbUser.photoURL || '',
        };
        setUser(mapped);
        upsertUserProfile(mapped).catch(() => {});
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      const demoUser: SwarUser = {
        uid: 'demo-google-user',
        displayName: 'Nova Creator',
        email: 'nova@swar.studio',
        photoURL: '',
        isDemoUser: true,
      };
      localStorage.setItem('swar-demo-user', JSON.stringify(demoUser));
      setUser(demoUser);
      setIsAuthModalOpen(false);
      return;
    }

    const cred = await signInWithPopup(auth, googleProvider);
    await upsertUserProfile({
      uid: cred.user.uid,
      displayName: cred.user.displayName,
      email: cred.user.email,
      photoURL: cred.user.photoURL,
    });
    setIsAuthModalOpen(false);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!isFirebaseConfigured || !auth) {
      const demoUser: SwarUser = {
        uid: `demo-${Date.now()}`,
        displayName: email.split('@')[0] || 'SWAR Listener',
        email,
        photoURL: '',
        isDemoUser: true,
      };
      localStorage.setItem('swar-demo-user', JSON.stringify(demoUser));
      setUser(demoUser);
      setIsAuthModalOpen(false);
      return;
    }

    const cred = await signInWithEmailAndPassword(auth, email, password);
    await upsertUserProfile({
      uid: cred.user.uid,
      displayName: cred.user.displayName,
      email: cred.user.email,
      photoURL: cred.user.photoURL,
    });
    setIsAuthModalOpen(false);
  }, []);

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      if (!isFirebaseConfigured || !auth) {
        const demoUser: SwarUser = {
          uid: `demo-${Date.now()}`,
          displayName: name.trim() || email.split('@')[0] || 'SWAR Creator',
          email,
          photoURL: '',
          isDemoUser: true,
        };
        localStorage.setItem('swar-demo-user', JSON.stringify(demoUser));
        setUser(demoUser);
        setIsAuthModalOpen(false);
        return;
      }

      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      await upsertUserProfile({
        uid: cred.user.uid,
        displayName: name.trim() || cred.user.displayName,
        email: cred.user.email,
        photoURL: cred.user.photoURL,
      });
      setIsAuthModalOpen(false);
    },
    []
  );

  const signOut = useCallback(async () => {
    localStorage.removeItem('swar-demo-user');
    if (isFirebaseConfigured && auth) {
      await firebaseSignOut(auth);
    }
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isFirebaseReady: isFirebaseConfigured,
      isAuthModalOpen,
      setIsAuthModalOpen,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      signOut,
    }),
    [
      user,
      loading,
      isAuthModalOpen,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
