import { useState, useMemo } from "react";
import { calcBreakEven, calcROI, calcPayback, calcLTV, calcCACRatio, calcViabilityScore, formatCurrency, formatPct } from "@/lib/calculations";
import { BreakEvenChart } from "@/components/features/BreakEvenChart";
import { ScoreRing } from "@/components/features/ScoreRing";

function NumInput({ label, value, onChange, prefix = "R$", hint }) {
  return (
    <div className="input-wrap">
      <label className="input-label">{label}</label>
      <div style={{ position: "relative" }}>
        {prefix && <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text3)", fontSize: 13 }}>{prefix}</span>}
        <input
          className="input"
          type="number" min="0" step="0.01"
          style={{ paddingLeft: prefix ? 32 : 12 }}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>
      {hint && <span className="input-hint">{hint}</span>}
    </div>
  );
}

export default function Viability() {
  const [tab, setTab] = useState(0);

  // Break-even inputs
  const [fixedCosts, setFixedCosts] = useState(5000);
  const [unitPrice,  setUnitPrice]  = useState(100);
  const [unitCost,   setUnitCost]   = useState(40);

  // ROI / Payback inputs
  const [investment,    setInvestment]    = useState(20000);
  const [monthlyProfit, setMonthlyProfit] = useState(3000);

  // LTV / Churn inputs
  const [arpu,  setArpu]  = useState(150);
  const [churn, setChurn] = useState(5);
  const [cac,   setCac]   = useState(300);

  const be      = useMemo(() => calcBreakEven({ fixedCosts, unitPrice, unitCost }), [fixedCosts, unitPrice, unitCost]);
  const roi     = useMemo(() => calcROI({ initialInvestment: investment, netProfit: monthlyProfit * 12 }), [investment, monthlyProfit]);
  const payback = useMemo(() => calcPayback({ initialInvestment: investment, monthlyProfit }), [investment, monthlyProfit]);
  const ltv     = useMemo(() => calcLTV({ avgRevenuePerUser: arpu, churnRateMonthly: churn }), [arpu, churn]);
  const cacRatio = useMemo(() => calcCACRatio({ ltv, cac }), [ltv, cac]);
  const score   = useMemo(() => calcViabilityScore({ marginPct: be.marginPct, paybackMonths: payback, cacRatio, churnRate: churn }), [be, payback, cacRatio, churn]);

  const TABS = ["Break-even", "ROI & Payback", "LTV & Churn", "Score Geral"];

  return (
    <>
      <div className="page-header">
        <h2>📊 Análise de Viabilidade</h2>
        <p style={{ fontSize: 13, marginBottom: 16 }}>Calcule automaticamente os principais indicadores financeiros do seu negócio.</p>
        <div style={{ display: "flex", gap: 6 }}>
          {TABS.map((t, i) => (
            <button key={t} className={`btn btn-sm ${tab === i ? "btn-primary" : "btn-ghost"}`} onClick={() => setTab(i)}>{t}</button>
          ))}
        </div>
      </div>

      <div className="page-content fade-in">
        {/* Break-even */}
        {tab === 0 && (
          <div className="grid-2">
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="card">
                <h3 style={{ marginBottom: 16, fontSize: ".9rem" }}>Parâmetros</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <NumInput label="Custos fixos mensais" value={fixedCosts} onChange={setFixedCosts} hint="Aluguel, salários, internet..." />
                  <NumInput label="Preço de venda unitário" value={unitPrice}  onChange={setUnitPrice} />
                  <NumInput label="Custo variável unitário" value={unitCost}   onChange={setUnitCost} hint="Custo de produção por unidade" />
                </div>
              </div>

              <div className="card" style={{ background: "rgba(139,92,246,0.05)" }}>
                <h3 style={{ marginBottom: 12, fontSize: ".9rem" }}>Resultados</h3>
                {[
                  ["Ponto de equilíbrio",       isFinite(be.units)    ? `${be.units} unidades` : "Inviável"],
                  ["Receita no break-even",      isFinite(be.revenue)  ? formatCurrency(be.revenue) : "—"],
                  ["Margem de contribuição",     `${be.marginPct}%`],
                  ["Contribuição por unidade",   formatCurrency(be.contribution || 0)],
                ].map(([label, value]) => (
                  <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--border)", fontSize: 13 }}>
                    <span style={{ color: "var(--text3)" }}>{label}</span>
                    <strong style={{ color: "#fff" }}>{value}</strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="chart-wrap">
              <h4 style={{ marginBottom: 16 }}>Gráfico de Break-even</h4>
              <BreakEvenChart fixedCosts={fixedCosts} unitPrice={unitPrice} unitCost={unitCost} breakEvenUnits={be.units} />
              <p style={{ fontSize: 11, color: "var(--text3)", marginTop: 10 }}>
                Linha verde = receita · Linha vermelha tracejada = custo total · Ponto roxo = break-even
              </p>
            </div>
          </div>
        )}

        {/* ROI & Payback */}
        {tab === 1 && (
          <div className="grid-2">
            <div className="card">
              <h3 style={{ marginBottom: 16, fontSize: ".9rem" }}>Parâmetros</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <NumInput label="Investimento inicial" value={investment} onChange={setInvestment} />
                <NumInput label="Lucro mensal esperado" value={monthlyProfit} onChange={setMonthlyProfit} />
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {[
                ["💹 ROI anual",   `${roi}%`,  roi >= 20 ? "#34d399" : roi >= 0 ? "#fbbf24" : "#f87171"],
                ["📅 Payback",     isFinite(payback) ? `${payback} meses` : "Nunca", payback <= 12 ? "#34d399" : payback <= 24 ? "#fbbf24" : "#f87171"],
                ["💰 Lucro anual", formatCurrency(monthlyProfit * 12), "#a78bfa"],
              ].map(([label, value, color]) => (
                <div key={label} className="card" style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 6 }}>{label}</div>
                  <div style={{ fontSize: "2rem", fontWeight: 900, color }}>{value}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* LTV & Churn */}
        {tab === 2 && (
          <div className="grid-2">
            <div className="card">
              <h3 style={{ marginBottom: 16, fontSize: ".9rem" }}>Parâmetros</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <NumInput label="Receita média por usuário (ARPU/mês)" value={arpu} onChange={setArpu} />
                <NumInput label="Taxa de churn mensal (%)" value={churn} onChange={setChurn} prefix="%" />
                <NumInput label="Custo de aquisição (CAC)" value={cac} onChange={setCac} />
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {[
                ["🎯 LTV", formatCurrency(ltv), ltv >= 1000 ? "#34d399" : "#fbbf24"],
                ["⚖️ LTV/CAC ratio", cacRatio.toFixed(2), cacRatio >= 3 ? "#34d399" : cacRatio >= 1 ? "#fbbf24" : "#f87171"],
                ["📉 Churn mensal", formatPct(churn), churn < 3 ? "#34d399" : churn < 7 ? "#fbbf24" : "#f87171"],
              ].map(([label, value, color]) => (
                <div key={label} className="card" style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 6 }}>{label}</div>
                  <div style={{ fontSize: "2rem", fontWeight: 900, color }}>{value}</div>
                  {label === "⚖️ LTV/CAC ratio" && (
                    <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 4 }}>
                      {cacRatio >= 3 ? "✅ Excelente (≥3)" : cacRatio >= 1 ? "⚠️ Aceitável (1–3)" : "❌ Inviável (<1)"}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Score Geral */}
        {tab === 3 && (
          <div style={{ display: "flex", gap: 20, alignItems: "flex-start", flexWrap: "wrap" }}>
            <div className="card" style={{ textAlign: "center", minWidth: 200 }}>
              <h3 style={{ marginBottom: 16, fontSize: ".9rem" }}>Score de Viabilidade</h3>
              <ScoreRing score={score} size={130} />
              <div style={{ marginTop: 12, fontSize: 13, color: score >= 70 ? "#34d399" : score >= 45 ? "#fbbf24" : "#f87171", fontWeight: 700 }}>
                {score >= 70 ? "🟢 Negócio Viável" : score >= 45 ? "🟡 Moderado" : "🔴 Alto Risco"}
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div className="card" style={{ marginBottom: 14 }}>
                <h4 style={{ marginBottom: 12 }}>Componentes do Score</h4>
                {[
                  ["Margem de Contribuição", be.marginPct + "%", Math.min(35, (be.marginPct / 80) * 35)],
                  ["Payback", isFinite(payback) ? payback + " meses" : "N/D", payback < 6 ? 30 : payback < 12 ? 22 : payback < 24 ? 14 : 6],
                  ["LTV/CAC Ratio", cacRatio.toFixed(2), cacRatio >= 3 ? 20 : cacRatio >= 2 ? 14 : cacRatio >= 1 ? 7 : 0],
                  ["Taxa de Churn", formatPct(churn), churn < 2 ? 15 : churn < 5 ? 10 : churn < 10 ? 5 : 0],
                ].map(([label, value, pts]) => (
                  <div key={label} style={{ marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                      <span style={{ color: "var(--text2)" }}>{label}: <strong style={{ color: "#fff" }}>{value}</strong></span>
                      <span style={{ color: "var(--primary)" }}>{Math.round(pts)} pts</span>
                    </div>
                    <div className="progress-bar" style={{ height: 5 }}>
                      <div className="progress-fill" style={{ width: `${(pts / 35) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="card" style={{ background: "rgba(109,40,217,0.06)" }}>
                <h4 style={{ marginBottom: 8, color: "#a78bfa" }}>💡 Recomendação</h4>
                <p style={{ fontSize: 13, lineHeight: 1.65 }}>
                  {score >= 70
                    ? "Seu negócio apresenta indicadores sólidos. Foque em escalar com eficiência e manter o churn baixo."
                    : score >= 45
                    ? "Há potencial, mas ajustes são necessários. Avalie aumentar a margem de contribuição ou reduzir o CAC."
                    : "Alto risco financeiro. Revisite o modelo de precificação e estrutura de custos antes de investir."}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
