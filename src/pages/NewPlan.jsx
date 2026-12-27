import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/store/authStore";
import { createPlan } from "@/lib/supabase";
import { useToast } from "@/store/toastStore";
import { AITextGenerator } from "@/components/features/AITextGenerator";
import { generateMissionVision, generateSuggestions, MODELS } from "@/lib/openrouter";

const STEPS = ["Básico", "Missão & Visão", "Produtos", "Financeiro", "Mercado", "Revisão"];
const SEGMENTS = ["Tecnologia", "Alimentação", "Saúde", "Educação", "Varejo", "Serviços", "E-commerce", "Indústria", "Outro"];
const TYPES    = ["Startup", "MEI", "PME", "Franquia", "Social", "E-commerce", "Outro"];

function Step1({ data, set }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="input-wrap">
        <label className="input-label">Nome do Negócio *</label>
        <input className="input" placeholder="Ex: TechStart Brasil" value={data.title} onChange={(e) => set("title", e.target.value)} />
      </div>
      <div className="grid-2">
        <div className="input-wrap">
          <label className="input-label">Segmento *</label>
          <select className="input" value={data.segment} onChange={(e) => set("segment", e.target.value)}>
            <option value="">Selecione...</option>
            {SEGMENTS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="input-wrap">
          <label className="input-label">Tipo de Negócio</label>
          <select className="input" value={data.business_type} onChange={(e) => set("business_type", e.target.value)}>
            <option value="">Selecione...</option>
            {TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <div className="input-wrap">
        <label className="input-label">Ideia Central</label>
        <textarea className="input" rows={3} placeholder="Descreva brevemente a ideia do negócio..." value={data.description} onChange={(e) => set("description", e.target.value)} />
      </div>
      <div className="input-wrap">
        <label className="input-label">Palavras-chave (separe por vírgula)</label>
        <input className="input" placeholder="inovação, sustentabilidade, B2B..." value={data.keywords} onChange={(e) => set("keywords", e.target.value)} />
        <span className="input-hint">Usadas pela IA para gerar conteúdo personalizado</span>
      </div>
    </div>
  );
}

function Step2({ data, set }) {
  const prompt = `Crie Missão, Visão e Valores para "${data.title}" no segmento "${data.segment}". Palavras-chave: ${data.keywords}. Formato JSON: { "missao": "...", "visao": "...", "valores": ["..."] }`;

  function onResult(text) {
    try {
      const parsed = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? "{}");
      if (parsed.missao)  set("mission",  parsed.missao);
      if (parsed.visao)   set("vision",   parsed.visao);
      if (parsed.valores) set("values",   parsed.valores.join("\n"));
    } catch { /* manual fill */ }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <AITextGenerator prompt={prompt} label="Gerar Missão, Visão e Valores" onResult={onResult} placeholder="Clique em 'Gerar' para criar automaticamente com IA, ou preencha manualmente abaixo." />
      <div className="input-wrap">
        <label className="input-label">Missão</label>
        <textarea className="input" rows={2} placeholder="Nossa missão é..." value={data.mission} onChange={(e) => set("mission", e.target.value)} />
      </div>
      <div className="input-wrap">
        <label className="input-label">Visão</label>
        <textarea className="input" rows={2} placeholder="Nossa visão é..." value={data.vision} onChange={(e) => set("vision", e.target.value)} />
      </div>
      <div className="input-wrap">
        <label className="input-label">Valores (um por linha)</label>
        <textarea className="input" rows={3} placeholder="Inovação&#10;Transparência&#10;Sustentabilidade" value={data.values} onChange={(e) => set("values", e.target.value)} />
      </div>
    </div>
  );
}

function Step3({ data, set }) {
  const prompt = `Escreva uma descrição persuasiva dos produtos/serviços de "${data.title}" no segmento "${data.segment}". Palavras-chave: ${data.keywords}. Seja objetivo, máximo 200 palavras.`;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <AITextGenerator prompt={prompt} label="Descrever Produtos com IA" onResult={(t) => set("products_description", t)} />
      <div className="input-wrap">
        <label className="input-label">Descrição dos Produtos/Serviços</label>
        <textarea className="input" rows={5} placeholder="Descreva o que você oferece..." value={data.products_description} onChange={(e) => set("products_description", e.target.value)} />
      </div>
      <div className="input-wrap">
        <label className="input-label">Proposta de Valor Única</label>
        <textarea className="input" rows={2} placeholder="Por que o cliente escolheria você?" value={data.value_proposition} onChange={(e) => set("value_proposition", e.target.value)} />
      </div>
    </div>
  );
}

function Step4({ data, set }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="grid-2">
        <div className="input-wrap">
          <label className="input-label">Investimento inicial (R$)</label>
          <input className="input" type="number" min="0" value={data.initial_investment} onChange={(e) => set("initial_investment", e.target.value)} />
        </div>
        <div className="input-wrap">
          <label className="input-label">Custos fixos mensais (R$)</label>
          <input className="input" type="number" min="0" value={data.fixed_costs} onChange={(e) => set("fixed_costs", e.target.value)} />
        </div>
        <div className="input-wrap">
          <label className="input-label">Preço de venda unitário (R$)</label>
          <input className="input" type="number" min="0" value={data.unit_price} onChange={(e) => set("unit_price", e.target.value)} />
        </div>
        <div className="input-wrap">
          <label className="input-label">Custo unitário (R$)</label>
          <input className="input" type="number" min="0" value={data.unit_cost} onChange={(e) => set("unit_cost", e.target.value)} />
        </div>
        <div className="input-wrap">
          <label className="input-label">Receita mensal esperada (R$)</label>
          <input className="input" type="number" min="0" value={data.expected_revenue} onChange={(e) => set("expected_revenue", e.target.value)} />
        </div>
        <div className="input-wrap">
          <label className="input-label">Lucro mensal esperado (R$)</label>
          <input className="input" type="number" min="0" value={data.expected_profit} onChange={(e) => set("expected_profit", e.target.value)} />
        </div>
      </div>
    </div>
  );
}

function Step5({ data, set }) {
  const prompt = `Análise de mercado para "${data.title}" no segmento "${data.segment}". Público-alvo, diferenciais, principais riscos e 2 cases similares de sucesso. Seja direto e use bullets.`;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <AITextGenerator prompt={prompt} label="Gerar Análise de Mercado" onResult={(t) => set("market_analysis", t)} />
      <div className="input-wrap">
        <label className="input-label">Público-alvo</label>
        <textarea className="input" rows={2} placeholder="Quem são seus clientes?" value={data.target_audience} onChange={(e) => set("target_audience", e.target.value)} />
      </div>
      <div className="input-wrap">
        <label className="input-label">Análise de mercado completa</label>
        <textarea className="input" rows={4} placeholder="TAM, SAM, SOM, concorrentes, tendências..." value={data.market_analysis} onChange={(e) => set("market_analysis", e.target.value)} />
      </div>
      <div className="input-wrap">
        <label className="input-label">Região / Mercado-alvo</label>
        <input className="input" placeholder="Ex: Sul do Brasil, Nacional, Global" value={data.region} onChange={(e) => set("region", e.target.value)} />
      </div>
    </div>
  );
}

function Step6({ data }) {
  const fields = [
    ["Nome", data.title], ["Segmento", data.segment], ["Tipo", data.business_type],
    ["Missão", data.mission], ["Visão", data.vision],
    ["Inv. inicial", data.initial_investment ? `R$ ${Number(data.initial_investment).toLocaleString("pt-BR")}` : "—"],
    ["Custos fixos", data.fixed_costs ? `R$ ${Number(data.fixed_costs).toLocaleString("pt-BR")}/mês` : "—"],
    ["Receita esperada", data.expected_revenue ? `R$ ${Number(data.expected_revenue).toLocaleString("pt-BR")}/mês` : "—"],
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="card" style={{ background: "rgba(16,185,129,0.05)", borderColor: "rgba(16,185,129,0.2)", marginBottom: 8 }}>
        <p style={{ fontSize: 13, color: "#34d399" }}>✓ Tudo pronto! Revise e salve seu plano.</p>
      </div>
      {fields.map(([label, value]) => value ? (
        <div key={label} style={{ display: "flex", gap: 10, fontSize: 13 }}>
          <span style={{ color: "var(--text3)", minWidth: 130 }}>{label}:</span>
          <span style={{ color: "var(--text)", flex: 1, overflow: "hidden", textOverflow: "ellipsis" }}>{value}</span>
        </div>
      ) : null)}
    </div>
  );
}

const STEP_COMPS = [Step1, Step2, Step3, Step4, Step5, Step6];

const INITIAL = {
  title: "", segment: "", business_type: "", description: "", keywords: "",
  mission: "", vision: "", values: "", products_description: "", value_proposition: "",
  initial_investment: "", fixed_costs: "", unit_price: "", unit_cost: "",
  expected_revenue: "", expected_profit: "", target_audience: "", market_analysis: "", region: "",
};

export default function NewPlan() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [step, setStep]     = useState(0);
  const [data, setData]     = useState(INITIAL);
  const [saving, setSaving] = useState(false);

  function set(key, val) { setData((prev) => ({ ...prev, [key]: val })); }

  function next() { if (step < STEPS.length - 1) setStep((s) => s + 1); }
  function prev() { if (step > 0) setStep((s) => s - 1); }

  async function save() {
    if (!data.title || !data.segment) return toast.error("Preencha pelo menos o nome e segmento.");
    setSaving(true);
    try {
      const plan = await createPlan({
        user_id:     user.id,
        title:       data.title,
        segment:     data.segment,
        business_type: data.business_type,
        description: data.description,
        mission:     data.mission,
        vision:      data.vision,
        values:      data.values,
        products_description: data.products_description,
        value_proposition:    data.value_proposition,
        target_audience:      data.target_audience,
        market_analysis:      data.market_analysis,
        region:               data.region,
        financial_data: {
          initial_investment: Number(data.initial_investment) || 0,
          fixed_costs:        Number(data.fixed_costs) || 0,
          unit_price:         Number(data.unit_price) || 0,
          unit_cost:          Number(data.unit_cost) || 0,
          expected_revenue:   Number(data.expected_revenue) || 0,
          expected_profit:    Number(data.expected_profit) || 0,
        },
        status: "active",
      });
      toast.success("Plano criado com sucesso!");
      navigate(`/plans/${plan.id}`);
    } catch (e) {
      toast.error(e.message || "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  const StepComp = STEP_COMPS[step];
  const isLast   = step === STEPS.length - 1;

  return (
    <>
      <div className="page-header">
        <h2>✨ Novo Plano de Negócios</h2>
        <p style={{ fontSize: 13, marginBottom: 20 }}>Crie um plano completo com auxílio da Inteligência Artificial</p>

        {/* Step indicators */}
        <div className="step-list">
          {STEPS.map((s, i) => (
            <div key={s} className="step-item" style={{ flexDirection: "column", gap: 5, flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", width: "100%" }}>
                <div
                  className={`step-circle ${i < step ? "done" : i === step ? "active" : ""}`}
                  onClick={() => i < step && setStep(i)}
                  style={{ cursor: i < step ? "pointer" : "default" }}
                >
                  {i < step ? "✓" : i + 1}
                </div>
                {i < STEPS.length - 1 && <div className={`step-line ${i < step ? "done" : ""}`} style={{ flex: 1 }} />}
              </div>
              <div className="step-label" style={{ fontSize: 10, color: i === step ? "var(--primary)" : "var(--text3)" }}>
                {s}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="page-content">
        <div className="card slide-up" style={{ maxWidth: 680, margin: "0 auto" }}>
          <h3 style={{ marginBottom: 20 }}>
            {step + 1}. {STEPS[step]}
          </h3>
          <StepComp data={data} set={set} />

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 24 }}>
            <button className="btn btn-ghost" onClick={prev} disabled={step === 0}>← Anterior</button>
            {isLast ? (
              <button className="btn btn-green btn-lg" onClick={save} disabled={saving}>
                {saving ? <><span className="spinner spinner-sm" /> Salvando...</> : "💾 Salvar Plano"}
              </button>
            ) : (
              <button className="btn btn-primary" onClick={next}>Próximo →</button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
