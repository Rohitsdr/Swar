import type { FirebaseApp } from 'firebase/app';
import type { Auth, GoogleAuthProvider } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import type { FirebaseStorage } from 'firebase/storage';

export declare const isFirebaseConfigured: boolean;
export declare const app: FirebaseApp | null;
export declare const auth: Auth | null;
export declare const googleProvider: GoogleAuthProvider | null;
export declare const db: Firestore | null;
export declare const storage: FirebaseStorage | null;
