import { useState, useMemo } from "react";
import { calcTAMSAMSOM, formatCurrency } from "@/lib/calculations";
import { AITextGenerator } from "@/components/features/AITextGenerator";
import { useToast } from "@/store/toastStore";

const COMPETITOR_TEMPLATE = { name: "", marketShare: 0, strengths: "", weaknesses: "" };

export default function MarketAnalysis() {
  const [tab, setTab] = useState(0);
  const [businessName, setBusinessName] = useState("");
  const [segment, setSegment]           = useState("");
  const [region, setRegion]             = useState("Brasil");
  const [tam, setTam]   = useState(1000000000);
  const [samPct, setSam] = useState(10);
  const [somPct, setSom] = useState(5);
  const [competitors, setCompetitors] = useState([{ ...COMPETITOR_TEMPLATE, name: "Concorrente A", marketShare: 35 }]);
  const [aiResult, setAiResult] = useState("");

  const tsm = useMemo(() => calcTAMSAMSOM({ tam, samPct, somPct }), [tam, samPct, somPct]);

  function addCompetitor() { setCompetitors((c) => [...c, { ...COMPETITOR_TEMPLATE }]); }
  function removeCompetitor(i) { setCompetitors((c) => c.filter((_, idx) => idx !== i)); }
  function updateCompetitor(i, key, val) {
    setCompetitors((c) => c.map((comp, idx) => idx === i ? { ...comp, [key]: val } : comp));
  }

  const prompt = `Faça uma análise de mercado detalhada para "${businessName}" no segmento "${segment}" na região "${region}". Inclua: TAM/SAM/SOM estimados, principais concorrentes, tendências, oportunidades e ameaças. Seja específico com dados e exemplos.`;

  return (
    <>
      <div className="page-header">
        <h2>🌍 Análise de Mercado</h2>
        <p style={{ fontSize: 13, marginBottom: 16 }}>Calcule TAM/SAM/SOM, mapeie concorrentes e analise oportunidades.</p>
        <div style={{ display: "flex", gap: 6 }}>
          {["TAM/SAM/SOM", "Concorrentes", "IA — Análise Completa"].map((t, i) => (
            <button key={t} className={`btn btn-sm ${tab === i ? "btn-primary" : "btn-ghost"}`} onClick={() => setTab(i)}>{t}</button>
          ))}
        </div>
      </div>

      <div className="page-content fade-in">
        {/* TAM/SAM/SOM */}
        {tab === 0 && (
          <div className="grid-2" style={{ gap: 20 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="card">
                <h3 style={{ marginBottom: 14, fontSize: ".9rem" }}>Parâmetros de Mercado</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div className="input-wrap">
                    <label className="input-label">TAM — Mercado Total (R$)</label>
                    <input className="input" type="number" min="0" value={tam} onChange={(e) => setTam(Number(e.target.value))} />
                    <span className="input-hint">Tamanho total do mercado endereçável</span>
                  </div>
                  <div className="input-wrap">
                    <label className="input-label">SAM — % do TAM que você pode alcançar</label>
                    <input className="input" type="number" min="0" max="100" value={samPct} onChange={(e) => setSam(Number(e.target.value))} />
                    <span className="input-hint">Segmento acessível dado sua capacidade atual</span>
                  </div>
                  <div className="input-wrap">
                    <label className="input-label">SOM — % do SAM que você vai capturar</label>
                    <input className="input" type="number" min="0" max="100" value={somPct} onChange={(e) => setSom(Number(e.target.value))} />
                    <span className="input-hint">Sua fatia realista de mercado (curto prazo)</span>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {[
                { label: "TAM", desc: "Mercado Total Endereçável", value: tsm.tam, color: "#8b5cf6", pct: 100 },
                { label: "SAM", desc: `Mercado Endereçável (${samPct}% do TAM)`, value: tsm.sam, color: "#3b82f6", pct: samPct },
                { label: "SOM", desc: `Fatia Obtível (${somPct}% do SAM)`, value: tsm.som, color: "#10b981", pct: (samPct * somPct) / 100 },
              ].map(({ label, desc, value, color, pct }) => (
                <div key={label} className="card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                    <div>
                      <div style={{ fontSize: "1.5rem", fontWeight: 900, color }}>{label}</div>
                      <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>{desc}</div>
                    </div>
                    <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "#fff" }}>
                      {formatCurrency(value)}
                    </div>
                  </div>
                  <div className="progress-bar" style={{ height: 6 }}>
                    <div style={{ height: "100%", width: `${Math.min(100, pct)}%`, background: color, borderRadius: 999, transition: "width .4s" }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Concorrentes */}
        {tab === 1 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button className="btn btn-primary btn-sm" onClick={addCompetitor}>+ Adicionar Concorrente</button>
            </div>
            {competitors.map((comp, i) => (
              <div key={i} className="card">
                <div style={{ display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
                  <div className="input-wrap" style={{ flex: "1 1 160px" }}>
                    <label className="input-label">Nome</label>
                    <input className="input" placeholder="Nome do concorrente" value={comp.name} onChange={(e) => updateCompetitor(i, "name", e.target.value)} />
                  </div>
                  <div className="input-wrap" style={{ flex: "0 0 120px" }}>
                    <label className="input-label">Market Share (%)</label>
                    <input className="input" type="number" min="0" max="100" value={comp.marketShare} onChange={(e) => updateCompetitor(i, "marketShare", Number(e.target.value))} />
                  </div>
                  <div className="input-wrap" style={{ flex: "1 1 160px" }}>
                    <label className="input-label">Pontos Fortes</label>
                    <input className="input" placeholder="Ex: marca consolidada" value={comp.strengths} onChange={(e) => updateCompetitor(i, "strengths", e.target.value)} />
                  </div>
                  <div className="input-wrap" style={{ flex: "1 1 160px" }}>
                    <label className="input-label">Pontos Fracos</label>
                    <input className="input" placeholder="Ex: alto custo" value={comp.weaknesses} onChange={(e) => updateCompetitor(i, "weaknesses", e.target.value)} />
                  </div>
                  <button className="btn btn-danger btn-sm" style={{ marginTop: 20 }} onClick={() => removeCompetitor(i)}>🗑</button>
                </div>
                {comp.marketShare > 0 && (
                  <div style={{ marginTop: 10 }}>
                    <div className="progress-bar" style={{ height: 4 }}>
                      <div style={{ height: "100%", width: `${comp.marketShare}%`, background: "var(--primary)", borderRadius: 999 }} />
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 3 }}>{comp.marketShare}% do mercado</div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* IA Análise */}
        {tab === 2 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="card">
              <h3 style={{ marginBottom: 14, fontSize: ".9rem" }}>Contexto para a IA</h3>
              <div className="grid-3" style={{ gap: 12 }}>
                <div className="input-wrap">
                  <label className="input-label">Nome do Negócio</label>
                  <input className="input" value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Minha Empresa" />
                </div>
                <div className="input-wrap">
                  <label className="input-label">Segmento</label>
                  <input className="input" value={segment} onChange={(e) => setSegment(e.target.value)} placeholder="Tecnologia, Saúde..." />
                </div>
                <div className="input-wrap">
                  <label className="input-label">Região</label>
                  <input className="input" value={region} onChange={(e) => setRegion(e.target.value)} />
                </div>
              </div>
            </div>
            <div className="card">
              <h3 style={{ marginBottom: 14, fontSize: ".9rem" }}>Análise com IA</h3>
              <AITextGenerator
                prompt={prompt}
                label="Gerar Análise de Mercado Completa"
                onResult={setAiResult}
                placeholder="Preencha o contexto acima e clique em 'Gerar' para obter uma análise detalhada."
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
