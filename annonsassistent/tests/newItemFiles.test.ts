import { expect, test } from 'vitest';
import { mergeFiles, validateNewItem } from '../client/newItemFiles.ts';

const file = (name: string, size = 10, type = 'image/jpeg', lastModified = 1) =>
  new File([new Uint8Array(size)], name, { type, lastModified });

test('nya bilder läggs till efter de tidigare (ett foto i taget)', () => {
  const a = file('a.jpg');
  const b = file('b.jpg');
  expect(mergeFiles([a], [b]).map((f) => f.name)).toEqual(['a.jpg', 'b.jpg']);
});

test('samma bild två gånger läggs bara till en gång', () => {
  const a = file('a.jpg');
  expect(mergeFiles([a], [file('a.jpg')])).toHaveLength(1);
});

test('validateNewItem godtar giltig artikel', () => {
  expect(validateNewItem({ price: '1 200', files: [file('a.jpg')] })).toBeNull();
});

test('validateNewItem ger samma meddelanden som servern', () => {
  expect(validateNewItem({ price: '100', files: [] })).toBe('Lägg till minst en bild');
  expect(validateNewItem({ price: '100', files: Array.from({ length: 21 }, (_, n) => file(`${n}.jpg`)) })).toBe(
    'Högst 20 bilder per artikel',
  );
  expect(validateNewItem({ price: '100', files: [file('a.heic', 10, 'image/heic')] })).toBe(
    'Bildformatet stöds inte (använd JPG, PNG eller WebP)',
  );
  expect(validateNewItem({ price: '100', files: [file('stor.jpg', 25 * 1024 * 1024 + 1)] })).toBe(
    'Bilden är för stor (högst 25 MB)',
  );
  expect(validateNewItem({ price: '12,5', files: [file('a.jpg')] })).toBe('Ange priset i hela kronor');
});
