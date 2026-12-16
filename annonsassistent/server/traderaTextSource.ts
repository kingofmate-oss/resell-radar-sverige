import { chromium, type BrowserContext, type Locator, type Page } from 'playwright-core';
import type { SiteText } from '../shared/types.ts';
import { TextSourceUnavailable, type TextSource } from './textSource.ts';

/*
 * Hämtar rubrik och beskrivning från Traderas egen AI.
 *
 * Roboten öppnar Traderas sida för ny annons i en egen Chrome-profil, lägger in
 * bilderna, trycker "Fortsätt", läser av texten som Traderas AI fyller i och tar
 * sedan bort utkastet den skapade. Den trycker ALDRIG på Publicera: varje klick
 * går genom safeClick, som stoppar allt som liknar publicering.
 */

// Tradera tar bara emot de här bildtyperna (WebP fungerar inte).
const UPLOADABLE = /\.(jpe?g|png|gif)$/i;
const DRAFT_URL = /\/selling\/draft\/([0-9a-z]+)/i;

/** Text eller attribut som aldrig får klickas: publicering, förhandsgranskning, intygande. */
export const FORBIDDEN_CLICK = /publi|förhandsgransk|preview|intygar|autoFillConsent|betala|köp nu/i;

export function assertSafeToClick(description: string): void {
  if (FORBIDDEN_CLICK.test(description))
    throw new Error(`Spärrat klick: roboten får aldrig trycka på "${description.slice(0, 80)}"`);
}

/** Klickar bara om elementet inte har något med publicering att göra. */
export async function safeClick(target: Locator): Promise<void> {
  const description = await target.evaluate((el) =>
    [
      (el as HTMLElement).innerText,
      el.getAttribute('aria-label'),
      el.getAttribute('title'),
      el.id,
      ...el.getAttributeNames().filter((n) => n.startsWith('data-')),
    ]
      .filter(Boolean)
      .join(' '),
  );
  assertSafeToClick(description);
  await target.click();
}

/** Gör om redigerarens innerText till ren text med tomrad mellan stycken. */
export function cleanDescription(raw: string): string {
  return raw
    .replace(/\r/g, '')
    .split(/\n{2,}/)
    .map((p) => p.replace(/[ \t]+\n/g, '\n').trim())
    .filter(Boolean)
    .join('\n\n');
}

export interface TraderaOptions {
  profileDir: string;
  baseUrl?: string; // ändras bara i tester
  headless?: boolean; // tester; i appen syns fönstret alltid
  timeoutMs?: number;
}

export class TraderaTextSource implements TextSource {
  readonly name = 'tradera';
  private context: BrowserContext | null = null;
  private busy = false;
  private readonly baseUrl: string;
  private readonly timeout: number;

  constructor(private readonly opts: TraderaOptions) {
    this.baseUrl = (opts.baseUrl ?? 'https://www.tradera.com').replace(/\/$/, '');
    this.timeout = opts.timeoutMs ?? 90_000;
  }

  async generate(_item: unknown, imagePaths: string[]): Promise<SiteText> {
    const images = imagePaths.filter((p) => UPLOADABLE.test(p));
    if (images.length === 0)
      throw new TextSourceUnavailable('Tradera tar bara emot JPG- och PNG-bilder. Lägg till en sådan bild, eller skriv texten själv.', 400);
    if (this.busy) throw new TextSourceUnavailable('Roboten skapar redan text för en annan artikel. Vänta en stund och försök igen.', 409);
    this.busy = true;
    try {
      return await this.run(images);
    } finally {
      this.busy = false;
    }
  }

  /** Stänger robotens Chrome om den är öppen. */
  async close(): Promise<void> {
    const ctx = this.context;
    this.context = null;
    await ctx?.close().catch(() => {});
  }

  private async browser(): Promise<BrowserContext> {
    if (this.context) return this.context;
    try {
      const ctx = await chromium.launchPersistentContext(this.opts.profileDir, {
        channel: 'chrome',
        headless: this.opts.headless ?? false,
        viewport: null,
      });
      ctx.on('close', () => {
        if (this.context === ctx) this.context = null;
      });
      this.context = ctx;
      return ctx;
    } catch (e) {
      const msg = (e as Error).message;
      if (/ProcessSingleton|already in use|user data directory/i.test(msg))
        throw new TextSourceUnavailable('Robotens Chrome är redan öppen i ett annat fönster. Stäng det fönstret och försök igen.', 409);
      if (/executable|not found|chrome/i.test(msg))
        throw new TextSourceUnavailable('Hittade inte Google Chrome på datorn. Installera Chrome och försök igen.', 503);
      throw e;
    }
  }

  private async run(images: string[]): Promise<SiteText> {
    const ctx = await this.browser();
    // Chrome startar med en tom flik; använd den hellre än att öppna en till.
    const page = ctx.pages().find((p) => p.url() === 'about:blank') ?? (await ctx.newPage());
    page.setDefaultTimeout(this.timeout);
    let draftId: string | null = null;
    try {
      await page.goto(`${this.baseUrl}/selling/new`);
      const upload = page.locator('input[type=file][name=imageInput]');
      await Promise.race([
        upload.waitFor({ state: 'attached' }),
        page.waitForURL(/\/login/),
      ]).catch(() => {});
      if (/\/login/.test(page.url())) {
        // Lämna fönstret öppet så att användaren kan logga in där.
        throw new TextSourceUnavailable(
          'Logga in på Tradera i robotens Chrome-fönster på datorn (bara första gången), och tryck sedan "Skapa text" igen.',
          503,
        );
      }
      await upload.waitFor({ state: 'attached' });
      await upload.setInputFiles(images);

      const cont = page.locator('button[data-test-syi-continue-button]');
      await cont.waitFor({ state: 'visible' });
      await expectEnabled(cont, this.timeout);
      draftId = page.url().match(DRAFT_URL)?.[1] ?? null;
      await safeClick(cont);

      const text = await readGeneratedText(page, this.timeout);
      draftId = page.url().match(DRAFT_URL)?.[1] ?? draftId;
      return text;
    } catch (e) {
      if (e instanceof TextSourceUnavailable) throw e;
      console.error('Tradera-roboten:', e);
      throw new TextSourceUnavailable(
        'Kunde inte hämta text från Tradera. Sidan kan ha ändrats. Skriv eller klistra in texten själv.',
        502,
      );
    } finally {
      if (draftId) await this.deleteDraft(page, draftId);
      // Stäng robotens Chrome när jobbet är klart, utom när användaren ska logga in där.
      if (!/\/login/.test(page.url())) await this.close();
    }
  }

  /** Tar bort utkastet som roboten själv skapade. Rör aldrig andra utkast. */
  private async deleteDraft(page: Page, draftId: string): Promise<void> {
    try {
      await page.goto(`${this.baseUrl}/selling`);
      const row = page.locator('li', { has: page.locator(`a[href*="/selling/draft/${draftId}"]`) });
      await row.first().waitFor({ timeout: 15_000 });
      if ((await row.count()) !== 1) throw new Error('hittade inte exakt ett utkast');
      await safeClick(row.getByRole('button', { name: 'Fler alternativ' }));
      await safeClick(page.getByRole('menuitem', { name: 'Radera utkast' }));
      const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog'));
      await safeClick(dialog.getByRole('button', { name: 'Ta bort', exact: true }));
      await row.waitFor({ state: 'detached', timeout: 15_000 });
    } catch (e) {
      console.warn(`Kunde inte ta bort Tradera-utkastet ${draftId}. Ta bort det själv under Sälja → Utkast.`, e);
    }
  }
}

async function expectEnabled(button: Locator, timeout: number): Promise<void> {
  const until = Date.now() + timeout;
  while (await button.isDisabled()) {
    if (Date.now() > until) throw new Error('Fortsätt-knappen blev aldrig klickbar');
    await new Promise((r) => setTimeout(r, 300));
  }
}

/** Väntar tills Traderas AI fyllt i rubrik och beskrivning och texten slutat ändras. */
async function readGeneratedText(page: Page, timeout: number): Promise<SiteText> {
  const read = () =>
    page.evaluate(() => ({
      title: (document.querySelector('#shortDescription') as HTMLInputElement | null)?.value ?? '',
      description: (document.querySelector('#tip-tap-editor') as HTMLElement | null)?.innerText ?? '',
    }));
  const until = Date.now() + timeout;
  let last = '';
  let stableSince = 0;
  for (;;) {
    const t = await read();
    const key = JSON.stringify(t);
    if (t.title.trim() && t.description.trim()) {
      if (key !== last) stableSince = Date.now();
      else if (Date.now() - stableSince >= 1500)
        return { title: t.title.trim(), description: cleanDescription(t.description) };
    }
    last = key;
    if (Date.now() > until) throw new Error('Traderas AI fyllde inte i någon text');
    await page.waitForTimeout(500);
  }
}
