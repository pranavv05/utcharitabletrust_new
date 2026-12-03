/** Helpers for adding many photographs to the gallery at once. */

const imageExtension = /\.(jpe?g|png|webp|gif|heic|heif|bmp|tiff?)$/i;

/** Scales a size down to fit within `max` pixels on its longest side, never up. */
export function fitSize(width: number, height: number, max = 1600): {width: number; height: number} {
  const scale = Math.min(1, max / Math.max(width, height));
  return {width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale))};
}

/** A unique, URL-safe slug for a photograph so many with the same caption can coexist. */
export function photoSlug(caption: string, token: string): string {
  const base = caption
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 90);
  return (
    (base || 'photograph') +
    '-' +
    token
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 8)
  );
}

/** Only real image files are processed; everything else in a dropped selection is skipped. */
export const isImageFile = (file: {name: string; type: string}) =>
  file.type.startsWith('image/') || imageExtension.test(file.name);
