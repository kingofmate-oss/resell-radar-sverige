export type Site = 'tradera' | 'vinted' | 'blocket';

export const SITES: readonly Site[] = ['tradera', 'vinted', 'blocket'];

export const SITE_LABELS: Record<Site, string> = {
  tradera: 'Tradera',
  vinted: 'Vinted',
  blocket: 'Blocket',
};

export type SiteStatus = 'ej_upplagd' | 'upplagd' | 'sald';

export interface SiteText {
  title: string;
  description: string;
}

export interface Item {
  id: string;
  createdAt: string; // ISO-tid
  price: number; // hela kronor
  notes: string;
  images: string[]; // filnamn i data/images/<id>/
  texts: Record<Site, SiteText>;
  status: Record<Site, SiteStatus>;
  soldOn: Site | null;
}
