import { useState } from "react";
import { complete, MODELS, MODEL_LABELS } from "@/lib/openrouter";
import { useToast } from "@/store/toastStore";

export function AITextGenerator({ prompt, label = "Gerar com IA", onResult, placeholder = "Resultado da IA aparecerá aqui..." }) {
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [model, setModel] = useState(MODELS.default);
  const toast = useToast();

  async function handle() {
    if (!prompt) return toast.error("Configure o prompt antes de gerar.");
    setLoading(true);
    setResult("");
    try {
      const text = await complete({ messages: [{ role: "user", content: prompt }], model });
      setResult(text);
      onResult?.(text);
    } catch (e) {
      toast.error(e.message || "Erro ao gerar conteúdo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <select
          className="input"
          style={{ flex: "0 0 auto", width: 180 }}
          value={model}
          onChange={(e) => setModel(e.target.value)}
        >
          {Object.entries(MODEL_LABELS).map(([id, name]) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </select>
        <button className="btn btn-primary" onClick={handle} disabled={loading}>
          {loading ? <><span className="spinner spinner-sm" /> Gerando...</> : <>✨ {label}</>}
        </button>
      </div>
      {result && (
        <div
          className="card card-sm selectable"
          style={{ fontSize: 13, lineHeight: 1.7, color: "var(--text)", whiteSpace: "pre-wrap" }}
        >
          {result}
        </div>
      )}
      {!result && (
        <div style={{ fontSize: 12, color: "var(--text3)", fontStyle: "italic" }}>
          {placeholder}
        </div>
      )}
    </div>
  );
}
