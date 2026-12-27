import { useState } from "react";
import { generateSuggestions, MODELS, MODEL_LABELS } from "@/lib/openrouter";
import { useToast } from "@/store/toastStore";

const SEGMENTS = ["Tecnologia", "Alimentação", "Saúde", "Educação", "Varejo", "Serviços", "E-commerce", "Indústria", "Outro"];

export default function Suggestions() {
  const [idea, setIdea]     = useState("");
  const [segment, setSegment] = useState("");
  const [model, setModel]   = useState(MODELS.default);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  async function generate() {
    if (!idea || !segment) return toast.error("Preencha a ideia e o segmento.");
    setLoading(true);
    setResult(null);
    try {
      const text = await generateSuggestions({ businessIdea: idea, segment, model });
      const parsed = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? "{}");
      setResult(parsed);
    } catch (e) {
      toast.error("Erro ao gerar sugestões. Verifique a API key.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <h2>💡 Sugestões com IA</h2>
        <p style={{ fontSize: 13, marginBottom: 0 }}>
          Insira sua ideia central e a IA analisa público-alvo, diferenciais, riscos e cases de sucesso similares.
        </p>
      </div>

      <div className="page-content fade-in">
        {/* Input */}
        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ marginBottom: 16, fontSize: ".9rem" }}>Descreva seu negócio</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="input-wrap">
              <label className="input-label">Ideia central do negócio *</label>
              <textarea className="input" rows={3} placeholder="Ex: Plataforma de delivery de comida saudável para academias em Florianópolis..." value={idea} onChange={(e) => setIdea(e.target.value)} />
            </div>
            <div className="grid-2">
              <div className="input-wrap">
                <label className="input-label">Segmento *</label>
                <select className="input" value={segment} onChange={(e) => setSegment(e.target.value)}>
                  <option value="">Selecione...</option>
                  {SEGMENTS.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="input-wrap">
                <label className="input-label">Modelo de IA</label>
                <select className="input" value={model} onChange={(e) => setModel(e.target.value)}>
                  {Object.entries(MODEL_LABELS).map(([id, name]) => (
                    <option key={id} value={id}>{name}</option>
                  ))}
                </select>
              </div>
            </div>
            <button className="btn btn-primary" onClick={generate} disabled={loading}>
              {loading ? <><span className="spinner spinner-sm" /> Analisando...</> : "✨ Gerar Sugestões"}
            </button>
          </div>
        </div>

        {/* Results */}
        {result && (
          <div className="grid-2 slide-up" style={{ gap: 14 }}>
            <div className="card" style={{ background: "rgba(139,92,246,0.05)" }}>
              <h4 style={{ color: "#a78bfa", marginBottom: 10 }}>👥 Público-alvo</h4>
              <p style={{ fontSize: 13, lineHeight: 1.65 }}>{result.publicoAlvo || "—"}</p>
            </div>
            <div className="card" style={{ background: "rgba(16,185,129,0.05)" }}>
              <h4 style={{ color: "#34d399", marginBottom: 10 }}>🎯 Proposta de Valor</h4>
              <p style={{ fontSize: 13, lineHeight: 1.65 }}>{result.propostaValor || "—"}</p>
            </div>
            <div className="card">
              <h4 style={{ color: "#60a5fa", marginBottom: 10 }}>⭐ Diferenciais</h4>
              <ul style={{ fontSize: 13, color: "var(--text2)", paddingLeft: 16, lineHeight: 2 }}>
                {(result.diferenciais || []).map((d, i) => <li key={i}>{d}</li>)}
              </ul>
            </div>
            <div className="card">
              <h4 style={{ color: "#f87171", marginBottom: 10 }}>⚠️ Principais Riscos</h4>
              <ul style={{ fontSize: 13, color: "var(--text2)", paddingLeft: 16, lineHeight: 2 }}>
                {(result.riscos || []).map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
            {result.cases?.length > 0 && (
              <div className="card" style={{ gridColumn: "1 / -1" }}>
                <h4 style={{ color: "#fbbf24", marginBottom: 12 }}>📚 Cases de Sucesso Similares</h4>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  {result.cases.map((c, i) => (
                    <div key={i} className="card card-sm" style={{ flex: "1 1 200px", background: "rgba(245,158,11,0.05)", borderColor: "rgba(245,158,11,0.2)" }}>
                      <strong style={{ fontSize: 13, color: "#fbbf24" }}>{c.nome}</strong>
                      <p style={{ fontSize: 12, marginTop: 4, lineHeight: 1.55 }}>{c.descricao}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {!result && !loading && (
          <div className="card">
            <div className="empty-state">
              <div className="empty-icon">💡</div>
              <h3>Pronto para analisar</h3>
              <p>Descreva sua ideia acima e a IA irá sugerir público-alvo, diferenciais, riscos e cases similares.</p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
