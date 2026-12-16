import { SITES, type Item, type Site, type SiteStatus, type SiteText } from './types.ts';

export const PRICE_ERROR = 'Ange priset i hela kronor';

/** Tolkar ett pris i hela kronor. "1 200" blir 1200. */
export function parsePrice(input: string): number {
  const compact = input.replace(/\s+/g, '');
  if (!/^\d+$/.test(compact)) throw new Error(PRICE_ERROR);
  return Number(compact);
}

const perSite = <T>(make: () => T) =>
  Object.fromEntries(SITES.map((s) => [s, make()])) as Record<Site, T>;

export function newItem(fields: {
  id: string;
  createdAt: string;
  price: number;
  notes: string;
  images: string[];
}): Item {
  return {
    ...fields,
    images: [...fields.images],
    texts: perSite<SiteText>(() => ({ title: '', description: '' })),
    status: perSite<SiteStatus>(() => 'ej_upplagd'),
    soldOn: null,
  };
}

/** Efter försäljning får bara övriga sajter sättas till ej_upplagd (annonsen borttagen). */
export function setStatus(item: Item, site: Site, status: 'ej_upplagd' | 'upplagd'): Item {
  if (item.soldOn && (status === 'upplagd' || site === item.soldOn))
    throw new Error('Artikeln är redan såld');
  return { ...item, status: { ...item.status, [site]: status } };
}

export function markSold(item: Item, site: Site): { item: Item; removeFrom: Site[] } {
  if (item.soldOn) throw new Error('Artikeln är redan såld');
  const removeFrom = SITES.filter((s) => s !== site && item.status[s] === 'upplagd');
  return {
    item: { ...item, soldOn: site, status: { ...item.status, [site]: 'sald' } },
    removeFrom,
  };
}
