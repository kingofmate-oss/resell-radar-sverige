import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { markSold, newItem, parsePrice, PRICE_ERROR, setStatus } from '../shared/domain.ts';
import { ERRORS, EXT_BY_MIME, MAX_FILE_BYTES, MAX_FILES } from '../shared/limits.ts';
import { SITES, type Item, type Site, type SiteText } from '../shared/types.ts';
import type { ItemStore } from './store.ts';
import { TextSourceUnavailable, type TextSource } from './textSource.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const IMAGE_FILE = /^\d+\.(jpg|png|webp)$/;

class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

const isSite = (v: unknown): v is Site => SITES.includes(v as Site);

export function createApp(opts: { store: ItemStore; textSource: TextSource; clientDir?: string }) {
  const { store, textSource } = opts;
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const upload = multer({
    storage: multer.diskStorage({
      destination: (req, _file, cb) => {
        const dir = store.imageDir(req.res!.locals.id);
        mkdirSync(dir, { recursive: true });
        cb(null, dir);
      },
      filename: (req, file, cb) => {
        const n = (req.res!.locals.count = (req.res!.locals.count ?? 0) + 1);
        cb(null, `${n}.${EXT_BY_MIME[file.mimetype]}`);
      },
    }),
    limits: { fileSize: MAX_FILE_BYTES, files: MAX_FILES },
    fileFilter: (_req, file, cb) => {
      if (EXT_BY_MIME[file.mimetype]) cb(null, true);
      else cb(new HttpError(400, ERRORS.badFormat));
    },
  }).array('images');

  const loadItem = async (id: string): Promise<Item> => {
    const item = await store.get(id);
    if (!item) throw new HttpError(404, 'Artikeln finns inte');
    return item;
  };

  const price = (input: unknown): number => {
    try {
      return parsePrice(String(input ?? ''));
    } catch {
      throw new HttpError(400, PRICE_ERROR);
    }
  };

  app.get('/api/items', async (_req, res) => {
    res.json(await store.list());
  });

  app.post('/api/items', (req, res, next) => {
    const id = randomUUID();
    res.locals.id = id;
    const cleanup = () => rm(store.imageDir(id), { recursive: true, force: true });
    upload(req, res, async (err: unknown) => {
      try {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') throw new HttpError(413, ERRORS.tooBig);
          if (err.code === 'LIMIT_FILE_COUNT') throw new HttpError(400, ERRORS.tooMany);
          throw new HttpError(400, 'Uppladdningen misslyckades');
        }
        if (err) throw err;
        const files = (req.files as Express.Multer.File[] | undefined) ?? [];
        if (files.length === 0) throw new HttpError(400, ERRORS.noImages);
        const item = newItem({
          id,
          createdAt: new Date().toISOString(),
          price: price(req.body.price),
          notes: String(req.body.notes ?? ''),
          images: files.map((f) => f.filename),
        });
        await store.save(item);
        res.status(201).json(item);
      } catch (e) {
        await cleanup();
        next(e);
      }
    });
  });

  app.get('/api/items/:id', async (req, res) => {
    res.json(await loadItem(req.params.id));
  });

  // Läs-ändra-skriv sker i lagringens kö, så samtidiga anrop inte skriver över varandra.
  const update = async (id: string, change: (item: Item) => Item): Promise<Item> => {
    const updated = await store.update(id, change);
    if (!updated) throw new HttpError(404, 'Artikeln finns inte');
    return updated;
  };

  app.patch('/api/items/:id', async (req, res) => {
    const body = req.body ?? {};
    const newPrice = body.price !== undefined ? price(body.price) : undefined;
    const texts: Partial<Record<Site, SiteText>> = {};
    if (body.texts && typeof body.texts === 'object') {
      for (const [site, text] of Object.entries(body.texts as Record<string, Partial<SiteText>>)) {
        if (!isSite(site)) throw new HttpError(400, 'Okänd sajt');
        texts[site] = { title: String(text?.title ?? ''), description: String(text?.description ?? '') };
      }
    }
    res.json(
      await update(req.params.id, (item) => ({
        ...item,
        price: newPrice ?? item.price,
        notes: body.notes !== undefined ? String(body.notes) : item.notes,
        texts: { ...item.texts, ...texts },
      })),
    );
  });

  app.post('/api/items/:id/status', async (req, res) => {
    const { site, status } = req.body ?? {};
    if (!isSite(site) || (status !== 'upplagd' && status !== 'ej_upplagd'))
      throw new HttpError(400, 'Ogiltig sajt eller status');
    res.json(
      await update(req.params.id, (item) => {
        try {
          return setStatus(item, site, status);
        } catch (e) {
          throw new HttpError(409, (e as Error).message);
        }
      }),
    );
  });

  app.post('/api/items/:id/sold', async (req, res) => {
    const { site } = req.body ?? {};
    if (!isSite(site)) throw new HttpError(400, 'Ogiltig sajt');
    let removeFrom: Site[] = [];
    const item = await update(req.params.id, (current) => {
      try {
        const r = markSold(current, site);
        removeFrom = r.removeFrom;
        return r.item;
      } catch (e) {
        throw new HttpError(409, (e as Error).message);
      }
    });
    res.json({ item, removeFrom });
  });

  app.delete('/api/items/:id', async (req, res) => {
    await loadItem(req.params.id);
    await store.remove(req.params.id);
    res.status(204).end();
  });

  app.post('/api/items/:id/generate-text', async (req, res) => {
    const item = await loadItem(req.params.id);
    const paths = item.images.map((f) => path.join(store.imageDir(item.id), f));
    try {
      res.json(await textSource.generate(item, paths));
    } catch (e) {
      if (e instanceof TextSourceUnavailable) throw new HttpError(e.status, e.message);
      throw e;
    }
  });

  app.get('/images/:id/:file', (req, res) => {
    const { id, file } = req.params;
    if (!UUID.test(id) || !IMAGE_FILE.test(file)) return void res.status(404).end();
    res.sendFile(path.join(store.imageDir(id), file), (err) => {
      if (err && !res.headersSent) res.status(404).end();
    });
  });

  if (opts.clientDir && existsSync(opts.clientDir)) {
    const clientDir = opts.clientDir;
    app.use(express.static(clientDir));
    app.get(/^(?!\/(api|images)\/).*/, (_req, res) => res.sendFile(path.join(clientDir, 'index.html')));
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) return void res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: 'Något gick fel på servern' });
  });

  return app;
}
