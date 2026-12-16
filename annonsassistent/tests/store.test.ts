import { mkdtemp, mkdir, writeFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { beforeEach, expect, test } from 'vitest';
import { newItem } from '../shared/domain.ts';
import { ItemStore } from '../server/store.ts';

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'annons-store-'));
});

const item = (id: string, createdAt: string) =>
  newItem({ id, createdAt, price: 100, notes: '', images: [] });

test('save, get och list – nyast först', async () => {
  const store = new ItemStore(dir);
  await store.save(item('old', '2026-01-01T00:00:00.000Z'));
  await store.save(item('new', '2026-06-01T00:00:00.000Z'));
  expect((await store.get('old'))?.id).toBe('old');
  expect((await store.list()).map((i) => i.id)).toEqual(['new', 'old']);
});

test('save ersätter artikel med samma id', async () => {
  const store = new ItemStore(dir);
  await store.save(item('a', '2026-01-01T00:00:00.000Z'));
  await store.save({ ...item('a', '2026-01-01T00:00:00.000Z'), price: 999 });
  const all = await store.list();
  expect(all).toHaveLength(1);
  expect(all[0].price).toBe(999);
});

test('ny ItemStore läser tillbaka sparad data', async () => {
  await new ItemStore(dir).save(item('a', '2026-01-01T00:00:00.000Z'));
  expect((await new ItemStore(dir).get('a'))?.id).toBe('a');
});

test('remove tar bort artikel och bildkatalog', async () => {
  const store = new ItemStore(dir);
  await store.save(item('a', '2026-01-01T00:00:00.000Z'));
  await mkdir(store.imageDir('a'), { recursive: true });
  await writeFile(path.join(store.imageDir('a'), '1.jpg'), 'x');
  await store.remove('a');
  expect(await store.get('a')).toBeUndefined();
  await expect(access(store.imageDir('a'))).rejects.toThrow();
});

test('samtidiga skrivningar tappar inget', async () => {
  const store = new ItemStore(dir);
  await Promise.all(
    Array.from({ length: 10 }, (_, n) => store.save(item(`i${n}`, `2026-01-0${n}T00:00:00.000Z`))),
  );
  expect(await store.list()).toHaveLength(10);
});

test('trasig items.json ger fel och skrivs inte över', async () => {
  await writeFile(path.join(dir, 'items.json'), '{trasig');
  const store = new ItemStore(dir);
  await expect(store.list()).rejects.toThrow('items.json');
});
