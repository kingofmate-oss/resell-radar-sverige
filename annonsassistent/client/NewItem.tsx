import { useEffect, useState, type FormEvent } from 'react';
import { createItem } from './api.ts';
import { go } from './nav.ts';

export default function NewItem() {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const form = new FormData();
    form.append('price', price);
    form.append('notes', notes);
    for (const f of files) form.append('images', f);
    try {
      const item = await createItem(form);
      go(`#/artikel/${item.id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="stack">
      <h1>Ny artikel</h1>
      <label className="field">
        <span>Bilder</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(e) => setFiles([...(e.target.files ?? [])])}
        />
      </label>
      {previews.length > 0 && (
        <div className="thumbs">
          {previews.map((u) => <img key={u} src={u} alt="" />)}
        </div>
      )}
      <label className="field">
        <span>Pris (kr)</span>
        <input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="t.ex. 250" />
      </label>
      <label className="field">
        <span>Anteckningar (valfritt)</span>
        <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Märke, storlek, skick, fel…" />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? 'Sparar…' : 'Spara'}</button>
    </form>
  );
}
