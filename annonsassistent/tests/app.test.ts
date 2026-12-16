import { mkdtemp, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { beforeEach, expect, test } from 'vitest';
import { createApp } from '../server/app.ts';
import { ItemStore } from '../server/store.ts';
import { NoTextSource } from '../server/textSource.ts';
import type { Item } from '../shared/types.ts';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

let store: ItemStore;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
  store = new ItemStore(await mkdtemp(path.join(tmpdir(), 'annons-app-')));
  app = createApp({ store, textSource: new NoTextSource() });
});

const create = (price = '1 200', files = 2) => {
  let req = request(app).post('/api/items').field('price', price).field('notes', 'anteckning');
  for (let n = 0; n < files; n++)
    req = req.attach('images', n % 2 ? PNG : JPEG, { filename: `bild${n}.${n % 2 ? 'png' : 'jpg'}`, contentType: n % 2 ? 'image/png' : 'image/jpeg' });
  return req;
};

test('skapar artikel med bilder och pris', async () => {
  const res = await create();
  expect(res.status).toBe(201);
  const item: Item = res.body;
  expect(item.price).toBe(1200);
  expect(item.notes).toBe('anteckning');
  expect(item.images).toEqual(['1.jpg', '2.png']);
  expect((await readdir(store.imageDir(item.id))).sort()).toEqual(['1.jpg', '2.png']);
  expect((await request(app).get('/api/items')).body).toHaveLength(1);
});

test('kräver minst en bild', async () => {
  const res = await create('100', 0);
  expect(res.status).toBe(400);
  expect(res.body.error).toBe('Lägg till minst en bild');
});

test('ogiltigt pris avvisas och inga bilder blir kvar', async () => {
  const res = await create('abc', 1);
  expect(res.status).toBe(400);
  expect(res.body.error).toBe('Ange priset i hela kronor');
  expect(await readdir(path.dirname(store.imageDir('x')))).toEqual([]);
});

test('HEIC avvisas', async () => {
  const res = await request(app)
    .post('/api/items')
    .field('price', '100')
    .attach('images', JPEG, { filename: 'bild.heic', contentType: 'image/heic' });
  expect(res.status).toBe(400);
  expect(res.body.error).toBe('Bildformatet stöds inte (använd JPG, PNG eller WebP)');
});

test('högst 20 bilder', async () => {
  const res = await create('100', 21);
  expect(res.status).toBe(400);
  expect(res.body.error).toBe('Högst 20 bilder per artikel');
});

test('bild över 25 MB avvisas', async () => {
  const big = Buffer.alloc(25 * 1024 * 1024 + 1);
  const res = await request(app)
    .post('/api/items')
    .field('price', '100')
    .attach('images', big, { filename: 'stor.jpg', contentType: 'image/jpeg' });
  expect(res.status).toBe(413);
  expect(res.body.error).toBe('Bilden är för stor (högst 25 MB)');
});

test('PATCH ändrar bara angiven sajts text', async () => {
  const { body: item } = await create();
  const res = await request(app)
    .patch(`/api/items/${item.id}`)
    .send({ texts: { vinted: { title: 'Jacka', description: 'Fin' } }, price: '300' });
  expect(res.status).toBe(200);
  expect(res.body.texts.vinted).toEqual({ title: 'Jacka', description: 'Fin' });
  expect(res.body.texts.tradera).toEqual({ title: '', description: '' });
  expect(res.body.price).toBe(300);
  const bad = await request(app).patch(`/api/items/${item.id}`).send({ price: '-1' });
  expect(bad.status).toBe(400);
});

test('status och såld ger removeFrom; status på såld ger 409', async () => {
  const { body: item } = await create();
  await request(app).post(`/api/items/${item.id}/status`).send({ site: 'tradera', status: 'upplagd' });
  await request(app).post(`/api/items/${item.id}/status`).send({ site: 'blocket', status: 'upplagd' });
  const sold = await request(app).post(`/api/items/${item.id}/sold`).send({ site: 'tradera' });
  expect(sold.status).toBe(200);
  expect(sold.body.removeFrom).toEqual(['blocket']);
  expect(sold.body.item.status.tradera).toBe('sald');
  const after = await request(app).post(`/api/items/${item.id}/status`).send({ site: 'vinted', status: 'upplagd' });
  expect(after.status).toBe(409);
  const badSite = await request(app).post(`/api/items/${item.id}/sold`).send({ site: 'ebay' });
  expect(badSite.status).toBe(400);
});

test('bilder serveras, men inte filer utanför bildmappen', async () => {
  const { body: item } = await create();
  expect((await request(app).get(`/images/${item.id}/1.jpg`)).status).toBe(200);
  expect((await request(app).get(`/images/${item.id}/..%2F..%2Fitems.json`)).status).toBe(404);
  expect((await request(app).get(`/images/..%2F..%2Fpackage.json/x`)).status).toBe(404);
  expect((await request(app).get(`/images/${item.id}/9.jpg`)).status).toBe(404);
});

test('generate-text utan textkälla ger 501', async () => {
  const { body: item } = await create();
  const res = await request(app).post(`/api/items/${item.id}/generate-text`);
  expect(res.status).toBe(501);
  expect(res.body.error).toBe('Automatisk text är inte tillgänglig än. Klistra in texten själv.');
});

test('DELETE tar bort artikeln', async () => {
  const { body: item } = await create();
  expect((await request(app).delete(`/api/items/${item.id}`)).status).toBe(204);
  expect((await request(app).get(`/api/items/${item.id}`)).status).toBe(404);
});

test('samtidig textändring och såld-markering tappar ingetdera', async () => {
  for (let run = 0; run < 5; run++) {
    const { body: item } = await create();
    await Promise.all([
      request(app).patch(`/api/items/${item.id}`).send({ texts: { tradera: { title: 'T', description: 'D' } } }),
      request(app).post(`/api/items/${item.id}/sold`).send({ site: 'tradera' }),
    ]);
    const { body: after } = await request(app).get(`/api/items/${item.id}`);
    expect(after.soldOn).toBe('tradera');
    expect(after.texts.tradera.title).toBe('T');
  }
});

test('PATCH med okänd sajt ger 400', async () => {
  const { body: item } = await create();
  const res = await request(app).patch(`/api/items/${item.id}`).send({ texts: { ebay: { title: 'x', description: '' } } });
  expect(res.status).toBe(400);
});

test('sälja två gånger ger 409', async () => {
  const { body: item } = await create();
  await request(app).post(`/api/items/${item.id}/sold`).send({ site: 'tradera' });
  const again = await request(app).post(`/api/items/${item.id}/sold`).send({ site: 'vinted' });
  expect(again.status).toBe(409);
});
