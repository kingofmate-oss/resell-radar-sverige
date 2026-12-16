import { mkdirSync } from 'node:fs';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Item } from '../shared/types.ts';

/** Sparar artiklar i en JSON-fil. Skrivningar köas och sker atomiskt. */
export class ItemStore {
  private readonly file: string;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly dataDir: string) {
    this.file = path.join(dataDir, 'items.json');
    mkdirSync(path.join(dataDir, 'images'), { recursive: true });
  }

  imageDir(id: string): string {
    return path.join(this.dataDir, 'images', id);
  }

  async list(): Promise<Item[]> {
    await this.queue.catch(() => {});
    const items = await this.read();
    return items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  }

  async get(id: string): Promise<Item | undefined> {
    return (await this.list()).find((i) => i.id === id);
  }

  save(item: Item): Promise<void> {
    return this.write((items) => [...items.filter((i) => i.id !== item.id), item]);
  }

  async remove(id: string): Promise<void> {
    await this.write((items) => items.filter((i) => i.id !== id));
    await rm(this.imageDir(id), { recursive: true, force: true });
  }

  private async read(): Promise<Item[]> {
    let raw: string;
    try {
      raw = await readFile(this.file, 'utf8');
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return [];
      throw err;
    }
    try {
      return JSON.parse(raw) as Item[];
    } catch {
      throw new Error(`Kunde inte läsa ${this.file} (items.json är trasig). Filen har inte ändrats.`);
    }
  }

  private write(change: (items: Item[]) => Item[]): Promise<void> {
    const next = this.queue.catch(() => {}).then(async () => {
      const items = change(await this.read());
      const tmp = `${this.file}.tmp`;
      await writeFile(tmp, JSON.stringify(items, null, 2));
      await rename(tmp, this.file);
    });
    this.queue = next;
    return next;
  }
}
