// Samma formel finns i android/.../VintedWatchService.java (vinst i aviseringar)
export const calculateProfit = (vintedPrice: number, vintedShipping: number, traderaPrice: number) => {
  // Vinted köparskydd: 8 kr fast + 5% av varuvärdet
  const vintedProtection = 8 + (vintedPrice * 0.05);
  const totalCost = vintedPrice + vintedShipping + vintedProtection;

  // Tradera provision: 10% av klubbat pris, tak på 200 kr
  const traderaFee = Math.min(traderaPrice * 0.10, 200);
  const netRevenue = traderaPrice - traderaFee;

  const netProfit = netRevenue - totalCost;
  const margin = totalCost > 0 ? (netProfit / totalCost) * 100 : 0;

  return {
    totalCost: Math.round(totalCost),
    traderaFee: Math.round(traderaFee),
    netProfit: Math.round(netProfit),
    margin: Math.round(margin)
  };
};
