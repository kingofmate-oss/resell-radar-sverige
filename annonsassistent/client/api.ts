import type { Item, Site, SiteText } from '../shared/types.ts';

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new Error('Kunde inte nå appen. Är datorn på och telefonen på samma wifi?');
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Fel från servern (${res.status})`);
  return body as T;
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const listItems = () => call<Item[]>('/api/items');
export const getItem = (id: string) => call<Item>(`/api/items/${id}`);
export const createItem = (form: FormData) => call<Item>('/api/items', { method: 'POST', body: form });
export const updateItem = (
  id: string,
  patch: { price?: string; notes?: string; texts?: Partial<Record<Site, SiteText>> },
) => call<Item>(`/api/items/${id}`, json('PATCH', patch));
export const setSiteStatus = (id: string, site: Site, status: 'ej_upplagd' | 'upplagd') =>
  call<Item>(`/api/items/${id}/status`, json('POST', { site, status }));
export const markItemSold = (id: string, site: Site) =>
  call<{ item: Item; removeFrom: Site[] }>(`/api/items/${id}/sold`, json('POST', { site }));
export const deleteItem = (id: string) => call<void>(`/api/items/${id}`, { method: 'DELETE' });
export const generateText = (id: string) => call<SiteText>(`/api/items/${id}/generate-text`, { method: 'POST' });

export const imageUrl = (item: Item, file: string) => `/images/${item.id}/${file}`;
export const formatKr = (n: number) => `${n.toLocaleString('sv-SE')} kr`;
