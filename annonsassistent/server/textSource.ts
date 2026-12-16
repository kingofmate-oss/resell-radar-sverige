import type { Item, SiteText } from '../shared/types.ts';

/** En källa som kan skriva rubrik och beskrivning för en artikel. */
export interface TextSource {
  readonly name: string;
  generate(item: Item, imagePaths: string[]): Promise<SiteText>;
}

export class TextSourceUnavailable extends Error {}

/** Fas 1: ingen automatisk text. Användaren klistrar in själv. */
export class NoTextSource implements TextSource {
  readonly name = 'ingen';
  async generate(): Promise<SiteText> {
    throw new TextSourceUnavailable('Automatisk text är inte tillgänglig än. Klistra in texten själv.');
  }
}
