import { existsSync } from 'node:fs';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { TextSourceUnavailable } from '../server/textSource.ts';
import { assertSafeToClick, cleanDescription, TraderaTextSource } from '../server/traderaTextSource.ts';
import { startFakeTradera } from './fakeTradera.ts';

test.each([
  'Publicera',
  'Publicera annons',
  'Förhandsgranska',
  'Jag intygar att annonsens innehåll är korrekt',
  'data-verify-test-btn-publish',
  'publishAutoFillCheckbox',
])('spärrar klick på "%s"', (text) => {
  expect(() => assertSafeToClick(text)).toThrow(/Spärrat klick/);
});

test.each(['Fortsätt data-test-syi-continue-button', 'Fler alternativ', 'Radera utkast', 'Ta bort'])(
  'tillåter klick på "%s"',
  (text) => {
    expect(() => assertSafeToClick(text)).not.toThrow();
  },
);

test('cleanDescription gör stycken till tomrader', () => {
  expect(cleanDescription('Första stycket.  \n\n\n Andra stycket.\r\n\r\n')).toBe('Första stycket.\n\nAndra stycket.');
});

// Testerna nedan startar en riktig (dold) Chrome mot en falsk Tradera-sida.
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const hasChrome = process.platform !== 'win32' || existsSync(CHROME);

describe.skipIf(!hasChrome)('TraderaTextSource mot falsk Tradera', { timeout: 60_000 }, () => {
  const cleanups: Array<() => Promise<unknown>> = [];
  afterEach(async () => {
    for (const c of cleanups.splice(0)) await c();
  });

  const setup = async (fake: Parameters<typeof startFakeTradera>[0]) => {
    const tradera = await startFakeTradera(fake);
    const dir = await mkdtemp(path.join(tmpdir(), 'tradera-robot-'));
    const images = ['1.jpg', '2.png', '3.webp'].map((f) => path.join(dir, f));
    for (const img of images) await writeFile(img, Buffer.from([0xff, 0xd8, 0xff]));
    const source = new TraderaTextSource({
      profileDir: path.join(dir, 'profil'),
      baseUrl: tradera.url,
      headless: true,
      timeoutMs: 15_000,
    });
    cleanups.push(() => source.close(), () => tradera.close());
    return { tradera, source, images };
  };

  test('hämtar AI-texten, publicerar inte och tar bort sitt eget utkast', async () => {
    const { tradera, source, images } = await setup({
      loggedIn: true,
      aiTitle: 'JBL Bluetooth-högtalare',
      aiParagraphs: ['JBL-högtalare i svart utförande.', 'Bärrem ingår.'],
    });

    const text = await source.generate({}, images);

    expect(text).toEqual({
      title: 'JBL Bluetooth-högtalare',
      description: 'JBL-högtalare i svart utförande.\n\nBärrem ingår.',
    });
    // WebP skickas inte, Tradera tar inte emot det.
    expect(tradera.events).toContain('bilder-2');
    expect(tradera.events).toContain('fortsatt');
    expect(tradera.events).not.toContain('publicera');
    expect(tradera.events).not.toContain('forhandsgranska');
    expect(tradera.events).not.toContain('intygar');
    // Bara robotens eget utkast tas bort, inte användarens andra.
    expect(tradera.events).toContain('radera-utkast1');
    expect([...tradera.drafts]).toEqual(['annatutkast1']);
    // Chrome stängs när jobbet är klart, så profilen är ledig igen.
    expect((source as unknown as { context: unknown }).context).toBeNull();
  });

  test('säger åt användaren att logga in när Tradera visar inloggning', async () => {
    const { tradera, source, images } = await setup({ loggedIn: false });

    const err = await source.generate({}, images).catch((e) => e);

    expect(err).toBeInstanceOf(TextSourceUnavailable);
    expect(err.status).toBe(503);
    expect(err.message).toMatch(/Logga in på Tradera/);
    expect(tradera.events).toEqual([]);
    // Fönstret lämnas öppet så att användaren kan logga in där.
    expect((source as unknown as { context: unknown }).context).not.toBeNull();
  });

  test('ger ett begripligt fel om AI:n aldrig skriver något, och tar ändå bort utkastet', async () => {
    const { tradera, source, images } = await setup({ loggedIn: true, aiTitle: '', aiParagraphs: [] });

    const err = await source.generate({}, images).catch((e) => e);

    expect(err).toBeInstanceOf(TextSourceUnavailable);
    expect(err.status).toBe(502);
    expect(err.message).toMatch(/Skriv eller klistra in texten själv/);
    expect(tradera.events).not.toContain('publicera');
    expect(tradera.events).toContain('radera-utkast1');
  });

  test('vägrar om det bara finns WebP-bilder', async () => {
    const { source, images } = await setup({ loggedIn: true });
    const err = await source.generate({}, [images[2]]).catch((e) => e);
    expect(err).toBeInstanceOf(TextSourceUnavailable);
    expect(err.status).toBe(400);
  });
});
