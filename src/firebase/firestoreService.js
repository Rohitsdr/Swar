import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  increment,
  serverTimestamp,
  query,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './config';

export async function upsertUserProfile(user) {
  if (!isFirebaseConfigured || !db || !user?.uid) return;
  const userRef = doc(db, 'users', user.uid);
  await setDoc(
    userRef,
    {
      uid: user.uid,
      displayName: user.displayName || 'SWAR Creator',
      email: user.email || '',
      photoURL: user.photoURL || '',
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function syncUserLikesToFirestore(uid, likedTrackIds) {
  if (!isFirebaseConfigured || !db || !uid) return;
  const userRef = doc(db, 'users', uid);
  await setDoc(
    userRef,
    {
      likedTrackIds,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function fetchSongsFromFirestore() {
  if (!isFirebaseConfigured || !db) return [];
  try {
    const q = query(collection(db, 'songs'), orderBy('createdAt', 'desc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    return [];
  }
}

export async function saveSongToFirestore(track, uid = 'anonymous') {
  if (!isFirebaseConfigured || !db) return;
  const songRef = doc(db, 'songs', track.id);
  await setDoc(songRef, {
    ...track,
    uploadedBy: uid,
    createdAt: serverTimestamp(),
  });
}

export async function fetchVibeSkinsFromFirestore() {
  if (!isFirebaseConfigured || !db) return [];
  try {
    const q = query(collection(db, 'vibeSkins'), orderBy('likes', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data(), likedByMe: false }));
  } catch {
    return [];
  }
}

export async function saveVibeSkinToFirestore(preset, uid = 'anonymous') {
  if (!isFirebaseConfigured || !db) return;
  const ref = doc(db, 'vibeSkins', preset.id);
  await setDoc(ref, {
    ...preset,
    authorUid: uid,
    createdAtServer: serverTimestamp(),
  });
}

export async function toggleVibeSkinLikeInFirestore(presetId, delta) {
  if (!isFirebaseConfigured || !db) return;
  const ref = doc(db, 'vibeSkins', presetId);
  try {
    await updateDoc(ref, {
      likes: increment(delta),
    });
  } catch {
    // Preset may only exist locally
  }
}

export async function fetchPlaylistsFromFirestore() {
  if (!isFirebaseConfigured || !db) return [];
  try {
    const q = query(collection(db, 'playlists'), orderBy('createdAt', 'desc'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    return [];
  }
}

export async function savePlaylistToFirestore(playlist, uid = 'anonymous') {
  if (!isFirebaseConfigured || !db) return;
  const ref = doc(db, 'playlists', playlist.id);
  await setDoc(
    ref,
    {
      ...playlist,
      ownerUid: uid,
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
}
