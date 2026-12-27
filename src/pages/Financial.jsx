import { useState, useMemo } from "react";
import { projectRevenue, calcCashFlow, formatCurrency } from "@/lib/calculations";

function Bar({ value, max, color }) {
  const pct = max === 0 ? 0 : Math.max(0, (value / max) * 100);
  return (
    <div style={{ display: "flex", flex: 1, alignItems: "flex-end", height: 120, padding: "0 2px" }}>
      <div style={{ width: "100%", background: color, borderRadius: "4px 4px 0 0", height: `${pct}%`, minHeight: 2, transition: "height .4s" }} />
    </div>
  );
}

export default function Financial() {
  const [tab, setTab] = useState(0);
  const [initialRevenue, setInitialRevenue] = useState(5000);
  const [growth, setGrowth] = useState(10);
  const [months, setMonths] = useState(12);
  const [expensePct, setExpensePct] = useState(60);

  const projections = useMemo(() => projectRevenue({ initialRevenue, growthRateMonthly: growth, months }), [initialRevenue, growth, months]);
  const expenses     = useMemo(() => projections.map((p) => +(p.revenue * (expensePct / 100)).toFixed(2)), [projections, expensePct]);
  const cashFlow     = useMemo(() => calcCashFlow({ revenues: projections.map((p) => p.revenue), expenses }), [projections, expenses]);

  const maxRevenue = Math.max(...projections.map((p) => p.revenue));
  const totalRev   = projections.reduce((a, p) => a + p.revenue, 0);
  const totalExp   = expenses.reduce((a, e) => a + e, 0);
  const totalNet   = totalRev - totalExp;

  return (
    <>
      <div className="page-header">
        <h2>💰 Projeções Financeiras</h2>
        <p style={{ fontSize: 13, marginBottom: 16 }}>Projete receita, despesas e fluxo de caixa ao longo do tempo.</p>
        <div style={{ display: "flex", gap: 6 }}>
          {["Receita", "Fluxo de Caixa", "Sumário"].map((t, i) => (
            <button key={t} className={`btn btn-sm ${tab === i ? "btn-primary" : "btn-ghost"}`} onClick={() => setTab(i)}>{t}</button>
          ))}
        </div>
      </div>

      <div className="page-content fade-in">
        {/* Parameters */}
        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ marginBottom: 14, fontSize: ".9rem" }}>Parâmetros</h3>
          <div className="grid-4">
            {[
              ["Receita inicial (R$/mês)", initialRevenue, setInitialRevenue, "number"],
              ["Crescimento mensal (%)", growth, setGrowth, "number"],
              ["Período (meses)", months, setMonths, "number"],
              ["Despesas (% da receita)", expensePct, setExpensePct, "number"],
            ].map(([label, val, set]) => (
              <div key={label} className="input-wrap">
                <label className="input-label">{label}</label>
                <input className="input" type="number" min="0" value={val} onChange={(e) => set(Number(e.target.value))} />
              </div>
            ))}
          </div>
        </div>

        {/* Revenue chart */}
        {tab === 0 && (
          <div className="chart-wrap">
            <h4 style={{ marginBottom: 16 }}>Projeção de Receita ({months} meses)</h4>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 120, marginBottom: 8 }}>
              {projections.map((p) => (
                <Bar key={p.month} value={p.revenue} max={maxRevenue} color="rgba(16,185,129,0.6)" />
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text3)" }}>
              <span>Mês 1: {formatCurrency(projections[0]?.revenue || 0)}</span>
              <span>Mês {months}: {formatCurrency(projections[months - 1]?.revenue || 0)}</span>
            </div>
            <div style={{ overflowX: "auto", marginTop: 16 }}>
              <table>
                <thead><tr><th>Mês</th><th>Receita</th><th>Crescimento</th></tr></thead>
                <tbody>
                  {projections.map((p, i) => (
                    <tr key={p.month}>
                      <td>Mês {p.month}</td>
                      <td style={{ color: "#34d399", fontWeight: 600 }}>{formatCurrency(p.revenue)}</td>
                      <td style={{ color: "var(--text3)" }}>
                        {i === 0 ? "—" : `+${growth}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Cash flow */}
        {tab === 1 && (
          <div className="chart-wrap">
            <h4 style={{ marginBottom: 16 }}>Fluxo de Caixa Mensal</h4>
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>Mês</th>
                    <th style={{ color: "#34d399" }}>Receita</th>
                    <th style={{ color: "#f87171" }}>Despesas</th>
                    <th>Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {cashFlow.map((row) => (
                    <tr key={row.month}>
                      <td>Mês {row.month}</td>
                      <td style={{ color: "#34d399" }}>{formatCurrency(row.revenue)}</td>
                      <td style={{ color: "#f87171" }}>{formatCurrency(row.expense)}</td>
                      <td style={{ color: row.net >= 0 ? "#34d399" : "#f87171", fontWeight: 700 }}>
                        {formatCurrency(row.net)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Summary */}
        {tab === 2 && (
          <div className="grid-3">
            {[
              ["💰 Receita Total", formatCurrency(totalRev), "#34d399"],
              ["💸 Despesas Totais", formatCurrency(totalExp), "#f87171"],
              ["💹 Lucro Líquido", formatCurrency(totalNet), totalNet >= 0 ? "#34d399" : "#f87171"],
              ["📈 Crescimento Total", `${(((projections[months - 1]?.revenue || 0) / (projections[0]?.revenue || 1)) * 100 - 100).toFixed(0)}%`, "#a78bfa"],
              ["📅 Maior Receita", formatCurrency(Math.max(...projections.map((p) => p.revenue))), "#60a5fa"],
              ["⚖️ Margem Média", `${(100 - expensePct).toFixed(0)}%`, "#fbbf24"],
            ].map(([label, value, color]) => (
              <div key={label} className="card" style={{ textAlign: "center" }}>
                <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 6 }}>{label}</div>
                <div style={{ fontSize: "1.4rem", fontWeight: 800, color }}>{value}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
