import { useEffect, useState } from "react";
import { useAuth } from "@/store/authStore";
import { fetchPlans } from "@/lib/supabase";
import { useToast } from "@/store/toastStore";

export default function Export() {
  const { user } = useAuth();
  const toast = useToast();
  const [plans, setPlans]     = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetchPlans(user.id).then(setPlans).catch(console.error).finally(() => setLoading(false));
  }, [user]);

  async function exportJSON(plan) {
    const result = await window.electronAPI?.saveDialog({
      filename: `${plan.title?.replace(/\s+/g, "-").toLowerCase() || "plano"}.json`,
      filters:  [{ name: "JSON", extensions: ["json"] }],
    });
    if (!result?.filePath) return;
    const blob = JSON.stringify(plan, null, 2);
    // Write via fetch to a data URL (renderer can't use fs directly without IPC)
    const a = document.createElement("a");
    a.href = `data:application/json;charset=utf-8,${encodeURIComponent(blob)}`;
    a.download = result.filePath.split("/").pop();
    a.click();
    toast.success("Arquivo exportado!");
  }

  async function exportMarkdown(plan) {
    const md = [
      `# ${plan.title}`,
      `**Segmento:** ${plan.segment || "—"}`,
      `**Tipo:** ${plan.business_type || "—"}`,
      "",
      "## Descrição",
      plan.description || "—",
      "",
      "## Missão",
      plan.mission || "—",
      "",
      "## Visão",
      plan.vision || "—",
      "",
      "## Valores",
      plan.values || "—",
      "",
      "## Produtos e Serviços",
      plan.products_description || "—",
      "",
      "## Proposta de Valor",
      plan.value_proposition || "—",
      "",
      "## Público-alvo",
      plan.target_audience || "—",
      "",
      "## Análise de Mercado",
      plan.market_analysis || "—",
      "",
      "---",
      `*Exportado em ${new Date().toLocaleDateString("pt-BR")} via BizAnalyticsAI Desktop*`,
    ].join("\n");

    const a = document.createElement("a");
    a.href = `data:text/markdown;charset=utf-8,${encodeURIComponent(md)}`;
    a.download = `${plan.title?.replace(/\s+/g, "-").toLowerCase() || "plano"}.md`;
    a.click();
    toast.success("Markdown exportado!");
  }

  async function copyToClipboard(plan) {
    await navigator.clipboard.writeText(JSON.stringify(plan, null, 2));
    toast.success("Copiado para a área de transferência!");
  }

  if (loading) return <div style={{ display: "flex", justifyContent: "center", padding: 60 }}><div className="spinner spinner-lg" /></div>;

  return (
    <>
      <div className="page-header">
        <h2>📤 Exportar Planos</h2>
        <p style={{ fontSize: 13 }}>Exporte seus planos de negócios em diferentes formatos.</p>
      </div>

      <div className="page-content fade-in">
        {plans.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <h3>Nenhum plano para exportar</h3>
              <p>Crie seu primeiro plano de negócios.</p>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {plans.map((plan) => (
              <div key={plan.id} className="card card-hover" style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ flex: 1 }}>
                  <h4 style={{ marginBottom: 3 }}>{plan.title}</h4>
                  <div style={{ display: "flex", gap: 6 }}>
                    <span className="badge badge-purple">{plan.segment}</span>
                    <span style={{ fontSize: 11, color: "var(--text3)" }}>
                      {new Date(plan.created_at).toLocaleDateString("pt-BR")}
                    </span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => exportJSON(plan)}>JSON</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => exportMarkdown(plan)}>Markdown</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => copyToClipboard(plan)}>📋 Copiar</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Info */}
        <div className="card" style={{ marginTop: 20, background: "rgba(59,130,246,0.05)", borderColor: "rgba(59,130,246,0.2)" }}>
          <h4 style={{ color: "#60a5fa", marginBottom: 8 }}>ℹ️ Formatos disponíveis</h4>
          <div style={{ fontSize: 13, color: "var(--text2)", lineHeight: 1.8 }}>
            <div><strong style={{ color: "#fff" }}>JSON</strong> — Exporta todos os dados estruturados. Ideal para reimportar ou integrar com outras ferramentas.</div>
            <div><strong style={{ color: "#fff" }}>Markdown</strong> — Formato legível para documentação, GitHub, Notion, Obsidian.</div>
            <div><strong style={{ color: "#fff" }}>Copiar</strong> — Copia o JSON completo para a área de transferência.</div>
          </div>
        </div>
      </div>
    </>
  );
}
