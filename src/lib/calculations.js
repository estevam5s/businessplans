// ── Break-even ────────────────────────────────────────────────────────────────
export function calcBreakEven({ fixedCosts, unitPrice, unitCost }) {
  const contribution = unitPrice - unitCost;
  if (contribution <= 0) return { units: Infinity, revenue: Infinity, marginPct: 0 };
  const units = Math.ceil(fixedCosts / contribution);
  const revenue = units * unitPrice;
  const marginPct = (contribution / unitPrice) * 100;
  return { units, revenue, marginPct: +marginPct.toFixed(2), contribution };
}

// ── ROI ───────────────────────────────────────────────────────────────────────
export function calcROI({ initialInvestment, netProfit }) {
  if (initialInvestment === 0) return 0;
  return +((netProfit / initialInvestment) * 100).toFixed(2);
}

// ── Payback ───────────────────────────────────────────────────────────────────
export function calcPayback({ initialInvestment, monthlyProfit }) {
  if (monthlyProfit <= 0) return Infinity;
  return +(initialInvestment / monthlyProfit).toFixed(1);
}

// ── Churn & LTV ───────────────────────────────────────────────────────────────
export function calcLTV({ avgRevenuePerUser, churnRateMonthly }) {
  if (churnRateMonthly <= 0 || churnRateMonthly >= 100) return 0;
  const churn = churnRateMonthly / 100;
  return +(avgRevenuePerUser / churn).toFixed(2);
}

export function calcCACRatio({ ltv, cac }) {
  if (cac === 0) return Infinity;
  return +(ltv / cac).toFixed(2);
}

// ── Monthly projections ───────────────────────────────────────────────────────
export function projectRevenue({ initialRevenue, growthRateMonthly, months }) {
  const rate = growthRateMonthly / 100;
  return Array.from({ length: months }, (_, i) => ({
    month: i + 1,
    revenue: +(initialRevenue * Math.pow(1 + rate, i)).toFixed(2),
  }));
}

// ── Cash flow ─────────────────────────────────────────────────────────────────
export function calcCashFlow({ revenues, expenses }) {
  return revenues.map((rev, i) => ({
    month: i + 1,
    revenue: rev,
    expense: expenses[i] ?? 0,
    net: rev - (expenses[i] ?? 0),
  }));
}

// ── TAM/SAM/SOM ───────────────────────────────────────────────────────────────
export function calcTAMSAMSOM({ tam, samPct, somPct }) {
  const sam = +(tam * (samPct / 100)).toFixed(2);
  const som = +(sam * (somPct / 100)).toFixed(2);
  return { tam, sam, som };
}

// ── Viability score (0-100) ───────────────────────────────────────────────────
export function calcViabilityScore({ marginPct, paybackMonths, cacRatio, churnRate }) {
  let score = 0;
  // Margin contribution (0–35)
  score += Math.min(35, (marginPct / 80) * 35);
  // Payback (0–30)
  if (paybackMonths < 6)       score += 30;
  else if (paybackMonths < 12) score += 22;
  else if (paybackMonths < 24) score += 14;
  else if (paybackMonths < 36) score += 6;
  // LTV/CAC ratio (0–20)
  if (cacRatio >= 3)           score += 20;
  else if (cacRatio >= 2)      score += 14;
  else if (cacRatio >= 1)      score += 7;
  // Churn (0–15)
  if (churnRate < 2)           score += 15;
  else if (churnRate < 5)      score += 10;
  else if (churnRate < 10)     score += 5;

  return Math.round(Math.min(100, Math.max(0, score)));
}

// ── Format helpers ────────────────────────────────────────────────────────────
export function formatCurrency(value, currency = "BRL") {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(value);
}

export function formatNumber(value) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

export function formatPct(value) {
  return `${value.toFixed(1)}%`;
}
