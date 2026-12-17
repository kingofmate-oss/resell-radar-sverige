import { mkdirSync } from 'node:fs';
import { readFile, rename as fsRename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Item } from '../shared/types.ts';

type Rename = (from: string, to: string) => Promise<void>;
const RETRYABLE = new Set(['EPERM', 'EACCES', 'EBUSY']);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Sparar artiklar i en JSON-fil. Skrivningar köas och sker atomiskt. */
export class ItemStore {
  private readonly file: string;
  private readonly rename: Rename;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly dataDir: string, opts: { rename?: Rename } = {}) {
    this.rename = opts.rename ?? fsRename;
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

  /** Läser, ändrar och sparar en artikel i skrivkön. undefined om den saknas. */
  async update(id: string, change: (item: Item) => Item): Promise<Item | undefined> {
    let result: Item | undefined;
    await this.write((items) => {
      const current = items.find((i) => i.id === id);
      if (!current) return null;
      result = change(current);
      return items.map((i) => (i.id === id ? result! : i));
    });
    return result;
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

  /** change returnerar null för att inte skriva något. */
  private write(change: (items: Item[]) => Item[] | null): Promise<void> {
    const next = this.queue.catch(() => {}).then(async () => {
      const items = change(await this.read());
      if (!items) return;
      const tmp = `${this.file}.tmp`;
      await writeFile(tmp, JSON.stringify(items, null, 2));
      await this.renameWithRetry(tmp, this.file);
    });
    this.queue = next;
    return next;
  }

  // Windows: antivirus eller sökindexering kan låsa filen en kort stund.
  private async renameWithRetry(from: string, to: string): Promise<void> {
    for (let attempt = 0; ; attempt++) {
      try {
        return await this.rename(from, to);
      } catch (err) {
        if (attempt >= 4 || !RETRYABLE.has((err as NodeJS.ErrnoException).code ?? '')) throw err;
        await sleep(50 * (attempt + 1));
      }
    }
  }
}
