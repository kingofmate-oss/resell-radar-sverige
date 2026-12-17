import { useEffect, useState } from 'react';
import { SITE_LABELS, SITES, type Item, type SiteStatus } from '../shared/types.ts';
import { formatKr, imageUrl, listItems } from './api.ts';

export const STATUS_LABELS: Record<SiteStatus, string> = {
  ej_upplagd: 'Ej upplagd',
  upplagd: 'Upplagd',
  sald: 'Såld',
};

export default function ItemList() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    listItems().then(setItems, (e: Error) => setError(e.message));
  }, []);

  return (
    <section>
      <div className="row between">
        <h1>Mina artiklar</h1>
        <a className="button primary" href="#/ny">Ny artikel</a>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {items?.length === 0 && <p className="muted">Inga artiklar än. Tryck på Ny artikel.</p>}
      <ul className="cards">
        {items?.map((item) => (
          <li key={item.id}>
            <a className="card" href={`#/artikel/${item.id}`}>
              <img src={imageUrl(item, item.images[0])} alt="" loading="lazy" />
              <div className="card-body">
                <strong>{item.texts.tradera.title || item.texts.vinted.title || item.texts.blocket.title || 'Utan rubrik'}</strong>
                <span className="price">{formatKr(item.price)}</span>
                <span className="badges">
                  {SITES.map((s) => (
                    <span key={s} className={`badge ${item.status[s]}`}>
                      {SITE_LABELS[s]}: {STATUS_LABELS[item.status[s]]}
                    </span>
                  ))}
                </span>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
