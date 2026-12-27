// ── Industry benchmark database ───────────────────────────────────────────────
// Sources: SaaStr, ChartMogul, Bessemer State of Cloud, McKinsey, CB Insights

export const INDUSTRY_BENCHMARKS = {
  "Tecnologia / SaaS": {
    avgChurnMonthly: 3.2,
    topChurnMonthly: 1.0,       // top quartile
    avgLTVCAC: 3.5,
    topLTVCAC: 5.0,
    avgPaybackMonths: 14,
    avgGrowthMonthly: 8,
    avgGrossMargem: 72,          // %
    successRate5y: 22,           // % of startups alive at 5y
    avgCAC: 400,
    avgARPU: 250,
    notes: "B2B SaaS tem churn menor que B2C. LTV/CAC ≥ 3 é o padrão investível.",
  },
  "E-commerce": {
    avgChurnMonthly: 6.5,
    topChurnMonthly: 2.8,
    avgLTVCAC: 2.2,
    topLTVCAC: 3.8,
    avgPaybackMonths: 8,
    avgGrowthMonthly: 12,
    avgGrossMargem: 38,
    successRate5y: 18,
    avgCAC: 45,
    avgARPU: 180,
    notes: "Margem baixa exige alto volume. Frete e logística são gargalos.",
  },
  "Alimentação": {
    avgChurnMonthly: 8.0,
    topChurnMonthly: 3.5,
    avgLTVCAC: 1.8,
    topLTVCAC: 3.0,
    avgPaybackMonths: 6,
    avgGrowthMonthly: 7,
    avgGrossMargem: 42,
    successRate5y: 15,
    avgCAC: 30,
    avgARPU: 120,
    notes: "Alta concorrência local. Diferenciação por nicho é essencial.",
  },
  "Saúde": {
    avgChurnMonthly: 2.5,
    topChurnMonthly: 0.8,
    avgLTVCAC: 4.2,
    topLTVCAC: 6.5,
    avgPaybackMonths: 18,
    avgGrowthMonthly: 9,
    avgGrossMargem: 55,
    successRate5y: 28,
    avgCAC: 350,
    avgARPU: 300,
    notes: "Ciclo de venda longo, mas retenção alta. Regulação é barreira de entrada.",
  },
  "Educação": {
    avgChurnMonthly: 4.8,
    topChurnMonthly: 1.8,
    avgLTVCAC: 2.8,
    topLTVCAC: 4.5,
    avgPaybackMonths: 12,
    avgGrowthMonthly: 10,
    avgGrossMargem: 60,
    successRate5y: 20,
    avgCAC: 180,
    avgARPU: 200,
    notes: "EdTech cresce 15%/ano globalmente. Engajamento é o principal desafio.",
  },
  "Varejo": {
    avgChurnMonthly: 7.0,
    topChurnMonthly: 3.0,
    avgLTVCAC: 2.0,
    topLTVCAC: 3.2,
    avgPaybackMonths: 7,
    avgGrowthMonthly: 6,
    avgGrossMargem: 35,
    successRate5y: 14,
    avgCAC: 40,
    avgARPU: 150,
    notes: "Omnichannel é essencial. Margem pressionada por marketplaces.",
  },
  "Serviços": {
    avgChurnMonthly: 4.0,
    topChurnMonthly: 1.5,
    avgLTVCAC: 3.0,
    topLTVCAC: 5.0,
    avgPaybackMonths: 10,
    avgGrowthMonthly: 7,
    avgGrossMargem: 50,
    successRate5y: 24,
    avgCAC: 200,
    avgARPU: 350,
    notes: "Escalabilidade limitada pelo capital humano. Automação muda o jogo.",
  },
  "Indústria": {
    avgChurnMonthly: 1.8,
    topChurnMonthly: 0.5,
    avgLTVCAC: 4.5,
    topLTVCAC: 7.0,
    avgPaybackMonths: 24,
    avgGrowthMonthly: 4,
    avgGrossMargem: 30,
    successRate5y: 32,
    avgCAC: 1500,
    avgARPU: 2000,
    notes: "Alto CAPEX inicial. Clientes são fiéis por anos quando conquistas.",
  },
  "Outro": {
    avgChurnMonthly: 5.0,
    topChurnMonthly: 2.0,
    avgLTVCAC: 2.5,
    topLTVCAC: 4.0,
    avgPaybackMonths: 12,
    avgGrowthMonthly: 8,
    avgGrossMargem: 45,
    successRate5y: 20,
    avgCAC: 200,
    avgARPU: 200,
    notes: "Dados médios do mercado geral brasileiro.",
  },
};

export function getBenchmark(segment) {
  return INDUSTRY_BENCHMARKS[segment] || INDUSTRY_BENCHMARKS["Outro"];
}

// ── Success probability model ─────────────────────────────────────────────────
// Multi-factor weighted model based on real startup data
export function calcSuccessProbability({
  marginPct      = 0,
  paybackMonths  = Infinity,
  cacRatio       = 0,
  churnRate      = 10,
  marketSizeBRL  = 0,
  growthTrend    = 0,     // -1 declining, 0 stable, 1 growing, 2 hot
  competitionLevel = 3,   // 1 low … 5 very high
  teamScore      = 3,     // 1 none … 5 expert
  hasRevenue     = false,
  hasCustomers   = false,
  segment        = "Outro",
}) {
  const benchmark = getBenchmark(segment);
  let score = 0;

  // ── 1. Financial health (30 pts) ───────────────────────────────────────────
  // Margin vs benchmark
  const marginRatio = marginPct / (benchmark.avgGrossMargem || 50);
  score += Math.min(10, marginRatio * 10);

  // Payback vs benchmark
  if (isFinite(paybackMonths)) {
    const paybackRatio = benchmark.avgPaybackMonths / Math.max(paybackMonths, 1);
    score += Math.min(10, paybackRatio * 10);
  }

  // LTV/CAC vs benchmark
  const cacRatioScore = Math.min(10, (cacRatio / benchmark.avgLTVCAC) * 10);
  score += cacRatioScore;

  // ── 2. Market opportunity (25 pts) ────────────────────────────────────────
  // Market size (TAM)
  if (marketSizeBRL >= 1e9)       score += 12;
  else if (marketSizeBRL >= 1e8)  score += 8;
  else if (marketSizeBRL >= 1e7)  score += 5;
  else if (marketSizeBRL > 0)     score += 2;

  // Trend bonus
  score += Math.max(0, (growthTrend + 1) * 3.25); // 0, 3.25, 6.5, 9.75 → max 10+

  // Growth rate vs benchmark
  const trendScore = Math.min(3, growthTrend + 1);
  score += trendScore;

  // ── 3. Competition (20 pts) ───────────────────────────────────────────────
  const competitionScore = Math.max(0, 20 - competitionLevel * 3.5);
  score += competitionScore;

  // ── 4. Team (15 pts) ──────────────────────────────────────────────────────
  score += teamScore * 3; // max 15

  // ── 5. Traction validation (10 pts) ───────────────────────────────────────
  if (hasRevenue)   score += 6;
  if (hasCustomers) score += 4;

  // ── 6. Churn penalty ──────────────────────────────────────────────────────
  const churnPenalty = Math.max(0, (churnRate - benchmark.avgChurnMonthly) * 1.5);
  score = Math.max(0, score - churnPenalty);

  const raw = Math.round(Math.min(95, Math.max(5, score)));

  // Clamp around industry success rate as anchor
  const floor = benchmark.successRate5y - 5;
  const ceil  = Math.min(95, benchmark.successRate5y + 45);

  return Math.round(Math.min(ceil, Math.max(floor, raw)));
}

// ── Trend scoring from keyword match ─────────────────────────────────────────
export const TREND_KEYWORDS = {
  hot: [
    "ia", "inteligência artificial", "saas", "fintech", "healthtech", "edtech",
    "sustentabilidade", "esg", "marketplace", "automação", "chatbot", "analytics",
    "machine learning", "blockchain", "cleantech", "agritech",
  ],
  growing: [
    "tecnologia", "digital", "software", "aplicativo", "online", "delivery",
    "saúde", "educação", "consultoria", "e-commerce", "assinatura", "servico",
  ],
  stable: [
    "varejo", "alimentação", "produto", "loja", "empresa", "serviços",
    "indústria", "logística", "transporte",
  ],
  declining: [
    "impresso", "físico apenas", "papel", "fax", "cd", "dvd",
  ],
};

export function detectTrend(text) {
  const lower = (text || "").toLowerCase();
  for (const kw of TREND_KEYWORDS.hot)      if (lower.includes(kw)) return 2;
  for (const kw of TREND_KEYWORDS.growing)   if (lower.includes(kw)) return 1;
  for (const kw of TREND_KEYWORDS.declining) if (lower.includes(kw)) return -1;
  return 0;
}
