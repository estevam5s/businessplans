import { useState, useMemo, useCallback } from "react";
import { runMonteCarlo, simulateMonthlyPaths, buildChurnCurve, buildLTVCurve } from "@/lib/montecarlo";
import { getBenchmark, calcSuccessProbability, detectTrend, INDUSTRY_BENCHMARKS } from "@/lib/benchmarks";
import { formatCurrency } from "@/lib/calculations";
import { MonteCarloChart, MonteCarloPathsChart } from "@/components/features/MonteCarloChart";
import { SuccessScoreCard } from "@/components/features/SuccessScoreCard";
import { complete } from "@/lib/openrouter";
import { useToast } from "@/store/toastStore";

const SEGMENTS = Object.keys(INDUSTRY_BENCHMARKS);

// ── Sliders / inputs helpers ──────────────────────────────────────────────────
function Field({ label, hint, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <label style={{ fontSize: 12, color: "var(--text2)", fontWeight: 600 }}>{label}</label>
        {hint && <span style={{ fontSize: 11, color: "var(--text3)" }}>{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function Slider({ value, onChange, min, max, step = 1 }) {
  return (
    <input
      type="range" min={min} max={max} step={step}
      value={value} onChange={(e) => onChange(Number(e.target.value))}
      style={{ width: "100%", accentColor: "var(--accent)" }}
    />
  );
}

function NumberInput({ value, onChange, min, max, step = 1, prefix, suffix }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      {prefix && <span style={{ fontSize: 12, color: "var(--text3)" }}>{prefix}</span>}
      <input
        type="number" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="input" style={{ width: "100%", padding: "6px 10px", fontSize: 13 }}
      />
      {suffix && <span style={{ fontSize: 12, color: "var(--text3)" }}>{suffix}</span>}
    </div>
  );
}

// ── Churn / LTV chart (SVG inline) ───────────────────────────────────────────
function ChurnLTVChart({ churnCurve, ltvCurve }) {
  const W = 480, H = 160, PX = 10, PY = 8, PB = 22;
  const pw = W - PX * 2;
  const ph = H - PY - PB;
  const months = churnCurve.length - 1;

  const maxLTV = Math.max(...ltvCurve.map((p) => p.ltv), 1);

  function x(m) { return PX + (m / months) * pw; }
  function yRet(pct) { return PY + ph - (pct / 100) * ph; }
  function yLTV(v) { return PY + ph - (v / maxLTV) * ph; }

  const retPath = churnCurve.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.month)},${yRet(p.retained)}`).join(" ");
  const ltvPath = ltvCurve.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.month)},${yLTV(p.ltv)}`).join(" ");

  return (
    <svg width={W} height={H} style={{ display: "block", width: "100%" }}>
      {/* grid */}
      {[0, 25, 50, 75, 100].map((pct) => (
        <line key={pct} x1={PX} y1={yRet(pct)} x2={W - PX} y2={yRet(pct)}
          stroke="rgba(255,255,255,0.05)" strokeWidth={1} />
      ))}
      {/* retention */}
      <path d={retPath} fill="none" stroke="#a78bfa" strokeWidth={2} />
      {/* LTV (right axis, scaled) */}
      <path d={ltvPath} fill="none" stroke="#34d399" strokeWidth={2} strokeDasharray="5,3" />
      {/* labels */}
      <text x={PX} y={H - 5} fontSize={8} fill="#a78bfa">Retenção (%)</text>
      <text x={W / 2} y={H - 5} fontSize={8} fill="#94a3b8" textAnchor="middle">Meses 0–{months}</text>
      <text x={W - PX} y={H - 5} fontSize={8} fill="#34d399" textAnchor="end">LTV acum. (---)</text>
    </svg>
  );
}

// ── Benchmark comparison table ────────────────────────────────────────────────
function BenchmarkRow({ label, userVal, benchAvg, benchTop, unit = "", higherIsBetter = true }) {
  const better = higherIsBetter ? userVal >= benchAvg : userVal <= benchAvg;
  const great  = higherIsBetter ? userVal >= benchTop : userVal <= benchTop;
  const color  = great ? "#34d399" : better ? "#f59e0b" : "#ef4444";

  return (
    <tr>
      <td style={{ padding: "7px 0", fontSize: 12, color: "var(--text2)" }}>{label}</td>
      <td style={{ padding: "7px 8px", fontSize: 12, fontWeight: 700, color }}>{userVal}{unit}</td>
      <td style={{ padding: "7px 8px", fontSize: 12, color: "var(--text3)" }}>{benchAvg}{unit}</td>
      <td style={{ padding: "7px 0", fontSize: 12, color: "#34d399" }}>{benchTop}{unit}</td>
    </tr>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function PredictiveAnalysis() {
  const toast = useToast();

  // ── Monte Carlo inputs ────────────────────────────────────────────────────
  const [mc, setMc] = useState({
    initialRevenue:   10000,
    revenueGrowthPct: 8,
    revenueSigmaPct:  25,
    fixedCosts:       6000,
    variableCostPct:  20,
    initialInvestment: 50000,
    months:           24,
  });

  const [mcResult, setMcResult]   = useState(null);
  const [mcPaths,  setMcPaths]    = useState([]);
  const [mcRunning, setMcRunning] = useState(false);

  function runSimulation() {
    setMcRunning(true);
    setTimeout(() => {
      const res   = runMonteCarlo({ ...mc, iterations: 10000 });
      const paths = simulateMonthlyPaths({ ...mc, paths: 30 });
      setMcResult(res);
      setMcPaths(paths);
      setMcRunning(false);
    }, 50); // defer to allow spinner render
  }

  // ── Churn / LTV inputs ────────────────────────────────────────────────────
  const [churn, setChurn] = useState({
    segment:         "Tecnologia / SaaS",
    monthlyChurnPct: 3,
    arpu:            250,
    cac:             400,
    initialCustomers: 1000,
    months:          24,
  });

  const benchmark = useMemo(() => getBenchmark(churn.segment), [churn.segment]);

  const churnCurve = useMemo(() =>
    buildChurnCurve({ initialCustomers: churn.initialCustomers, monthlyChurnPct: churn.monthlyChurnPct, months: churn.months }),
    [churn]
  );
  const ltvCurve = useMemo(() =>
    buildLTVCurve({ arpu: churn.arpu, monthlyChurnPct: churn.monthlyChurnPct, months: churn.months }),
    [churn]
  );

  const ltv    = ltvCurve[ltvCurve.length - 1]?.ltv ?? 0;
  const cacRat = churn.cac > 0 ? +(ltv / churn.cac).toFixed(2) : 0;
  const retAt12 = churnCurve[Math.min(12, churnCurve.length - 1)]?.retained ?? 0;

  // ── Success score inputs ──────────────────────────────────────────────────
  const [score, setScore] = useState({
    segment:          "Tecnologia / SaaS",
    marginPct:        40,
    paybackMonths:    14,
    churnRate:        3,
    cacRatio:         3.5,
    marketSizeBRL:    1e9,
    competitionLevel: 3,
    teamScore:        3,
    hasRevenue:       true,
    hasCustomers:     true,
    description:      "",
  });

  const growthTrend = useMemo(() => detectTrend(score.description), [score.description]);

  const successScore = useMemo(() => calcSuccessProbability({
    ...score,
    growthTrend,
  }), [score, growthTrend]);

  const breakdown = useMemo(() => {
    const bm = getBenchmark(score.segment);
    const marginRatio = score.marginPct / (bm.avgGrossMargem || 50);
    const financial = Math.min(30,
      Math.min(10, marginRatio * 10) +
      (isFinite(score.paybackMonths) ? Math.min(10, (bm.avgPaybackMonths / Math.max(score.paybackMonths, 1)) * 10) : 0) +
      Math.min(10, (score.cacRatio / bm.avgLTVCAC) * 10)
    );
    let market = 0;
    if (score.marketSizeBRL >= 1e9) market += 12;
    else if (score.marketSizeBRL >= 1e8) market += 8;
    else if (score.marketSizeBRL >= 1e7) market += 5;
    else if (score.marketSizeBRL > 0) market += 2;
    market += Math.min(13, Math.max(0, (growthTrend + 1) * 3.25) + Math.min(3, growthTrend + 1));
    market = Math.min(25, market);
    const competition = Math.min(20, Math.max(0, 20 - score.competitionLevel * 3.5));
    const team = Math.min(15, score.teamScore * 3);
    const traction = (score.hasRevenue ? 6 : 0) + (score.hasCustomers ? 4 : 0);
    return { financial, market, competition, team, traction };
  }, [score, growthTrend]);

  // ── AI Trend Forecasting ──────────────────────────────────────────────────
  const [trendInput, setTrendInput] = useState("");
  const [trendResult, setTrendResult] = useState("");
  const [trendLoading, setTrendLoading] = useState(false);

  const analyzeTrend = useCallback(async () => {
    if (!trendInput.trim()) return;
    setTrendLoading(true);
    setTrendResult("");
    try {
      const result = await complete({
        messages: [
          {
            role: "system",
            content: `Você é um analista de mercado especializado em tendências de negócios no Brasil.
Analise o setor/ideia informado e forneça:
1. **Tendência atual** (crescente, estável, declínio) com dados reais de 2023-2025
2. **Tamanho de mercado estimado (TAM)** em BRL
3. **Principais players** (3-5 concorrentes)
4. **Oportunidades emergentes** (2-3 itens)
5. **Riscos e ameaças** (2-3 itens)
6. **Validação da ideia** — pontuação de 1-10 e justificativa
Seja objetivo, use dados reais quando possível e formate com markdown.`,
          },
          { role: "user", content: `Analise o seguinte negócio/setor: "${trendInput}"` },
        ],
        temperature: 0.5,
        maxTokens: 1500,
      });
      setTrendResult(result);
    } catch (err) {
      toast.error("Erro ao analisar tendência: " + err.message);
    } finally {
      setTrendLoading(false);
    }
  }, [trendInput, toast]);

  // ── Tabs ──────────────────────────────────────────────────────────────────
  const [tab, setTab] = useState("montecarlo");

  const TABS = [
    { id: "montecarlo",  label: "🎲 Monte Carlo" },
    { id: "churn",       label: "📉 Churn & LTV" },
    { id: "score",       label: "🏆 Probabilidade" },
    { id: "trend",       label: "🔮 Tendências IA" },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Análise Preditiva</h1>
          <p className="page-subtitle">Simulações estatísticas, benchmarks e IA para prever o futuro do seu negócio</p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 24, flexWrap: "wrap" }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`btn ${tab === t.id ? "btn-primary" : "btn-ghost"}`}
            style={{ fontSize: 13 }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Monte Carlo ──────────────────────────────────────────────────────── */}
      {tab === "montecarlo" && (
        <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 20, alignItems: "start" }}>
          {/* Controls */}
          <div className="card">
            <h2 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>⚙️ Parâmetros da Simulação</h2>

            <Field label="Receita inicial mensal" hint={formatCurrency(mc.initialRevenue)}>
              <Slider value={mc.initialRevenue} onChange={(v) => setMc((p) => ({ ...p, initialRevenue: v }))} min={1000} max={500000} step={1000} />
            </Field>

            <Field label="Crescimento mensal esperado" hint={`${mc.revenueGrowthPct}%`}>
              <Slider value={mc.revenueGrowthPct} onChange={(v) => setMc((p) => ({ ...p, revenueGrowthPct: v }))} min={-10} max={50} step={0.5} />
            </Field>

            <Field label="Incerteza da receita (±σ)" hint={`±${mc.revenueSigmaPct}%`}>
              <Slider value={mc.revenueSigmaPct} onChange={(v) => setMc((p) => ({ ...p, revenueSigmaPct: v }))} min={5} max={60} step={1} />
            </Field>

            <Field label="Custos fixos mensais" hint={formatCurrency(mc.fixedCosts)}>
              <Slider value={mc.fixedCosts} onChange={(v) => setMc((p) => ({ ...p, fixedCosts: v }))} min={500} max={200000} step={500} />
            </Field>

            <Field label="Custos variáveis" hint={`${mc.variableCostPct}% da receita`}>
              <Slider value={mc.variableCostPct} onChange={(v) => setMc((p) => ({ ...p, variableCostPct: v }))} min={0} max={80} step={1} />
            </Field>

            <Field label="Investimento inicial" hint={formatCurrency(mc.initialInvestment)}>
              <Slider value={mc.initialInvestment} onChange={(v) => setMc((p) => ({ ...p, initialInvestment: v }))} min={5000} max={2000000} step={5000} />
            </Field>

            <Field label="Horizonte de simulação" hint={`${mc.months} meses`}>
              <Slider value={mc.months} onChange={(v) => setMc((p) => ({ ...p, months: v }))} min={6} max={60} step={6} />
            </Field>

            <button className="btn btn-primary" style={{ width: "100%", marginTop: 8 }} onClick={runSimulation} disabled={mcRunning}>
              {mcRunning ? "Simulando 10.000 cenários..." : "▶ Executar Simulação"}
            </button>
          </div>

          {/* Results */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {!mcResult ? (
              <div className="card" style={{ textAlign: "center", padding: 40, color: "var(--text3)" }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>🎲</div>
                <div style={{ fontSize: 14 }}>Configure os parâmetros e clique em <strong>Executar Simulação</strong></div>
                <div style={{ fontSize: 12, marginTop: 8 }}>10.000 iterações com distribuição gaussiana (Box-Muller)</div>
              </div>
            ) : (
              <>
                {/* KPIs */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
                  {[
                    { label: "Resultado P50 (mediano)", value: formatCurrency(mcResult.p50), color: "#a78bfa" },
                    { label: "Melhor cenário (P90)", value: formatCurrency(mcResult.p90), color: "#34d399" },
                    { label: "Pior cenário (P10)", value: formatCurrency(mcResult.p10), color: "#f87171" },
                    { label: "Risco de falência", value: `${mcResult.bankruptcyProbability}%`, color: mcResult.bankruptcyProbability > 20 ? "#ef4444" : "#f59e0b" },
                  ].map((kpi) => (
                    <div key={kpi.label} className="card" style={{ padding: "14px 16px", background: "rgba(255,255,255,0.03)" }}>
                      <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".06em" }}>{kpi.label}</div>
                      <div style={{ fontSize: "1.15rem", fontWeight: 800, color: kpi.color }}>{kpi.value}</div>
                    </div>
                  ))}
                </div>

                {/* Histogram */}
                <div className="card">
                  <h3 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>Distribuição de Resultados — {(mcResult.iterations / 1000).toFixed(0)}k simulações</h3>
                  <MonteCarloChart results={mcResult.results} p10={mcResult.p10} p50={mcResult.p50} p90={mcResult.p90} />
                  <div style={{ display: "flex", gap: 16, marginTop: 10, fontSize: 11, color: "var(--text3)" }}>
                    <span style={{ color: "#f87171" }}>█ P10 — pessimista</span>
                    <span style={{ color: "#a78bfa" }}>█ P50 — mediano</span>
                    <span style={{ color: "#34d399" }}>█ P90 — otimista</span>
                    <span style={{ color: "#ef4444" }}>█ resultado negativo</span>
                  </div>
                </div>

                {/* Paths chart */}
                {mcPaths.length > 0 && (
                  <div className="card">
                    <h3 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>Trajetórias de Caixa Simuladas (30 amostras)</h3>
                    <MonteCarloPathsChart paths={mcPaths} months={mc.months} />
                  </div>
                )}

                {/* Stats */}
                <div className="card" style={{ background: "rgba(139,92,246,0.06)" }}>
                  <h3 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>📊 Estatísticas Completas</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, fontSize: 12 }}>
                    {[
                      ["Mínimo (pior caso)", formatCurrency(mcResult.min)],
                      ["Percentil 10 (P10)", formatCurrency(mcResult.p10)],
                      ["Percentil 25 (P25)", formatCurrency(mcResult.p25)],
                      ["Mediana (P50)", formatCurrency(mcResult.p50)],
                      ["Percentil 75 (P75)", formatCurrency(mcResult.p75)],
                      ["Percentil 90 (P90)", formatCurrency(mcResult.p90)],
                      ["Máximo (melhor caso)", formatCurrency(mcResult.max)],
                      ["Média aritmética", formatCurrency(mcResult.mean)],
                      ["Risco de falência", `${mcResult.bankruptcyProbability}%`],
                    ].map(([lbl, val]) => (
                      <div key={lbl} style={{ padding: "8px 10px", background: "rgba(255,255,255,0.03)", borderRadius: 6 }}>
                        <div style={{ color: "var(--text3)", marginBottom: 3 }}>{lbl}</div>
                        <div style={{ fontWeight: 700, color: "var(--text1)" }}>{val}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Churn & LTV ──────────────────────────────────────────────────────── */}
      {tab === "churn" && (
        <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 20, alignItems: "start" }}>
          {/* Controls */}
          <div className="card">
            <h2 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>⚙️ Parâmetros Churn & LTV</h2>

            <Field label="Segmento de mercado">
              <select className="input" style={{ width: "100%", padding: "6px 10px", fontSize: 13 }}
                value={churn.segment} onChange={(e) => setChurn((p) => ({ ...p, segment: e.target.value }))}>
                {SEGMENTS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>

            <Field label="Churn mensal" hint={`${churn.monthlyChurnPct}%`}>
              <Slider value={churn.monthlyChurnPct} onChange={(v) => setChurn((p) => ({ ...p, monthlyChurnPct: v }))} min={0.1} max={30} step={0.1} />
            </Field>

            <Field label="ARPU (receita por usuário/mês)" hint={formatCurrency(churn.arpu)}>
              <Slider value={churn.arpu} onChange={(v) => setChurn((p) => ({ ...p, arpu: v }))} min={10} max={5000} step={10} />
            </Field>

            <Field label="CAC (custo de aquisição)" hint={formatCurrency(churn.cac)}>
              <Slider value={churn.cac} onChange={(v) => setChurn((p) => ({ ...p, cac: v }))} min={10} max={10000} step={10} />
            </Field>

            <Field label="Base inicial de clientes" hint={churn.initialCustomers.toLocaleString("pt-BR")}>
              <Slider value={churn.initialCustomers} onChange={(v) => setChurn((p) => ({ ...p, initialCustomers: v }))} min={10} max={50000} step={10} />
            </Field>

            <Field label="Horizonte de análise" hint={`${churn.months} meses`}>
              <Slider value={churn.months} onChange={(v) => setChurn((p) => ({ ...p, months: v }))} min={6} max={60} step={6} />
            </Field>
          </div>

          {/* Results */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* KPIs */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
              {[
                { label: "LTV acumulado", value: formatCurrency(ltv), color: "#34d399" },
                { label: "LTV/CAC", value: `${cacRat}x`, color: cacRat >= 3 ? "#34d399" : cacRat >= 1.5 ? "#f59e0b" : "#ef4444" },
                { label: "Retenção em 12m", value: `${retAt12}%`, color: retAt12 >= 70 ? "#34d399" : retAt12 >= 40 ? "#f59e0b" : "#ef4444" },
                { label: "Clientes em 24m", value: (churnCurve[Math.min(24, churnCurve.length - 1)]?.customers ?? 0).toLocaleString("pt-BR"), color: "#a78bfa" },
              ].map((kpi) => (
                <div key={kpi.label} className="card" style={{ padding: "14px 16px", background: "rgba(255,255,255,0.03)" }}>
                  <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".06em" }}>{kpi.label}</div>
                  <div style={{ fontSize: "1.15rem", fontWeight: 800, color: kpi.color }}>{kpi.value}</div>
                </div>
              ))}
            </div>

            {/* Chart */}
            <div className="card">
              <h3 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>Curva de Retenção & LTV Acumulado</h3>
              <ChurnLTVChart churnCurve={churnCurve} ltvCurve={ltvCurve} />
            </div>

            {/* Benchmark comparison */}
            <div className="card">
              <h3 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>
                📊 Benchmark — {churn.segment}
              </h3>
              <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 12, fontStyle: "italic" }}>{benchmark.notes}</div>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ fontSize: 10, color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".06em" }}>
                    <th style={{ textAlign: "left", paddingBottom: 8 }}>Métrica</th>
                    <th style={{ textAlign: "left", paddingBottom: 8, paddingLeft: 8 }}>Seu valor</th>
                    <th style={{ textAlign: "left", paddingBottom: 8, paddingLeft: 8 }}>Média do setor</th>
                    <th style={{ textAlign: "left", paddingBottom: 8 }}>Top quartil</th>
                  </tr>
                </thead>
                <tbody>
                  <BenchmarkRow label="Churn mensal" userVal={churn.monthlyChurnPct} benchAvg={benchmark.avgChurnMonthly} benchTop={benchmark.topChurnMonthly} unit="%" higherIsBetter={false} />
                  <BenchmarkRow label="LTV/CAC" userVal={cacRat} benchAvg={benchmark.avgLTVCAC} benchTop={benchmark.topLTVCAC} />
                  <BenchmarkRow label="ARPU" userVal={churn.arpu} benchAvg={benchmark.avgARPU} benchTop={benchmark.avgARPU * 1.5} unit=" R$" />
                  <BenchmarkRow label="Retenção 12m" userVal={retAt12} benchAvg={Math.round((1 - benchmark.avgChurnMonthly / 100) ** 12 * 100)} benchTop={Math.round((1 - benchmark.topChurnMonthly / 100) ** 12 * 100)} unit="%" />
                </tbody>
              </table>
            </div>

            {/* Monthly breakdown */}
            <div className="card">
              <h3 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>Curva de Retenção Mensal</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {[0, 3, 6, 9, 12, 18, 24].filter((m) => m <= churn.months).map((m) => {
                  const pt = churnCurve[m];
                  if (!pt) return null;
                  return (
                    <div key={m} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12 }}>
                      <span style={{ width: 50, color: "var(--text3)" }}>Mês {m}</span>
                      <div style={{ flex: 1, background: "rgba(255,255,255,0.05)", borderRadius: 999, height: 6, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${pt.retained}%`, background: pt.retained >= 70 ? "#34d399" : pt.retained >= 40 ? "#f59e0b" : "#ef4444", borderRadius: 999, transition: "width .5s" }} />
                      </div>
                      <span style={{ width: 80, textAlign: "right", color: "var(--text1)", fontWeight: 600 }}>
                        {pt.retained}% ({pt.customers.toLocaleString("pt-BR")})
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Success Score ─────────────────────────────────────────────────────── */}
      {tab === "score" && (
        <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", gap: 20, alignItems: "start" }}>
          {/* Controls */}
          <div className="card">
            <h2 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>⚙️ Fatores do Negócio</h2>

            <Field label="Segmento de mercado">
              <select className="input" style={{ width: "100%", padding: "6px 10px", fontSize: 13 }}
                value={score.segment} onChange={(e) => setScore((p) => ({ ...p, segment: e.target.value }))}>
                {SEGMENTS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>

            <Field label="Margem bruta" hint={`${score.marginPct}%`}>
              <Slider value={score.marginPct} onChange={(v) => setScore((p) => ({ ...p, marginPct: v }))} min={0} max={100} />
            </Field>

            <Field label="Payback do investimento" hint={`${score.paybackMonths} meses`}>
              <Slider value={score.paybackMonths} onChange={(v) => setScore((p) => ({ ...p, paybackMonths: v }))} min={1} max={60} />
            </Field>

            <Field label="LTV/CAC ratio" hint={`${score.cacRatio}x`}>
              <Slider value={score.cacRatio} onChange={(v) => setScore((p) => ({ ...p, cacRatio: v }))} min={0} max={15} step={0.1} />
            </Field>

            <Field label="Churn mensal" hint={`${score.churnRate}%`}>
              <Slider value={score.churnRate} onChange={(v) => setScore((p) => ({ ...p, churnRate: v }))} min={0} max={30} step={0.5} />
            </Field>

            <Field label="Tamanho do mercado (TAM)">
              <select className="input" style={{ width: "100%", padding: "6px 10px", fontSize: 13 }}
                value={score.marketSizeBRL} onChange={(e) => setScore((p) => ({ ...p, marketSizeBRL: Number(e.target.value) }))}>
                <option value={1e6}>{"< R$ 10 milhões"}</option>
                <option value={1e7}>R$ 10–100 milhões</option>
                <option value={1e8}>R$ 100M – 1 bilhão</option>
                <option value={1e9}>Acima de R$ 1 bilhão</option>
              </select>
            </Field>

            <Field label="Nível de competição" hint={`${score.competitionLevel}/5`}>
              <Slider value={score.competitionLevel} onChange={(v) => setScore((p) => ({ ...p, competitionLevel: v }))} min={1} max={5} />
            </Field>

            <Field label="Qualidade do time" hint={`${score.teamScore}/5`}>
              <Slider value={score.teamScore} onChange={(v) => setScore((p) => ({ ...p, teamScore: v }))} min={1} max={5} />
            </Field>

            <div style={{ display: "flex", gap: 16, marginBottom: 14 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
                <input type="checkbox" checked={score.hasRevenue} onChange={(e) => setScore((p) => ({ ...p, hasRevenue: e.target.checked }))} />
                Tem receita
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
                <input type="checkbox" checked={score.hasCustomers} onChange={(e) => setScore((p) => ({ ...p, hasCustomers: e.target.checked }))} />
                Tem clientes
              </label>
            </div>

            <Field label="Descrição do negócio (detecta tendência)" hint={growthTrend === 2 ? "🔥 Hot" : growthTrend === 1 ? "📈 Crescendo" : growthTrend === 0 ? "📊 Estável" : "📉 Declinando"}>
              <textarea
                className="input" rows={3}
                style={{ width: "100%", padding: "8px 10px", fontSize: 12, resize: "vertical" }}
                placeholder="Ex: plataforma SaaS de IA para automação..."
                value={score.description}
                onChange={(e) => setScore((p) => ({ ...p, description: e.target.value }))}
              />
            </Field>
          </div>

          {/* Score card + benchmark */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <SuccessScoreCard score={successScore} breakdown={breakdown} />

            {/* Sector benchmarks */}
            <div className="card">
              <h3 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>📊 Benchmarks do Setor — {score.segment}</h3>
              {(() => {
                const bm = getBenchmark(score.segment);
                return (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    {[
                      ["Taxa de sucesso em 5 anos", `${bm.successRate5y}%`],
                      ["Churn mensal médio", `${bm.avgChurnMonthly}%`],
                      ["LTV/CAC médio", `${bm.avgLTVCAC}x`],
                      ["Payback médio", `${bm.avgPaybackMonths} meses`],
                      ["Crescimento médio/mês", `${bm.avgGrowthMonthly}%`],
                      ["Margem bruta média", `${bm.avgGrossMargem}%`],
                      ["CAC médio do setor", formatCurrency(bm.avgCAC)],
                      ["ARPU médio", formatCurrency(bm.avgARPU)],
                    ].map(([lbl, val]) => (
                      <div key={lbl} style={{ padding: "8px 12px", background: "rgba(255,255,255,0.03)", borderRadius: 6 }}>
                        <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 3 }}>{lbl}</div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text1)" }}>{val}</div>
                      </div>
                    ))}
                  </div>
                );
              })()}
              <div style={{ marginTop: 12, fontSize: 11, color: "var(--text3)", fontStyle: "italic" }}>
                {getBenchmark(score.segment).notes}
              </div>
            </div>

            {/* All sectors comparison */}
            <div className="card">
              <h3 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>🌐 Comparação entre Setores</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {Object.entries(INDUSTRY_BENCHMARKS).map(([seg, bm]) => (
                  <div key={seg} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 11 }}>
                    <span style={{ width: 160, color: seg === score.segment ? "var(--accent)" : "var(--text3)", fontWeight: seg === score.segment ? 700 : 400 }}>
                      {seg === score.segment ? "▶ " : ""}{seg}
                    </span>
                    <div style={{ flex: 1, background: "rgba(255,255,255,0.05)", borderRadius: 999, height: 5, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${bm.successRate5y}%`, background: seg === score.segment ? "#8b5cf6" : "rgba(139,92,246,0.4)", borderRadius: 999 }} />
                    </div>
                    <span style={{ width: 60, textAlign: "right", color: "var(--text2)", fontWeight: 600 }}>
                      {bm.successRate5y}% (5a)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── AI Trend Forecasting ──────────────────────────────────────────────── */}
      {tab === "trend" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 900 }}>
          <div className="card">
            <h2 style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>🔮 Trend Forecasting — IA</h2>
            <p style={{ fontSize: 12, color: "var(--text2)", marginBottom: 16 }}>
              Descreva seu negócio ou setor. A IA analisa tendências atuais, tamanho de mercado, competidores e valida se a ideia faz sentido hoje.
            </p>

            <div style={{ display: "flex", gap: 10 }}>
              <textarea
                className="input" rows={3}
                style={{ flex: 1, padding: "10px 14px", fontSize: 13, resize: "vertical" }}
                placeholder="Ex: plataforma de delivery de alimentos saudáveis para academias em São Paulo, modelo de assinatura mensal..."
                value={trendInput}
                onChange={(e) => setTrendInput(e.target.value)}
              />
              <button
                className="btn btn-primary" style={{ alignSelf: "flex-end", whiteSpace: "nowrap" }}
                onClick={analyzeTrend}
                disabled={trendLoading || !trendInput.trim()}
              >
                {trendLoading ? "Analisando..." : "🔮 Analisar"}
              </button>
            </div>

            {/* Quick examples */}
            <div style={{ marginTop: 10, display: "flex", gap: 6, flexWrap: "wrap" }}>
              <span style={{ fontSize: 11, color: "var(--text3)" }}>Exemplos rápidos:</span>
              {[
                "SaaS B2B de gestão de estoques",
                "Marketplace de serviços domésticos",
                "EdTech com IA para pré-vestibular",
                "Fintech de crédito para MEI",
              ].map((ex) => (
                <button key={ex} className="btn btn-ghost" style={{ fontSize: 11, padding: "3px 8px" }}
                  onClick={() => setTrendInput(ex)}>
                  {ex}
                </button>
              ))}
            </div>
          </div>

          {trendLoading && (
            <div className="card" style={{ textAlign: "center", padding: 32, color: "var(--text3)" }}>
              <div style={{ fontSize: 28, marginBottom: 8 }}>🤖</div>
              <div>Analisando tendências de mercado com IA...</div>
              <div style={{ fontSize: 11, marginTop: 6 }}>Consultando dados de 2023–2025</div>
            </div>
          )}

          {trendResult && !trendLoading && (
            <div className="card" style={{ background: "rgba(139,92,246,0.06)", borderColor: "rgba(139,92,246,0.2)" }}>
              <h3 style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>📋 Análise de Mercado — IA</h3>
              <div
                style={{ fontSize: 13, lineHeight: 1.75, color: "var(--text2)", whiteSpace: "pre-wrap" }}
                dangerouslySetInnerHTML={{ __html: trendResult
                  .replace(/\*\*(.*?)\*\*/g, "<strong style='color:var(--text1)'>$1</strong>")
                  .replace(/^#{1,3} (.+)$/gm, "<div style='font-size:14px;font-weight:700;color:var(--text1);margin:14px 0 6px'>$1</div>")
                  .replace(/^- (.+)$/gm, "<div style='padding-left:14px;margin:3px 0'>• $1</div>")
                }}
              />
            </div>
          )}

          {/* Keyword detector */}
          <div className="card">
            <h3 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>🔍 Detector de Tendências por Palavras-Chave</h3>
            <p style={{ fontSize: 12, color: "var(--text3)", marginBottom: 14 }}>
              Sistema local — detecta tendência com base em palavras-chave. Complementa a análise da IA.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {[
                { label: "🔥 Setores HOT (crescimento acelerado)", keys: ["IA", "SaaS", "Fintech", "HealthTech", "EdTech", "Sustentabilidade", "ESG", "Marketplace", "Automação", "Machine Learning", "Cleantech", "Agritech"] },
                { label: "📈 Setores em crescimento", keys: ["Tecnologia", "Digital", "Software", "Aplicativo", "Online", "Delivery", "Saúde", "Educação", "E-commerce", "Assinatura"] },
                { label: "📊 Setores estáveis", keys: ["Varejo", "Alimentação", "Produto", "Loja", "Indústria", "Logística", "Transporte", "Serviços"] },
                { label: "📉 Setores em declínio", keys: ["Impresso", "Físico apenas", "Papel", "Fax", "CD", "DVD"] },
              ].map(({ label, keys }) => (
                <div key={label} style={{ padding: "12px 14px", background: "rgba(255,255,255,0.03)", borderRadius: 8 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text1)", marginBottom: 8 }}>{label}</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {keys.map((k) => (
                      <span key={k} style={{ fontSize: 10, padding: "2px 6px", borderRadius: 4, background: "rgba(139,92,246,0.15)", color: "#a78bfa" }}>{k}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
