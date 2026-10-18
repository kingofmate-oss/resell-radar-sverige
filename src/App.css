import React, { useState, useMemo } from 'react';
import { ExternalLink, TrendingUp, ShieldCheck, Sparkles, Filter, Calculator } from 'lucide-react';

type CategoryId = 'elektronik' | 'klader' | 'ljud' | 'spel' | 'lego' | 'ovrigt';

interface ArbitrageDeal {
  id: string;
  title: string;
  category: CategoryId;
  buyFrom: 'Vinted' | 'Tradera';
  buyPrice: number;
  inboundShipping: number;
  buyUrl: string;
  sellTo: 'Tradera' | 'Vinted';
  estimatedSellPrice: number;
  sellUrl?: string;
  netProfitSek: number;
  profitMarginPct: number;
  confidenceScore: number;
}

const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: 'elektronik', label: 'Elektronik' },
  { id: 'klader', label: 'Märkeskläder & Skor' },
  { id: 'ljud', label: 'Högtalare & Ljud' },
  { id: 'spel', label: 'Spelkonsoler & Tillbehör' },
  { id: 'lego', label: 'LEGO & Samlarprylar' },
  { id: 'ovrigt', label: 'Övrigt' },
];

const INITIAL_DEALS: ArbitrageDeal[] = [
  {
    id: '1',
    title: 'Sony WH-1000XM4 Trådlösa Brusreducerande Hörlurar',
    category: 'ljud',
    buyFrom: 'Vinted',
    buyPrice: 850,
    inboundShipping: 59,
    buyUrl: 'https://www.vinted.se',
    sellTo: 'Tradera',
    estimatedSellPrice: 1650,
    sellUrl: 'https://www.tradera.com',
    netProfitSek: 535,
    profitMarginPct: 32.4,
    confidenceScore: 94,
  },
  {
    id: '2',
    title: 'Nintendo Switch OLED Vit (Komplett i kartong)',
    category: 'spel',
    buyFrom: 'Vinted',
    buyPrice: 1600,
    inboundShipping: 69,
    buyUrl: 'https://www.vinted.se',
    sellTo: 'Tradera',
    estimatedSellPrice: 2550,
    sellUrl: 'https://www.tradera.com',
    netProfitSek: 643,
    profitMarginPct: 25.2,
    confidenceScore: 98,
  },
  {
    id: '3',
    title: 'LEGO Star Wars 75192 Millennium Falcon (Oöppnad)',
    category: 'lego',
    buyFrom: 'Vinted',
    buyPrice: 5200,
    inboundShipping: 89,
    buyUrl: 'https://www.vinted.se',
    sellTo: 'Tradera',
    estimatedSellPrice: 6500,
    sellUrl: 'https://www.tradera.com',
    netProfitSek: 743,
    profitMarginPct: 11.4,
    confidenceScore: 91,
  },
  {
    id: '4',
    title: 'Acne Studios Canada Ullhalsduk Gråmelerad',
    category: 'klader',
    buyFrom: 'Vinted',
    buyPrice: 450,
    inboundShipping: 49,
    buyUrl: 'https://www.vinted.se',
    sellTo: 'Tradera',
    estimatedSellPrice: 1200,
    sellUrl: 'https://www.tradera.com',
    netProfitSek: 550,
    profitMarginPct: 45.8,
    confidenceScore: 89,
  },
  {
    id: '5',
    title: 'Apple iPad 9th Gen 64GB WiFi Rymdgrå',
    category: 'elektronik',
    buyFrom: 'Vinted',
    buyPrice: 1800,
    inboundShipping: 59,
    buyUrl: 'https://www.vinted.se',
    sellTo: 'Tradera',
    estimatedSellPrice: 2700,
    sellUrl: 'https://www.tradera.com',
    netProfitSek: 543,
    profitMarginPct: 20.1,
    confidenceScore: 96,
  },
];

export default function App() {
  const [selectedCat, setSelectedCat] = useState<string>('alla');
  const [minProfit, setMinProfit] = useState<number>(500);

  const filteredDeals = useMemo(() => {
    return INITIAL_DEALS.filter((d) => {
      const matchCat = selectedCat === 'alla' || d.category === selectedCat;
      const matchProfit = d.netProfitSek >= minProfit;
      return matchCat && matchProfit;
    });
  }, [selectedCat, minProfit]);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', color: '#0f172a', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ maxWidth: 1120, margin: '0 auto', padding: '24px 16px' }}>
        
        {/* Header */}
        <header style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: 16, marginBottom: 24, gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
              Resell Radar Sverige <Sparkles size={22} color="#f59e0b" />
            </h1>
            <p style={{ margin: '4px 0 0 0', fontSize: 14, color: '#64748b' }}>
              Arbitrage mellan Vinted och Tradera med lagliga datakällor och nettovinstkalkyl.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, backgroundColor: '#ecfdf5', color: '#065f46', padding: '6px 12px', borderRadius: 20, fontSize: 12, border: '1px solid #a7f3d0' }}>
            <ShieldCheck size={16} /> Endast godkända datakällor (inga förbjudna botar)
          </div>
        </header>

        {/* Filter */}
        <div style={{ backgroundColor: '#fff', padding: 16, borderRadius: 12, border: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Filter size={14} /> Kategori:
            </span>
            <button
              onClick={() => setSelectedCat('alla')}
              style={{ padding: '6px 12px', borderRadius: 8, fontSize: 13, border: 'none', cursor: 'pointer', backgroundColor: selectedCat === 'alla' ? '#2563eb' : '#f1f5f9', color: selectedCat === 'alla' ? '#fff' : '#334155' }}
            >
              Alla
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCat(c.id)}
                style={{ padding: '6px 12px', borderRadius: 8, fontSize: 13, border: 'none', cursor: 'pointer', backgroundColor: selectedCat === c.id ? '#2563eb' : '#f1f5f9', color: selectedCat === c.id ? '#fff' : '#334155' }}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: '#475569' }}>Minsta nettovinst:</label>
            <input
              type="number"
              value={minProfit}
              onChange={(e) => setMinProfit(Number(e.target.value) || 0)}
              style={{ width: 90, padding: '6px 8px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 14, fontWeight: 600, textAlign: 'right' }}
            />
            <span style={{ fontSize: 13, color: '#64748b' }}>SEK</span>
          </div>
        </div>

        {/* Deals Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {filteredDeals.map((deal) => (
            <div key={deal.id} style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#64748b', marginBottom: 8, textTransform: 'uppercase', fontWeight: 700 }}>
                  <span style={{ color: '#2563eb' }}>{deal.category}</span>
                  <span style={{ backgroundColor: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>{deal.confidenceScore}% match</span>
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 14px 0', lineHeight: 1.4 }}>{deal.title}</h3>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, backgroundColor: '#f8fafc', padding: 12, borderRadius: 8, marginBottom: 16 }}>
                  <div>
                    <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>Köp på {deal.buyFrom}:</span>
                    <strong style={{ fontSize: 15 }}>{deal.buyPrice} kr</strong>
                    <span style={{ fontSize: 10, color: '#94a3b8', display: 'block' }}>inkl. skydd & frakt</span>
                  </div>
                  <div>
                    <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>Sälj på {deal.sellTo}:</span>
                    <strong style={{ fontSize: 15 }}>{deal.estimatedSellPrice} kr</strong>
                    <span style={{ fontSize: 10, color: '#94a3b8', display: 'block' }}>efter 10% prov.</span>
                  </div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderTop: '1px solid #f1f5f9', paddingTop: 12, marginBottom: 14 }}>
                  <span style={{ fontSize: 13, color: '#475569', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <TrendingUp size={16} color="#059669" /> Nettovinst:
                  </span>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: 20, fontWeight: 800, color: '#059669' }}>+{deal.netProfitSek} SEK</span>
                    <span style={{ fontSize: 11, color: '#94a3b8', display: 'block' }}>({deal.profitMarginPct}% marginal)</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <a
                    href={deal.buyUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{ flex: 1, backgroundColor: '#2563eb', color: '#fff', textDecoration: 'none', padding: '8px 12px', borderRadius: 6, fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
                  >
                    Köpannons <ExternalLink size={13} />
                  </a>
                  <a
                    href={deal.sellUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{ flex: 1, backgroundColor: '#f1f5f9', color: '#334155', textDecoration: 'none', padding: '8px 12px', borderRadius: 6, fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
                  >
                    Referens <ExternalLink size={13} />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>

        {filteredDeals.length === 0 && (
          <div style={{ textAlign: 'center', padding: '48px 16px', backgroundColor: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', color: '#64748b' }}>
            Inga objekt uppfyller kraven med minst {minProfit} SEK i nettovinst.
          </div>
        )}

      </div>
    </div>
  );
}
