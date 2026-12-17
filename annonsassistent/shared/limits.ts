export const MAX_FILES = 20;
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const EXT_BY_MIME: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export const ERRORS = {
  noImages: 'Lägg till minst en bild',
  tooMany: `Högst ${MAX_FILES} bilder per artikel`,
  badFormat: 'Bildformatet stöds inte (använd JPG, PNG eller WebP)',
  tooBig: 'Bilden är för stor (högst 25 MB)',
};
