import React, { useState, useEffect } from 'react';
import {
  Search, TrendingUp, ExternalLink, Filter,
  Plus, CheckCircle2, AlertCircle, Trash2,
  Sparkles
} from 'lucide-react';
import { calculateProfit, formatSigned } from './profit.ts';

interface Deal {
  id: string;
  title: string;
  category: string;
  vintedPrice: number;
  vintedShipping: number;
  traderaPrice: number;
  traderaShipping: number;
  vintedUrl: string;
  traderaUrl: string;
  notes: string;
}

const CATEGORIES = [
  'Alla',
  'Elektronik',
  'Märkeskläder & Skor',
  'Högtalare & Ljud',
  'Spelkonsoler & Tillbehör',
  'LEGO & Samlarprylar',
  'Övrigt'
];

const STORAGE_KEY = 'resell-radar.deals.v1';

const dealProfit = (deal: Deal) =>
  calculateProfit({
    buyPrice: deal.vintedPrice,
    buyShipping: deal.vintedShipping,
    sellPrice: deal.traderaPrice,
    sellShipping: deal.traderaShipping,
  });

const isDeal = (d: unknown): d is Deal => {
  if (typeof d !== 'object' || d === null) return false;
  const o = d as Record<string, unknown>;
  return (
    typeof o.id === 'string' && typeof o.title === 'string' && typeof o.category === 'string' &&
    typeof o.vintedPrice === 'number' && typeof o.vintedShipping === 'number' &&
    typeof o.traderaPrice === 'number' && typeof o.traderaShipping === 'number' &&
    typeof o.vintedUrl === 'string' && typeof o.traderaUrl === 'string' && typeof o.notes === 'string'
  );
};

// Läser sparade fynd. Returnerar null om inget finns sparat eller om datan är trasig.
const loadDeals = (): Deal[] | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isDeal) : null;
  } catch {
    return null;
  }
};

const saveDeals = (deals: Deal[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(deals));
  } catch {
    // Lagring kan vara blockerad (t.ex. privat läge). Appen fungerar ändå, men sparar inte.
  }
};

// Belopp från ett nummerfält: tomt eller negativt blir 0.
const toAmount = (value: string) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export default function App() {
  const appId = import.meta.env.VITE_TRADERA_APP_ID || '';
  const appKey = import.meta.env.VITE_TRADERA_APP_KEY || '';
  const isApiConfigured = Boolean(appId && appKey);

  const [activeTab, setActiveTab] = useState<'deals' | 'traderaSearch' | 'calc'>('deals');
  const [selectedCategory, setSelectedCategory] = useState('Alla');
  const [minProfit, setMinProfit] = useState<number>(500);

  // Sparade fynd från localStorage, annars exempelfynden nedan
  const [deals, setDeals] = useState<Deal[]>(() => loadDeals() ?? [
    {
      id: '1',
      title: 'Nintendo Switch OLED Vit (Komplett)',
      category: 'Spelkonsoler & Tillbehör',
      vintedPrice: 1750,
      vintedShipping: 49,
      traderaPrice: 2800,
      traderaShipping: 79,
      vintedUrl: 'https://www.vinted.se/catalog?search_text=nintendo+switch+oled',
      traderaUrl: 'https://www.tradera.com/search?q=nintendo+switch+oled',
      notes: 'Bra skick, säljs snabbt till fast pris på Tradera'
    },
    {
      id: '2',
      title: 'Sony WH-1000XM4 Brusreducerande',
      category: 'Högtalare & Ljud',
      vintedPrice: 950,
      vintedShipping: 45,
      traderaPrice: 1850,
      traderaShipping: 65,
      vintedUrl: 'https://www.vinted.se/catalog?search_text=wh-1000xm4',
      traderaUrl: 'https://www.tradera.com/search?q=wh-1000xm4',
      notes: 'Populära lurar, hög omsättningshastighet'
    },
    {
      id: '3',
      title: 'LEGO Star Wars Millennium Falcon 75257',
      category: 'LEGO & Samlarprylar',
      vintedPrice: 850,
      vintedShipping: 59,
      traderaPrice: 1650,
      traderaShipping: 89,
      vintedUrl: 'https://www.vinted.se/catalog?search_text=lego+75257',
      traderaUrl: 'https://www.tradera.com/search?q=lego+75257',
      notes: 'Oöppnad kartong, samlarvärde'
    },
    {
      id: '4',
      title: 'Arc\'teryx Beta LT Jacka (Herr M)',
      category: 'Märkeskläder & Skor',
      vintedPrice: 1900,
      vintedShipping: 49,
      traderaPrice: 3100,
      traderaShipping: 69,
      vintedUrl: 'https://www.vinted.se/catalog?search_text=arcteryx+beta+lt',
      traderaUrl: 'https://www.tradera.com/search?q=arcteryx+beta+lt',
      notes: 'Gore-Tex i toppskick, hög efterfrågan på hösten'
    }
  ]);

  useEffect(() => {
    saveDeals(deals);
  }, [deals]);

  // Egen Kalkylator State (Steg 3)
  const [calcTitle, setCalcTitle] = useState('');
  const [calcCat, setCalcCat] = useState('Elektronik');
  const [calcBuy, setCalcBuy] = useState<number>(1000);
  const [calcBuyShip, setCalcBuyShip] = useState<number>(49);
  const [calcSell, setCalcSell] = useState<number>(1900);
  const [calcSellShip, setCalcSellShip] = useState<number>(69);

  const customCalc = calculateProfit({
    buyPrice: calcBuy,
    buyShipping: calcBuyShip,
    sellPrice: calcSell,
    sellShipping: calcSellShip,
  });

  const addCustomDeal = () => {
    if (!calcTitle.trim()) return;
    const newDeal: Deal = {
      id: Date.now().toString(),
      title: calcTitle,
      category: calcCat,
      vintedPrice: calcBuy,
      vintedShipping: calcBuyShip,
      traderaPrice: calcSell,
      traderaShipping: calcSellShip,
      vintedUrl: `https://www.vinted.se/catalog?search_text=${encodeURIComponent(calcTitle)}`,
      traderaUrl: `https://www.tradera.com/search?q=${encodeURIComponent(calcTitle)}`,
      notes: 'Manuellt inlagd via kalkylatorn'
    };
    setDeals(prev => [newDeal, ...prev]);
    // Se till att det nya objektet syns direkt, även om filtret annars skulle dölja det
    if (selectedCategory !== 'Alla' && selectedCategory !== calcCat) setSelectedCategory('Alla');
    if (customCalc.netProfit < minProfit) setMinProfit(0);
    setCalcTitle('');
    setActiveTab('deals');
  };

  // Tradera API Live Search (Steg 2)
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  const searchTradera = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setSearchError(null);

    try {
      // Anropar via Vite-proxyn så att CORS fungerar och nycklarna hålls säkra
      const response = await fetch(`/api-tradera/v4/search?query=${encodeURIComponent(searchQuery)}`, {
        headers: {
          'X-App-Id': appId,
          'X-App-Key': appKey,
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Tradera svarade med status: ${response.status}`);
      }

      const data = await response.json();
      const items = data.items || data.Items || [];
      setSearchResults(items);
    } catch (err: any) {
      setSearchError(err.message || 'Kunde inte hämta data från Tradera.');
    } finally {
      setIsSearching(false);
    }
  };

  // Filtrera deals
  const filteredDeals = deals.filter(deal => {
    const matchCat = selectedCategory === 'Alla' || deal.category === selectedCategory;
    // minProfit 0 betyder "visa alla", även objekt med förlust
    const matchProfit = minProfit === 0 || dealProfit(deal).netProfit >= minProfit;
    return matchCat && matchProfit;
  });

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0f172a', color: '#f8fafc', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Top Header */}
      <header style={{ borderBottom: '1px solid #1e293b', backgroundColor: '#1e293b80', backdropFilter: 'blur(8px)', padding: '16px 24px', position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ backgroundColor: '#38bdf8', color: '#0f172a', padding: '8px', borderRadius: '8px', display: 'flex' }}>
              <TrendingUp size={24} />
            </div>
            <div>
              <h1 style={{ fontSize: '20px', fontWeight: 'bold', margin: 0, letterSpacing: '-0.02em' }}>Resell Radar Sverige</h1>
              <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>Vinted ➔ Tradera Arbitrage Dashboard</p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', backgroundColor: isApiConfigured ? '#064e3b' : '#7f1d1d', color: isApiConfigured ? '#6ee7b7' : '#fca5a5', padding: '6px 12px', borderRadius: '20px', border: `1px solid ${isApiConfigured ? '#059669' : '#b91c1c'}` }}>
              {isApiConfigured ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              <span>{isApiConfigured ? 'Tradera API Aktivt' : 'Nycklar saknas i .env.local'}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px 16px' }}>
        
        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '1px solid #1e293b', paddingBottom: '12px' }}>
          <button
            onClick={() => setActiveTab('deals')}
            style={{
              padding: '10px 18px',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: 600,
              backgroundColor: activeTab === 'deals' ? '#38bdf8' : '#1e293b',
              color: activeTab === 'deals' ? '#0f172a' : '#94a3b8'
            }}
          >
            <Sparkles size={18} />
            Aktuella Fynd ({filteredDeals.length})
          </button>

          <button
            onClick={() => setActiveTab('traderaSearch')}
            style={{
              padding: '10px 18px',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: 600,
              backgroundColor: activeTab === 'traderaSearch' ? '#38bdf8' : '#1e293b',
              color: activeTab === 'traderaSearch' ? '#0f172a' : '#94a3b8'
            }}
          >
            <Search size={18} />
            Live Tradera Priskoll
          </button>

          <button
            onClick={() => setActiveTab('calc')}
            style={{
              padding: '10px 18px',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: 600,
              backgroundColor: activeTab === 'calc' ? '#38bdf8' : '#1e293b',
              color: activeTab === 'calc' ? '#0f172a' : '#94a3b8'
            }}
          >
            <Plus size={18} />
            Egen Kalkylator
          </button>
        </div>

        {/* TAB 1: ARBITRAGE FYND */}
        {activeTab === 'deals' && (
          <div>
            {/* Filter Bar */}
            <div style={{ backgroundColor: '#1e293b', padding: '16px', borderRadius: '12px', marginBottom: '24px', display: 'flex', flexWrap: 'wrap', gap: '20px', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Filter size={18} style={{ color: '#38bdf8' }} />
                <span style={{ fontSize: '14px', fontWeight: 600 }}>Kategori:</span>
                <select 
                  value={selectedCategory} 
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  style={{ backgroundColor: '#0f172a', color: '#f8fafc', border: '1px solid #334155', borderRadius: '6px', padding: '6px 12px', fontSize: '14px' }}
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '14px', fontWeight: 600 }}>Minsta vinst:</span>
                <input 
                  type="range" 
                  min="0"
                  max="1500"
                  step="50"
                  value={minProfit}
                  onChange={(e) => setMinProfit(Number(e.target.value))}
                  style={{ cursor: 'pointer' }}
                />
                <span style={{ fontSize: '14px', color: '#38bdf8', fontWeight: 'bold' }}>{minProfit === 0 ? 'Visa alla' : `${minProfit} kr`}</span>
              </div>
            </div>

            {/* Grid of Deals */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '20px' }}>
              {filteredDeals.map(deal => {
                const profitInfo = dealProfit(deal);
                const isLoss = profitInfo.netProfit < 0;
                return (
                  <div key={deal.id} style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '20px', border: '1px solid #334155', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                        <span style={{ fontSize: '12px', color: '#38bdf8', backgroundColor: '#0369a130', padding: '4px 8px', borderRadius: '6px' }}>{deal.category}</span>
                        <button 
                          onClick={() => setDeals(prev => prev.filter(d => d.id !== deal.id))}
                          style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}
                          title="Ta bort"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <h3 style={{ fontSize: '16px', fontWeight: 'bold', margin: '0 0 12px 0' }}>{deal.title}</h3>
                      <p style={{ fontSize: '13px', color: '#94a3b8', margin: '0 0 16px 0' }}>{deal.notes}</p>
                      
                      {/* Price Grid */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', backgroundColor: '#0f172a', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                        <div>
                          <div style={{ fontSize: '11px', color: '#94a3b8' }}>KÖP PÅ VINTED</div>
                          <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#f8fafc' }}>{deal.vintedPrice} kr</div>
                          <div style={{ fontSize: '11px', color: '#64748b' }}>Totalkostnad: ~{profitInfo.totalCost} kr</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '11px', color: '#94a3b8' }}>SÄLJ PÅ TRADERA</div>
                          <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#f8fafc' }}>{deal.traderaPrice} kr</div>
                          <div style={{ fontSize: '11px', color: '#64748b' }}>Tradera-avgift: ~{profitInfo.traderaFee} kr</div>
                        </div>
                      </div>

                      {/* Net profit highlight */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: isLoss ? '#7f1d1d40' : '#064e3b40', border: `1px solid ${isLoss ? '#ef4444' : '#059669'}`, padding: '10px 14px', borderRadius: '8px', marginBottom: '16px' }}>
                        <div>
                          <div style={{ fontSize: '11px', color: isLoss ? '#fca5a5' : '#6ee7b7' }}>BERÄKNAD NETTOVINST</div>
                          <div style={{ fontSize: '20px', fontWeight: 'bold', color: isLoss ? '#f87171' : '#34d399' }}>{formatSigned(profitInfo.netProfit)} kr</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '11px', color: isLoss ? '#fca5a5' : '#6ee7b7' }}>MARGINAL</div>
                          <div style={{ fontSize: '16px', fontWeight: 'bold', color: isLoss ? '#f87171' : '#34d399' }}>{formatSigned(profitInfo.margin)}%</div>
                        </div>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <a 
                        href={deal.vintedUrl} 
                        target="_blank" 
                        rel="noreferrer"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', backgroundColor: '#0284c7', color: 'white', padding: '8px', borderRadius: '6px', textDecoration: 'none', fontSize: '13px', fontWeight: 600 }}
                      >
                        Sök Vinted <ExternalLink size={14} />
                      </a>
                      <a 
                        href={deal.traderaUrl} 
                        target="_blank" 
                        rel="noreferrer"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', backgroundColor: '#f59e0b', color: '#0f172a', padding: '8px', borderRadius: '6px', textDecoration: 'none', fontSize: '13px', fontWeight: 600 }}
                      >
                        Sök Tradera <ExternalLink size={14} />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: LIVE TRADERA SEARCH */}
        {activeTab === 'traderaSearch' && (
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold', margin: '0 0 8px 0' }}>Sök direkt via Traderas REST API</h2>
            <p style={{ fontSize: '14px', color: '#94a3b8', margin: '0 0 20px 0' }}>
              Testa vad produkter säljs för just nu på Tradera. Appen gör ett säkert anrop via din lokala Vite-proxy.
            </p>

            <form onSubmit={searchTradera} style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
              <input 
                type="text" 
                placeholder="T.ex. Nintendo Switch, Sonos Roam, Pokemon..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ flex: 1, backgroundColor: '#0f172a', color: '#f8fafc', border: '1px solid #334155', borderRadius: '8px', padding: '10px 14px', fontSize: '14px' }}
              />
              <button 
                type="submit" 
                disabled={isSearching}
                style={{ backgroundColor: '#38bdf8', color: '#0f172a', border: 'none', borderRadius: '8px', padding: '10px 20px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Search size={18} />
                {isSearching ? 'Söker...' : 'Sök på Tradera'}
              </button>
            </form>

            {searchError && (
              <div style={{ backgroundColor: '#7f1d1d40', border: '1px solid #ef4444', color: '#fca5a5', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                {searchError}
              </div>
            )}

            {searchResults.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                {searchResults.map((item: any) => {
                  const price = item.buyItNowPrice ?? item.BuyItNowPrice ?? item.maxBid ?? item.MaxBid;
                  return (
                  <div key={item.id || item.Id} style={{ backgroundColor: '#0f172a', borderRadius: '8px', padding: '14px', border: '1px solid #334155' }}>
                    {item.thumbnailLink || item.ThumbnailLink ? (
                      <img 
                        src={item.thumbnailLink || item.ThumbnailLink} 
                        alt="" 
                        style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '6px', marginBottom: '8px' }} 
                      />
                    ) : null}
                    <div style={{ fontWeight: 'bold', fontSize: '14px', marginBottom: '6px' }}>
                      {item.shortDescription || item.ShortDescription || item.title || 'Annons'}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
                      <div>
                        <div style={{ fontSize: '11px', color: '#94a3b8' }}>PRIS / BUD</div>
                        <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#38bdf8' }}>
                          {price != null && price !== '' ? `${price} kr` : 'Se annons'}
                        </div>
                      </div>
                      <a 
                        href={`https://www.tradera.com/item/${item.id || item.Id}`} 
                        target="_blank" 
                        rel="noreferrer"
                        style={{ color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', textDecoration: 'none' }}
                      >
                        Öppna <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>
                  );
                })}
              </div>
            ) : (
              !isSearching && (
                <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                  Gör en sökning ovan för att hämta live-annonser från Tradera!
                </div>
              )
            )}
          </div>
        )}

        {/* TAB 3: EGEN KALKYLATOR */}
        {activeTab === 'calc' && (
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155', maxWidth: '700px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold', margin: '0 0 8px 0' }}>Kalkylator för egna objekt</h2>
            <p style={{ fontSize: '14px', color: '#94a3b8', margin: '0 0 20px 0' }}>
              Hittat något spännande på Vinted? Skriv in priserna här för att direkt se om affären ger över 500 kr i nettovinst efter alla avgifter.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', color: '#94a3b8', marginBottom: '6px' }}>Objektets namn</label>
                <input 
                  type="text" 
                  placeholder="T.ex. Apple AirPods Max Space Gray" 
                  value={calcTitle}
                  onChange={(e) => setCalcTitle(e.target.value)}
                  style={{ width: '100%', boxSizing: 'border-box', backgroundColor: '#0f172a', color: '#f8fafc', border: '1px solid #334155', borderRadius: '8px', padding: '10px 14px', fontSize: '14px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', color: '#94a3b8', marginBottom: '6px' }}>Kategori</label>
                <select 
                  value={calcCat}
                  onChange={(e) => setCalcCat(e.target.value)}
                  style={{ width: '100%', boxSizing: 'border-box', backgroundColor: '#0f172a', color: '#f8fafc', border: '1px solid #334155', borderRadius: '8px', padding: '10px 14px', fontSize: '14px' }}
                >
                  {CATEGORIES.filter(c => c !== 'Alla').map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', color: '#94a3b8', marginBottom: '6px' }}>Inköpspris Vinted (SEK)</label>
                  <input 
                    type="number"
                    min="0"
                    value={calcBuy}
                    onChange={(e) => setCalcBuy(toAmount(e.target.value))}
                    style={{ width: '100%', boxSizing: 'border-box', backgroundColor: '#0f172a', color: '#f8fafc', border: '1px solid #334155', borderRadius: '8px', padding: '10px 14px', fontSize: '14px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', color: '#94a3b8', marginBottom: '6px' }}>Vinted Frakt (SEK)</label>
                  <input 
                    type="number"
                    min="0"
                    value={calcBuyShip}
                    onChange={(e) => setCalcBuyShip(toAmount(e.target.value))}
                    style={{ width: '100%', boxSizing: 'border-box', backgroundColor: '#0f172a', color: '#f8fafc', border: '1px solid #334155', borderRadius: '8px', padding: '10px 14px', fontSize: '14px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', color: '#94a3b8', marginBottom: '6px' }}>Planerat Tradera-pris (SEK)</label>
                  <input 
                    type="number"
                    min="0"
                    value={calcSell}
                    onChange={(e) => setCalcSell(toAmount(e.target.value))}
                    style={{ width: '100%', boxSizing: 'border-box', backgroundColor: '#0f172a', color: '#f8fafc', border: '1px solid #334155', borderRadius: '8px', padding: '10px 14px', fontSize: '14px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', color: '#94a3b8', marginBottom: '6px' }}>Din frakt när du skickar (SEK)</label>
                  <input 
                    type="number"
                    min="0"
                    value={calcSellShip}
                    onChange={(e) => setCalcSellShip(toAmount(e.target.value))}
                    style={{ width: '100%', boxSizing: 'border-box', backgroundColor: '#0f172a', color: '#f8fafc', border: '1px solid #334155', borderRadius: '8px', padding: '10px 14px', fontSize: '14px' }}
                  />
                </div>
              </div>

              {/* Vinstsammanställning */}
              <div style={{ backgroundColor: '#0f172a', padding: '16px', borderRadius: '8px', border: '1px solid #334155', marginTop: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '14px' }}>
                  <span style={{ color: '#94a3b8' }}>Total kostnad (köp, köparskydd {customCalc.vintedProtection} kr, båda frakterna):</span>
                  <span>{customCalc.totalCost} kr</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '14px' }}>
                  <span style={{ color: '#94a3b8' }}>Tradera provision (10%, max 200 kr):</span>
                  <span>-{customCalc.traderaFee} kr</span>
                </div>
                <div style={{ borderTop: '1px solid #334155', paddingTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 'bold' }}>Nettovinst:</span>
                  <span style={{ fontSize: '20px', fontWeight: 'bold', color: customCalc.netProfit >= 500 ? '#34d399' : '#f87171' }}>
                    {formatSigned(customCalc.netProfit)} kr ({formatSigned(customCalc.margin)}%)
                  </span>
                </div>
              </div>

              <button 
                onClick={addCustomDeal}
                disabled={!calcTitle.trim()}
                style={{
                  backgroundColor: calcTitle.trim() ? '#38bdf8' : '#334155',
                  color: calcTitle.trim() ? '#0f172a' : '#94a3b8',
                  padding: '12px',
                  borderRadius: '8px',
                  border: 'none',
                  fontWeight: 'bold',
                  cursor: calcTitle.trim() ? 'pointer' : 'not-allowed',
                  marginTop: '12px'
                }}
              >
                Spara objekt till dashboarden
              </button>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
