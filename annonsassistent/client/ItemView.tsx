import { useEffect, useState } from 'react';
import { SITE_LABELS, SITES, type Item, type Site, type SiteText } from '../shared/types.ts';
import {
  deleteItem, formatKr, generateText, getItem, imageUrl, markItemSold, setSiteStatus, updateItem,
} from './api.ts';
import { copyText } from './copyText.ts';
import { STATUS_LABELS } from './ItemList.tsx';
import { go } from './nav.ts';
import { NEW_LISTING_URL } from './siteLinks.ts';

export default function ItemView({ id }: { id: string }) {
  const [item, setItem] = useState<Item | null>(null);
  const [site, setSite] = useState<Site>('tradera');
  const [draft, setDraft] = useState<SiteText>({ title: '', description: '' });
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');
  const [copyNote, setCopyNote] = useState('');
  const [error, setError] = useState('');
  const [soldInfo, setSoldInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const show = (next: Item) => {
    setItem(next);
    setPrice(String(next.price));
    setNotes(next.notes);
  };

  useEffect(() => {
    getItem(id).then(show, (e: Error) => setError(e.message));
  }, [id]);

  useEffect(() => {
    if (item) setDraft(item.texts[site]);
    // bara när artikeln laddas; flikbyte sätter utkastet direkt
  }, [item?.id]);

  // quiet: automatisk sparning, rensar inte meddelanden (undviker att sidan hoppar)
  const run = async (fn: () => Promise<void>, quiet = false) => {
    setError('');
    if (!quiet) setMessage('');
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (!item) return error ? <p className="error" role="alert">{error}</p> : <p className="muted">Laddar…</p>;

  const saveText = (texts: Partial<Record<Site, SiteText>>, quiet = false) =>
    run(async () => show(await updateItem(item.id, { texts })), quiet);

  const saveDraftIfChanged = () => {
    const saved = item.texts[site];
    if (saved.title !== draft.title || saved.description !== draft.description) saveText({ [site]: draft }, true);
  };

  const copy = async (text: string, what: string) => {
    setCopyNote(
      (await copyText(text)) ? `✓ ${what} kopierad` : 'Kunde inte kopiera – markera texten och kopiera själv',
    );
  };

  const hasText = SITES.some((s) => item.texts[s].title || item.texts[s].description);

  const fetchText = () =>
    (!hasText || confirm('Ersätta rubrik och beskrivning för alla sajter med ny text från Traderas AI?')) &&
    run(async () => {
      setBusy(true);
      setMessage('Traderas AI skriver texten. Chrome-fönstret på datorn arbetar, det tar upp till en minut…');
      try {
        const text = await generateText(item.id);
        setDraft(text);
        show(await updateItem(item.id, { texts: Object.fromEntries(SITES.map((s) => [s, text])) }));
        setMessage('Texten är ifylld för Tradera, Vinted och Blocket. Läs igenom och ändra vid behov.');
      } catch (e) {
        setMessage('');
        throw e;
      } finally {
        setBusy(false);
      }
    });

  const sell = (soldSite: Site) =>
    run(async () => {
      const r = await markItemSold(item.id, soldSite);
      show(r.item);
      setSoldInfo(
        r.removeFrom.length
          ? `Ta bort annonsen på: ${r.removeFrom.map((s) => SITE_LABELS[s]).join(', ')}`
          : 'Inga andra annonser att ta bort',
      );
    });

  const status = item.status[site];

  return (
    <section className="stack">
      <a href="#/">← Alla artiklar</a>

      <div className="thumbs">
        {item.images.map((f, n) => (
          <figure key={f}>
            <img src={imageUrl(item, f)} alt={`Bild ${n + 1}`} />
            <a href={imageUrl(item, f)} download={`bild-${n + 1}.${f.split('.')[1]}`}>Spara bild</a>
          </figure>
        ))}
      </div>

      <div className="row">
        <label className="field" style={{ flex: '1 1 140px' }}>
          <span>Pris (kr)</span>
          <input
            inputMode="numeric"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            onBlur={() => price !== String(item.price) && run(async () => show(await updateItem(item.id, { price })), true)}
          />
        </label>
        <span className="price" style={{ alignSelf: 'flex-end', paddingBottom: 10 }}>{formatKr(item.price)}</span>
      </div>
      <label className="field">
        <span>Anteckningar</span>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={() => notes !== item.notes && run(async () => show(await updateItem(item.id, { notes })), true)}
        />
      </label>

      <button onClick={fetchText} disabled={busy}>{busy ? 'Skapar text…' : 'Skapa text'}</button>

      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="notice" role="status">{message}</p>}

      <div className="tabs" role="tablist">
        {SITES.map((s) => (
          <button
            key={s}
            role="tab"
            aria-selected={s === site}
            onClick={() => {
              saveDraftIfChanged();
              setCopyNote('');
              setSite(s);
              setDraft(item.texts[s]);
            }}
          >
            {SITE_LABELS[s]}
          </button>
        ))}
      </div>

      <div className="panel stack" role="tabpanel">
        <span className={`badge ${status}`} style={{ alignSelf: 'flex-start' }}>{STATUS_LABELS[status]}</span>
        <label className="field">
          <span>Rubrik</span>
          <input
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            onBlur={saveDraftIfChanged}
          />
        </label>
        <label className="field">
          <span>Beskrivning</span>
          <textarea
            rows={8}
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            onBlur={saveDraftIfChanged}
          />
        </label>
        <button onClick={() => saveText(Object.fromEntries(SITES.map((s) => [s, draft])))}>
          Använd den här texten för alla sajter
        </button>
        <div className="row">
          <button onClick={() => copy(draft.title, 'Rubriken')}>Kopiera rubrik</button>
          <button onClick={() => copy(draft.description, 'Beskrivningen')}>Kopiera beskrivning</button>
          <a className="button" href={NEW_LISTING_URL[site]} target="_blank" rel="noreferrer">
            Öppna ny annons på {SITE_LABELS[site]}
          </a>
        </div>
        <p className="muted copy-note" role="status">{copyNote}</p>
        {item.soldOn && status === 'upplagd' && (
          <button className="primary" onClick={() => run(async () => show(await setSiteStatus(item.id, site, 'ej_upplagd')))}>
            Jag har tagit bort annonsen
          </button>
        )}
        {!item.soldOn && (
          <button
            className={status === 'upplagd' ? '' : 'primary'}
            onClick={() =>
              run(async () => show(await setSiteStatus(item.id, site, status === 'upplagd' ? 'ej_upplagd' : 'upplagd')))
            }
          >
            {status === 'upplagd' ? 'Ångra upplagd' : 'Jag har lagt upp den'}
          </button>
        )}
      </div>

      <div className="panel stack">
        <h2>{item.soldOn ? `Såld på ${SITE_LABELS[item.soldOn]}` : 'Markera som såld'}</h2>
        {!item.soldOn && (
          <div className="row">
            {SITES.map((s) => (
              <button key={s} onClick={() => confirm(`Markera som såld på ${SITE_LABELS[s]}? Det går inte att ångra.`) && sell(s)}>
                Såld på {SITE_LABELS[s]}
              </button>
            ))}
          </div>
        )}
        {soldInfo && <p className="notice" role="status">{soldInfo}</p>}
      </div>

      <button
        onClick={() =>
          confirm('Ta bort artikeln och dess bilder?') &&
          run(async () => {
            await deleteItem(item.id);
            go('#/');
          })
        }
      >
        Ta bort artikel
      </button>
    </section>
  );
}
