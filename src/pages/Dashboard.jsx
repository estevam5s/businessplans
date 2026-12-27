import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/store/authStore";
import { fetchPlans } from "@/lib/supabase";
import { PlanCard } from "@/components/features/PlanCard";
import { ScoreRing } from "@/components/features/ScoreRing";
import { formatCurrency } from "@/lib/calculations";

export default function Dashboard() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [plans, setPlans]   = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetchPlans(user.id)
      .then(setPlans)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  const hour    = new Date().getHours();
  const greet   = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  const name    = profile?.full_name?.split(" ")[0] || "Empreendedor";
  const avgScore = plans.length
    ? Math.round(plans.reduce((a, p) => a + (p.viability_score ?? 0), 0) / plans.length)
    : 0;
  const recentPlans = plans.slice(0, 3);

  return (
    <div className="page-content fade-in">
      {/* Header greeting */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: "1.5rem", marginBottom: 6 }}>
          {greet}, <span className="grad">{name}</span> 👋
        </h1>
        <p style={{ fontSize: 13 }}>Aqui está um resumo da sua atividade de hoje.</p>
      </div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="card stat-card">
          <div style={{ fontSize: "1.8rem" }}>📋</div>
          <div className="stat-value">{plans.length}</div>
          <div className="stat-label">Planos criados</div>
        </div>
        <div className="card stat-card">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ScoreRing score={avgScore} size={52} />
            <div>
              <div className="stat-label">Score médio</div>
              <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>
                {avgScore >= 70 ? "🟢 Viável" : avgScore >= 45 ? "🟡 Moderado" : "🔴 Risco alto"}
              </div>
            </div>
          </div>
        </div>
        <div className="card stat-card">
          <div style={{ fontSize: "1.8rem" }}>✅</div>
          <div className="stat-value">{plans.filter((p) => p.status === "active").length}</div>
          <div className="stat-label">Planos ativos</div>
        </div>
        <div className="card stat-card">
          <div style={{ fontSize: "1.8rem" }}>📁</div>
          <div className="stat-value">{plans.filter((p) => p.status === "completed").length}</div>
          <div className="stat-label">Concluídos</div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="card" style={{ marginBottom: 24, padding: "16px 20px" }}>
        <h3 style={{ marginBottom: 14, fontSize: ".9rem" }}>Ações rápidas</h3>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn btn-primary" onClick={() => navigate("/new-plan")}>✨ Novo Plano com IA</button>
          <button className="btn btn-ghost" onClick={() => navigate("/viability")}>📊 Calcular Viabilidade</button>
          <button className="btn btn-ghost" onClick={() => navigate("/ai-chat")}>🤖 Chat IA</button>
          <button className="btn btn-ghost" onClick={() => navigate("/market")}>🌍 Análise de Mercado</button>
        </div>
      </div>

      {/* Recent plans */}
      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <h3 style={{ fontSize: ".9rem" }}>Planos recentes</h3>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate("/plans")}>Ver todos →</button>
        </div>

        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: 32 }}>
            <div className="spinner" />
          </div>
        ) : recentPlans.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <h3 style={{ fontSize: "1rem" }}>Nenhum plano ainda</h3>
              <p style={{ fontSize: 13 }}>Crie seu primeiro plano de negócios com ajuda da IA.</p>
              <button className="btn btn-primary" onClick={() => navigate("/new-plan")}>✨ Criar agora</button>
            </div>
          </div>
        ) : (
          <div className="grid-3">
            {recentPlans.map((plan) => (
              <PlanCard key={plan.id} plan={plan} />
            ))}
          </div>
        )}
      </div>

      {/* AI Insight */}
      <div className="card" style={{ marginTop: 24, background: "rgba(109,40,217,0.06)", borderColor: "rgba(139,92,246,0.2)" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <div style={{ fontSize: "1.5rem" }}>💡</div>
          <div>
            <h4 style={{ marginBottom: 5, color: "#a78bfa" }}>Dica do dia</h4>
            <p style={{ fontSize: 13, lineHeight: 1.6 }}>
              Um plano de negócios com margem de contribuição acima de 40% e payback em menos de 12 meses
              tem 3× mais chance de conseguir financiamento. Use a seção <strong style={{ color: "#fff" }}>Viabilidade</strong> para calcular agora.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
