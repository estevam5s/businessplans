import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { fetchPlanById, updatePlan } from "@/lib/supabase";
import { useToast } from "@/store/toastStore";
import { ScoreRing } from "@/components/features/ScoreRing";
import { calcBreakEven, calcPayback, calcROI, formatCurrency, calcViabilityScore } from "@/lib/calculations";

const SECTIONS = ["Visão Geral", "Missão & Valores", "Produtos", "Financeiro", "Mercado"];

export default function PlanDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [plan, setPlan]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setTab] = useState(0);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving]   = useState(false);
  const [draft, setDraft]     = useState({});

  useEffect(() => {
    fetchPlanById(id)
      .then((p) => { setPlan(p); setDraft(p); })
      .catch(() => toast.error("Plano não encontrado."))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSave() {
    setSaving(true);
    try {
      const updated = await updatePlan(id, draft);
      setPlan(updated);
      setDraft(updated);
      setEditing(false);
      toast.success("Plano atualizado!");
    } catch {
      toast.error("Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  function field(key) {
    if (!editing) return <p style={{ fontSize: 13, color: "var(--text)", lineHeight: 1.7 }}>{plan[key] || <em style={{ color: "var(--text3)" }}>Não preenchido</em>}</p>;
    return <textarea className="input" rows={3} value={draft[key] || ""} onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))} />;
  }

  if (loading) return <div style={{ display: "flex", justifyContent: "center", padding: 80 }}><div className="spinner spinner-lg" /></div>;
  if (!plan)   return null;

  const fd = plan.financial_data || {};
  const be = calcBreakEven({ fixedCosts: fd.fixed_costs || 0, unitPrice: fd.unit_price || 1, unitCost: fd.unit_cost || 0 });
  const payback = calcPayback({ initialInvestment: fd.initial_investment || 0, monthlyProfit: fd.expected_profit || 0 });
  const roi     = calcROI({ initialInvestment: fd.initial_investment || 1, netProfit: (fd.expected_profit || 0) * 12 });
  const score   = plan.viability_score || calcViabilityScore({ marginPct: be.marginPct, paybackMonths: payback, cacRatio: 2, churnRate: 5 });

  return (
    <>
      {/* Header */}
      <div className="page-header" style={{ borderBottom: "1px solid var(--border)", paddingBottom: 16, marginBottom: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate("/plans")}>← Voltar</button>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
              <h2 style={{ fontSize: "1.2rem" }}>{plan.title}</h2>
              <span className="badge badge-green">{plan.segment}</span>
              {plan.business_type && <span className="badge badge-purple">{plan.business_type}</span>}
            </div>
            <p style={{ fontSize: 12 }}>Criado em {new Date(plan.created_at).toLocaleDateString("pt-BR")}</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ScoreRing score={score} size={60} />
            {editing ? (
              <>
                <button className="btn btn-ghost btn-sm" onClick={() => { setEditing(false); setDraft(plan); }}>Cancelar</button>
                <button className="btn btn-green btn-sm" onClick={handleSave} disabled={saving}>
                  {saving ? <span className="spinner spinner-sm" /> : "Salvar"}
                </button>
              </>
            ) : (
              <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>✏️ Editar</button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 4, marginTop: 16 }}>
          {SECTIONS.map((s, i) => (
            <button
              key={s}
              className={`btn btn-sm ${activeTab === i ? "btn-primary" : "btn-ghost"}`}
              onClick={() => setTab(i)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="page-content fade-in">
        {/* Visão Geral */}
        {activeTab === 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="grid-4">
              {[
                ["📊 Score",    `${score}/100`, score >= 70 ? "#34d399" : score >= 45 ? "#fbbf24" : "#f87171"],
                ["⚖️ Break-even", isFinite(be.units) ? `${be.units} un.` : "N/D", "#a78bfa"],
                ["📅 Payback",  isFinite(payback) ? `${payback} meses` : "N/D", "#60a5fa"],
                ["💹 ROI anual", `${roi}%`, roi > 0 ? "#34d399" : "#f87171"],
              ].map(([label, value, color]) => (
                <div key={label} className="card" style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 6 }}>{label}</div>
                  <div style={{ fontSize: "1.4rem", fontWeight: 800, color }}>{value}</div>
                </div>
              ))}
            </div>
            <div className="card">
              <h4 style={{ marginBottom: 8 }}>Descrição</h4>
              {field("description")}
            </div>
          </div>
        )}

        {/* Missão & Valores */}
        {activeTab === 1 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[["Missão", "mission"], ["Visão", "vision"], ["Valores", "values"]].map(([label, key]) => (
              <div key={key} className="card">
                <h4 style={{ marginBottom: 10 }}>{label}</h4>
                {field(key)}
              </div>
            ))}
          </div>
        )}

        {/* Produtos */}
        {activeTab === 2 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="card">
              <h4 style={{ marginBottom: 10 }}>Produtos e Serviços</h4>
              {field("products_description")}
            </div>
            <div className="card">
              <h4 style={{ marginBottom: 10 }}>Proposta de Valor</h4>
              {field("value_proposition")}
            </div>
          </div>
        )}

        {/* Financeiro */}
        {activeTab === 3 && (
          <div>
            <div className="grid-3" style={{ marginBottom: 14 }}>
              {[
                ["Investimento Inicial", formatCurrency(fd.initial_investment || 0)],
                ["Custos Fixos/mês",     formatCurrency(fd.fixed_costs || 0)],
                ["Preço Unitário",       formatCurrency(fd.unit_price || 0)],
                ["Custo Unitário",       formatCurrency(fd.unit_cost || 0)],
                ["Receita Esperada/mês", formatCurrency(fd.expected_revenue || 0)],
                ["Lucro Esperado/mês",   formatCurrency(fd.expected_profit || 0)],
              ].map(([label, value]) => (
                <div key={label} className="card card-sm">
                  <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 4 }}>{label}</div>
                  <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "#fff" }}>{value}</div>
                </div>
              ))}
            </div>
            <div className="card">
              <h4 style={{ marginBottom: 8 }}>Break-even</h4>
              <p style={{ fontSize: 13, color: "var(--text2)" }}>
                Ponto de equilíbrio: <strong style={{ color: "#a78bfa" }}>{isFinite(be.units) ? `${be.units} unidades` : "Não calculado"}</strong>
                {isFinite(be.revenue) && <> — Receita necessária: <strong style={{ color: "#34d399" }}>{formatCurrency(be.revenue)}</strong></>}
              </p>
              {isFinite(be.marginPct) && (
                <p style={{ fontSize: 13, color: "var(--text2)", marginTop: 6 }}>
                  Margem de contribuição: <strong style={{ color: "#fbbf24" }}>{be.marginPct}%</strong>
                </p>
              )}
            </div>
          </div>
        )}

        {/* Mercado */}
        {activeTab === 4 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="card">
              <h4 style={{ marginBottom: 10 }}>Público-alvo</h4>
              {field("target_audience")}
            </div>
            <div className="card">
              <h4 style={{ marginBottom: 10 }}>Análise de Mercado</h4>
              {field("market_analysis")}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
