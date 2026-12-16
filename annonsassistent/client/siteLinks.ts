import type { Site } from '../shared/types.ts';

// Overifierade adresser: kontrollera i fas 2 på användarens dator.
export const NEW_LISTING_URL: Record<Site, string> = {
  tradera: 'https://www.tradera.com/selling/new',
  vinted: 'https://www.vinted.se/items/new',
  blocket: 'https://www.blocket.se/annonser/ny',
};
