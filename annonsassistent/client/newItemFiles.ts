import { parsePrice } from '../shared/domain.ts';
import { ERRORS, EXT_BY_MIME, MAX_FILE_BYTES, MAX_FILES } from '../shared/limits.ts';

const key = (f: File) => `${f.name}|${f.size}|${f.lastModified}`;

/** Lägger till nya bilder efter de tidigare, utan dubbletter. */
export function mergeFiles(existing: File[], added: File[]): File[] {
  const seen = new Set(existing.map(key));
  return [...existing, ...added.filter((f) => !seen.has(key(f)) && seen.add(key(f)))];
}

/** Samma kontroller som servern, men innan något laddas upp. null = allt ok. */
export function validateNewItem({ price, files }: { price: string; files: File[] }): string | null {
  if (files.length === 0) return ERRORS.noImages;
  if (files.length > MAX_FILES) return ERRORS.tooMany;
  if (files.some((f) => !EXT_BY_MIME[f.type])) return ERRORS.badFormat;
  if (files.some((f) => f.size > MAX_FILE_BYTES)) return ERRORS.tooBig;
  try {
    parsePrice(price);
  } catch (e) {
    return (e as Error).message;
  }
  return null;
}
