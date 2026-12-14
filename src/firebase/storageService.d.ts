export function uploadMediaToStorage(
  file: File,
  folder?: 'songs' | 'covers' | 'vibes' | 'uploads',
  uid?: string
): Promise<string>;
