import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, isFirebaseConfigured } from './config';

/**
 * Uploads an audio file, cover art, or custom Vibe background image to Firebase Storage
 * under `{folder}/{uid}/{timestamp}-{sanitizedName}`. Falls back to an object URL when
 * Firebase Storage keys are not yet configured in .env.
 */
export async function uploadMediaToStorage(file, folder = 'uploads', uid = 'guest') {
  if (!file) return '';

  if (!isFirebaseConfigured || !storage) {
    return URL.createObjectURL(file);
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${folder}/${uid}/${Date.now()}-${safeName}`;
  const fileRef = ref(storage, storagePath);

  await uploadBytes(fileRef, file, {
    contentType: file.type || 'application/octet-stream',
  });

  return getDownloadURL(fileRef);
}
