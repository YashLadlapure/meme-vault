export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

export function validateImage(file: { type: string; size: number }): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) return 'Use a JPG, PNG, GIF or WebP image';
  if (file.size > MAX_UPLOAD_BYTES) return 'Larger than 4 MB';
  return null;
}

export function titleFromFilename(name: string): string {
  return name
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim()
    .slice(0, 100);
}

export const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);
