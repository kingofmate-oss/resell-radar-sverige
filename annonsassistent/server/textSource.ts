import type { Item, SiteText } from '../shared/types.ts';

/** En källa som kan skriva rubrik och beskrivning för en artikel. */
export interface TextSource {
  readonly name: string;
  generate(item: Item, imagePaths: string[]): Promise<SiteText>;
}

/** Texten kunde inte hämtas. status är HTTP-svaret som appen ger. */
export class TextSourceUnavailable extends Error {
  constructor(message: string, readonly status = 501) {
    super(message);
  }
}

/** Ingen automatisk text. Användaren klistrar in själv. */
export class NoTextSource implements TextSource {
  readonly name = 'ingen';
  async generate(): Promise<SiteText> {
    throw new TextSourceUnavailable('Automatisk text är inte tillgänglig än. Klistra in texten själv.');
  }
}
