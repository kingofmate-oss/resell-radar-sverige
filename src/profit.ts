// Avgiftsantaganden. Kontrollera mot Vinteds och Traderas aktuella prislistor.
export const VINTED_PROTECTION_FIXED = 8; // kr per köp
export const VINTED_PROTECTION_RATE = 0.05; // andel av varupriset
export const TRADERA_FEE_RATE = 0.1; // provision på slutpriset
export const TRADERA_FEE_CAP = 200; // kr, tak för provisionen

export interface ProfitInput {
  /** Varupris på Vinted */
  buyPrice: number;
  /** Frakt du betalar när du köper på Vinted */
  buyShipping: number;
  /** Slutpris på Tradera (exkl. frakt) */
  sellPrice: number;
  /** Frakt du själv betalar när du skickar varan till Tradera-köparen.
   *  Sätt 0 om köparen betalar frakten fullt ut. */
  sellShipping: number;
}

export interface ProfitResult {
  vintedProtection: number;
  totalCost: number;
  traderaFee: number;
  netProfit: number;
  margin: number;
}

const nonNegative = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function calculateProfit(input: ProfitInput): ProfitResult {
  const buyPrice = nonNegative(input.buyPrice);
  const buyShipping = nonNegative(input.buyShipping);
  const sellPrice = nonNegative(input.sellPrice);
  const sellShipping = nonNegative(input.sellShipping);

  const vintedProtection = buyPrice > 0 ? VINTED_PROTECTION_FIXED + buyPrice * VINTED_PROTECTION_RATE : 0;
  const traderaFee = Math.min(sellPrice * TRADERA_FEE_RATE, TRADERA_FEE_CAP);
  const totalCost = buyPrice + buyShipping + vintedProtection + sellShipping;
  const netProfit = sellPrice - traderaFee - totalCost;
  const margin = totalCost > 0 ? (netProfit / totalCost) * 100 : 0;

  return {
    vintedProtection: Math.round(vintedProtection),
    totalCost: Math.round(totalCost),
    traderaFee: Math.round(traderaFee),
    netProfit: Math.round(netProfit),
    margin: Math.round(margin),
  };
}

/** Formaterar ett belopp med rätt tecken, t.ex. "+120", "−80", "0". */
export function formatSigned(n: number): string {
  if (n > 0) return `+${n}`;
  if (n < 0) return `−${Math.abs(n)}`;
  return '0';
}
