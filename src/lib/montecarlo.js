// ── Gaussian random number (Box-Muller transform) ─────────────────────────────
function gaussianRandom(mean = 0, std = 1) {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return mean + std * Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

// ── Core Monte Carlo engine ───────────────────────────────────────────────────
export function runMonteCarlo({
  initialRevenue,
  revenueGrowthPct,       // monthly growth rate %
  revenueSigmaPct = 20,   // uncertainty on revenue ±%
  fixedCosts,
  variableCostPct,        // % of revenue
  initialInvestment,
  months = 24,
  iterations = 10000,
}) {
  const results = [];
  const bankruptcyCount = { value: 0 };

  for (let i = 0; i < iterations; i++) {
    let cumulativeCash = -initialInvestment;
    let revenue = initialRevenue;
    let bankrupt = false;

    for (let m = 0; m < months; m++) {
      // Revenue with uncertainty
      const revMultiplier = gaussianRandom(1, revenueSigmaPct / 100);
      const actualRevenue = Math.max(0, revenue * revMultiplier);

      // Costs
      const varCosts    = actualRevenue * (variableCostPct / 100);
      const totalCosts  = fixedCosts + varCosts;
      const netCashFlow = actualRevenue - totalCosts;

      cumulativeCash += netCashFlow;

      // Grow revenue for next month
      revenue *= (1 + gaussianRandom(revenueGrowthPct / 100, 0.02));
      revenue  = Math.max(0, revenue);

      if (cumulativeCash < -initialInvestment * 3) {
        bankrupt = true;
        break;
      }
    }

    if (bankrupt) bankruptcyCount.value++;
    results.push(cumulativeCash);
  }

  results.sort((a, b) => a - b);

  return {
    results,
    iterations,
    months,
    bankruptcyProbability: +((bankruptcyCount.value / iterations) * 100).toFixed(2),
    p10:    results[Math.floor(iterations * 0.10)],
    p25:    results[Math.floor(iterations * 0.25)],
    p50:    results[Math.floor(iterations * 0.50)],
    p75:    results[Math.floor(iterations * 0.75)],
    p90:    results[Math.floor(iterations * 0.90)],
    mean:   results.reduce((a, b) => a + b, 0) / iterations,
    min:    results[0],
    max:    results[iterations - 1],
  };
}

// ── Build histogram buckets for visualization ─────────────────────────────────
export function buildHistogram(results, buckets = 40) {
  const min = results[0];
  const max = results[results.length - 1];
  const range = max - min || 1;
  const bucketSize = range / buckets;

  const bins = Array.from({ length: buckets }, (_, i) => ({
    min: min + i * bucketSize,
    max: min + (i + 1) * bucketSize,
    count: 0,
    pct: 0,
  }));

  for (const v of results) {
    const idx = Math.min(Math.floor((v - min) / bucketSize), buckets - 1);
    bins[idx].count++;
  }

  const total = results.length;
  for (const b of bins) b.pct = (b.count / total) * 100;

  return { bins, bucketSize, min, max };
}

// ── Monthly cash-flow simulation (single run for chart) ───────────────────────
export function simulateMonthlyPaths({
  initialRevenue,
  revenueGrowthPct,
  revenueSigmaPct = 20,
  fixedCosts,
  variableCostPct,
  initialInvestment,
  months = 24,
  paths = 20,
}) {
  const allPaths = [];

  for (let p = 0; p < paths; p++) {
    let cumulativeCash = -initialInvestment;
    let revenue = initialRevenue;
    const path = [{ month: 0, value: cumulativeCash }];

    for (let m = 1; m <= months; m++) {
      const revMultiplier  = gaussianRandom(1, revenueSigmaPct / 100);
      const actualRevenue  = Math.max(0, revenue * revMultiplier);
      const totalCosts     = fixedCosts + actualRevenue * (variableCostPct / 100);
      cumulativeCash      += actualRevenue - totalCosts;
      revenue             *= (1 + gaussianRandom(revenueGrowthPct / 100, 0.02));
      revenue              = Math.max(0, revenue);
      path.push({ month: m, value: cumulativeCash });
    }

    allPaths.push(path);
  }

  return allPaths;
}

// ── Churn survival curve (exponential decay) ──────────────────────────────────
export function buildChurnCurve({ initialCustomers = 1000, monthlyChurnPct, months = 24 }) {
  const curve = [{ month: 0, customers: initialCustomers, retained: 100 }];
  let customers = initialCustomers;
  const rate = monthlyChurnPct / 100;

  for (let m = 1; m <= months; m++) {
    customers = Math.max(0, customers * (1 - rate));
    curve.push({
      month: m,
      customers: Math.round(customers),
      retained: +((customers / initialCustomers) * 100).toFixed(1),
    });
  }
  return curve;
}

// ── LTV projection over time ──────────────────────────────────────────────────
export function buildLTVCurve({ arpu, monthlyChurnPct, months = 24 }) {
  const rate  = monthlyChurnPct / 100;
  const curve = [];
  let ltv     = 0;
  let prob    = 1;

  for (let m = 1; m <= months; m++) {
    ltv += arpu * prob;
    prob *= (1 - rate);
    curve.push({ month: m, ltv: +ltv.toFixed(2), retentionProb: +(prob * 100).toFixed(1) });
  }
  return curve;
}
