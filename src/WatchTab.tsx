import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Bell, BellOff, BatteryWarning, ExternalLink, Play, Plus, Square, Trash2, PlusCircle
} from 'lucide-react';
import { calculateProfit } from './profit';
import { VintedWatcher, type Watch, type WatchHit, type WatchStatus } from './vintedWatcher';

const WATCHES_KEY = 'resell-radar-watches';
const INTERVAL_KEY = 'resell-radar-watch-interval';
const DEFAULT_SHIPPING = 49;

const INTERVALS = [
  { label: 'Var 1:a minut', value: 60 },
  { label: 'Varannan minut', value: 120 },
  { label: 'Var 5:e minut', value: 300 },
  { label: 'Var 10:e minut', value: 600 },
];

const card: React.CSSProperties = { backgroundColor: '#1e293b', borderRadius: '12px', padding: '16px', border: '1px solid #334155', marginBottom: '16px' };
const input: React.CSSProperties = { width: '100%', backgroundColor: '#0f172a', color: '#f8fafc', border: '1px solid #334155', borderRadius: '8px', padding: '10px 12px', fontSize: '14px' };
const label: React.CSSProperties = { display: 'block', fontSize: '13px', color: '#94a3b8', marginBottom: '6px' };
const iconBtn: React.CSSProperties = { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: '6px', display: 'flex' };

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // lagring blockerad – ignoreras
  }
}

function timeAgo(ts: number): string {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'nyss';
  if (s < 3600) return `${Math.floor(s / 60)} min sedan`;
  if (s < 86400) return `${Math.floor(s / 3600)} h sedan`;
  return new Date(ts).toLocaleDateString('sv-SE');
}

interface Props {
  onSaveHit: (hit: WatchHit) => void;
}

export default function WatchTab({ onSaveHit }: Props) {
  const isNative = Capacitor.isNativePlatform();
  const [watches, setWatches] = useState<Watch[]>(() => loadJson<Watch[]>(WATCHES_KEY, []));
  const [interval, setIntervalSec] = useState<number>(() => loadJson<number>(INTERVAL_KEY, 120));
  const [status, setStatus] = useState<WatchStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const runningRef = useRef(false);
  useEffect(() => { runningRef.current = Boolean(status?.running); }, [status]);

  const [query, setQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sellPrice, setSellPrice] = useState('');

  const refresh = useCallback(async () => {
    if (!isNative) return;
    try {
      setStatus(await VintedWatcher.getStatus());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [isNative]);

  // Hämta status direkt, var 10:e sekund och när appen kommer tillbaka i förgrunden
  useEffect(() => {
    const first = window.setTimeout(refresh, 0);
    const timer = window.setInterval(refresh, 10000);
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh]);

  // Spara bevakningarna lokalt och skicka dem till tjänsten om den är igång
  useEffect(() => {
    saveJson(WATCHES_KEY, watches);
    saveJson(INTERVAL_KEY, interval);
    if (isNative && runningRef.current) {
      VintedWatcher.update({ watches, intervalSeconds: interval }).then(setStatus).catch(() => {});
    }
  }, [watches, interval, isNative]);

  const addWatch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const toNum = (v: string) => (v.trim() === '' ? null : Math.max(0, Number(v)));
    setWatches([
      { id: Date.now().toString(), query: q, maxPrice: toNum(maxPrice), sellPrice: toNum(sellPrice), enabled: true },
      ...watches,
    ]);
    setQuery('');
    setMaxPrice('');
    setSellPrice('');
  };

  const toggleRunning = async () => {
    setError(null);
    try {
      if (status?.running) {
        setStatus(await VintedWatcher.stop());
      } else {
        setStatus(await VintedWatcher.start({ watches, intervalSeconds: interval }));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const activeCount = watches.filter(w => w.enabled).length;
  const hits = status?.hits ?? [];

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      {!isNative && (
        <div style={{ ...card, borderColor: '#b45309', color: '#fcd34d', fontSize: '14px' }}>
          Bevakningen körs bara i Android-appen. Här i webbläsaren kan du förbereda dina bevakningar.
        </div>
      )}

      {/* Start / stopp */}
      <div style={card}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {status?.running ? <Bell size={22} color="#34d399" /> : <BellOff size={22} color="#64748b" />}
            <div>
              <div style={{ fontWeight: 'bold' }}>{status?.running ? 'Bevakning pågår' : 'Bevakning avstängd'}</div>
              <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                {status?.lastCheck ? `Senast kollat ${timeAgo(status.lastCheck)}` : 'Inte kollat än'}
                {' · '}{activeCount} aktiva
              </div>
            </div>
          </div>
          <button
            onClick={toggleRunning}
            disabled={!isNative || (!status?.running && activeCount === 0)}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px', border: 'none', borderRadius: '8px', padding: '10px 18px', fontWeight: 600,
              cursor: 'pointer',
              backgroundColor: status?.running ? '#7f1d1d' : (isNative && activeCount > 0 ? '#34d399' : '#334155'),
              color: status?.running ? '#fca5a5' : (isNative && activeCount > 0 ? '#0f172a' : '#94a3b8'),
            }}
          >
            {status?.running ? <><Square size={16} /> Stoppa</> : <><Play size={16} /> Starta</>}
          </button>
        </div>

        <div style={{ marginTop: '14px' }}>
          <label style={label}>Hur ofta Vinted ska kollas</label>
          <select value={interval} onChange={e => setIntervalSec(Number(e.target.value))} style={input}>
            {INTERVALS.map(i => <option key={i.value} value={i.value}>{i.label}</option>)}
          </select>
          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '6px' }}>
            Tätare kollar ger snabbare aviseringar men drar mer batteri.
          </div>
        </div>

        {isNative && status?.batteryOptimized && (
          <button
            onClick={() => VintedWatcher.openBatterySettings().catch(() => {})}
            style={{ marginTop: '12px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', backgroundColor: '#78350f', color: '#fcd34d', border: '1px solid #b45309', borderRadius: '8px', padding: '10px', fontSize: '13px', cursor: 'pointer' }}
          >
            <BatteryWarning size={16} /> Tillåt bakgrundskörning (rekommenderas)
          </button>
        )}

        {(error || status?.lastError) && (
          <div style={{ marginTop: '12px', fontSize: '13px', color: '#fca5a5' }}>
            {error || `Senaste fel: ${status?.lastError}`}
          </div>
        )}
      </div>

      {/* Ny bevakning */}
      <form onSubmit={addWatch} style={card}>
        <h2 style={{ fontSize: '16px', fontWeight: 'bold', margin: '0 0 12px 0' }}>Ny bevakning</h2>
        <div style={{ marginBottom: '12px' }}>
          <label style={label}>Sökord på Vinted</label>
          <input style={input} value={query} onChange={e => setQuery(e.target.value)} placeholder="T.ex. sony wh-1000xm4" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
          <div>
            <label style={label}>Maxpris Vinted (kr)</label>
            <input style={input} type="number" inputMode="numeric" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} placeholder="Valfritt" />
          </div>
          <div>
            <label style={label}>Säljpris Tradera (kr)</label>
            <input style={input} type="number" inputMode="numeric" value={sellPrice} onChange={e => setSellPrice(e.target.value)} placeholder="För vinstkalkyl" />
          </div>
        </div>
        <button
          type="submit"
          disabled={!query.trim()}
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', backgroundColor: query.trim() ? '#38bdf8' : '#334155', color: query.trim() ? '#0f172a' : '#94a3b8', border: 'none', borderRadius: '8px', padding: '10px', fontWeight: 600, cursor: 'pointer' }}
        >
          <Plus size={16} /> Lägg till bevakning
        </button>
      </form>

      {/* Bevakningar */}
      {watches.length > 0 && (
        <div style={card}>
          <h2 style={{ fontSize: '16px', fontWeight: 'bold', margin: '0 0 8px 0' }}>Mina bevakningar</h2>
          {watches.map(w => (
            <div key={w.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 0', borderTop: '1px solid #334155' }}>
              <input
                type="checkbox"
                checked={w.enabled}
                onChange={() => setWatches(watches.map(x => x.id === w.id ? { ...x, enabled: !x.enabled } : x))}
                style={{ width: '20px', height: '20px', accentColor: '#38bdf8', flexShrink: 0 }}
                aria-label={`Aktivera ${w.query}`}
              />
              <div style={{ flex: 1, minWidth: 0, opacity: w.enabled ? 1 : 0.5 }}>
                <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{w.query}</div>
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                  {w.maxPrice != null ? `Max ${w.maxPrice} kr` : 'Inget maxpris'}
                  {w.sellPrice != null ? ` · säljs för ~${w.sellPrice} kr` : ''}
                </div>
              </div>
              <button type="button" style={iconBtn} title="Ta bort" onClick={() => setWatches(watches.filter(x => x.id !== w.id))}>
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '8px' }}>
            Första kollen för en ny bevakning sparar bara det som redan finns ute – du aviseras om annonser som läggs upp efter det.
          </div>
        </div>
      )}

      {/* Fynd */}
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 'bold', margin: 0 }}>Nya fynd ({hits.length})</h2>
          {hits.length > 0 && (
            <button
              type="button"
              onClick={() => VintedWatcher.clearHits().then(setStatus).catch(() => {})}
              style={{ ...iconBtn, fontSize: '12px', gap: '4px' }}
            >
              <Trash2 size={14} /> Rensa
            </button>
          )}
        </div>
        {hits.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 8px', color: '#64748b', fontSize: '14px' }}>
            Inga nya fynd än. Du får en avisering så fort något dyker upp.
          </div>
        ) : hits.map(hit => {
          const profit = hit.price != null && hit.sellPrice != null
            ? calculateProfit(hit.price, DEFAULT_SHIPPING, hit.sellPrice).netProfit
            : null;
          return (
            <div key={`${hit.watchId}-${hit.itemId}`} style={{ display: 'flex', gap: '12px', padding: '12px 0', borderTop: '1px solid #334155' }}>
              {hit.photo ? (
                <img src={hit.photo} alt="" style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: '8px', flexShrink: 0 }} />
              ) : (
                <div style={{ width: '72px', height: '72px', borderRadius: '8px', backgroundColor: '#0f172a', flexShrink: 0 }} />
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: '14px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{hit.title}</div>
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                  {[hit.brand, hit.size].filter(Boolean).join(' · ') || hit.query} · {timeAgo(hit.foundAt)}
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '4px' }}>
                  <span style={{ fontWeight: 'bold', color: '#38bdf8' }}>{hit.price != null ? `${Math.round(hit.price)} kr` : '–'}</span>
                  {profit != null && (
                    <span style={{ fontSize: '13px', fontWeight: 600, color: profit >= 0 ? '#34d399' : '#f87171' }}>
                      ≈ {profit >= 0 ? '+' : ''}{profit} kr vinst
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '14px', marginTop: '6px', fontSize: '13px' }}>
                  <a href={hit.url} target="_blank" rel="noreferrer" style={{ color: '#38bdf8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    Öppna <ExternalLink size={12} />
                  </a>
                  <button type="button" onClick={() => onSaveHit(hit)} style={{ background: 'none', border: 'none', padding: 0, color: '#f59e0b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px' }}>
                    <PlusCircle size={12} /> Spara som fynd
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
