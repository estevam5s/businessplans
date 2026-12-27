import { ScoreRing } from "./ScoreRing";

const FACTORS = [
  { key: "financial",   label: "Saúde Financeira",    icon: "💰", weight: 30 },
  { key: "market",      label: "Oportunidade de Mercado", icon: "🌍", weight: 25 },
  { key: "competition", label: "Vantagem Competitiva", icon: "⚔️", weight: 20 },
  { key: "team",        label: "Time & Capacidade",    icon: "👥", weight: 15 },
  { key: "traction",    label: "Tração & Validação",   icon: "🚀", weight: 10 },
];

function FactorBar({ value, max, color }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div className="progress-bar" style={{ height: 6 }}>
      <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 999, transition: "width .5s ease" }} />
    </div>
  );
}

export function SuccessScoreCard({ score, breakdown = {} }) {
  const color = score >= 65 ? "#34d399" : score >= 40 ? "#f59e0b" : "#ef4444";
  const label = score >= 65 ? "Alto Potencial" : score >= 40 ? "Moderado" : "Alto Risco";
  const emoji = score >= 65 ? "🚀" : score >= 40 ? "⚠️" : "🔴";

  return (
    <div className="card" style={{ background: "rgba(109,40,217,0.06)", borderColor: "rgba(139,92,246,0.2)" }}>
      <div style={{ display: "flex", gap: 20, alignItems: "center", marginBottom: 20 }}>
        <ScoreRing score={score} size={90} />
        <div>
          <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 4, textTransform: "uppercase", letterSpacing: ".08em" }}>
            Probabilidade de Sucesso
          </div>
          <div style={{ fontSize: "1.6rem", fontWeight: 900, color }}>
            {emoji} {label}
          </div>
          <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4 }}>
            Baseado em {score >= 65 ? "dados favoráveis" : score >= 40 ? "dados mistos" : "fatores de risco"} do seu modelo de negócio
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {FACTORS.map(({ key, label, icon, weight }) => {
          const val = breakdown[key] ?? 0;
          const max = weight;
          return (
            <div key={key}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5, fontSize: 12 }}>
                <span style={{ color: "var(--text2)" }}>{icon} {label}</span>
                <span style={{ color: val / max >= 0.6 ? "#34d399" : val / max >= 0.35 ? "#f59e0b" : "#f87171", fontWeight: 600 }}>
                  {val.toFixed(1)} / {max}
                </span>
              </div>
              <FactorBar value={val} max={max} color={val / max >= 0.6 ? "#34d399" : val / max >= 0.35 ? "#f59e0b" : "#ef4444"} />
            </div>
          );
        })}
      </div>

      {/* Interpretation */}
      <div style={{ marginTop: 16, padding: "10px 14px", borderRadius: 8, background: `rgba(${score >= 65 ? "16,185,129" : score >= 40 ? "245,158,11" : "239,68,68"},0.08)`, border: `1px solid rgba(${score >= 65 ? "16,185,129" : score >= 40 ? "245,158,11" : "239,68,68"},0.2)` }}>
        <p style={{ fontSize: 12, lineHeight: 1.65, color: "var(--text2)" }}>
          {score >= 65
            ? "Seu negócio tem fundamentos sólidos. Os indicadores sugerem viabilidade acima da média do setor. Foque em executar com consistência e monitorar o churn mensalmente."
            : score >= 40
            ? "Há potencial, mas existem áreas que merecem atenção. Revise a margem de contribuição, avalie se o CAC está abaixo do LTV e valide a proposta de valor com clientes reais."
            : "Os indicadores apontam risco significativo. Antes de investir, revise o modelo de precificação, reduza os custos fixos e valide a demanda com um MVP de baixo custo."}
        </p>
      </div>
    </div>
  );
}
