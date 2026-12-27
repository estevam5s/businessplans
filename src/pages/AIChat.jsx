import { useState, useRef, useEffect } from "react";
import { stream, MODELS, MODEL_LABELS } from "@/lib/openrouter";
import { useToast } from "@/store/toastStore";

const SYSTEM_PROMPT = `Você é um consultor especialista em planos de negócios e empreendedorismo, integrado ao BizAnalyticsAI Desktop. Responda sempre em português, de forma objetiva e prática. Use exemplos reais e dados quando possível. Auxilie na criação, análise e melhoria de planos de negócios.`;

const SUGGESTIONS = [
  "Como calcular o ponto de equilíbrio do meu negócio?",
  "Quais são os erros mais comuns em planos de negócios?",
  "Como definir o público-alvo corretamente?",
  "Explique TAM, SAM e SOM com exemplos práticos.",
  "Como calcular o LTV e CAC?",
  "O que é proposta de valor e como criá-la?",
];

export default function AIChat() {
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Olá! Sou seu consultor de negócios com IA. Como posso ajudá-lo hoje? Pode me perguntar sobre planos de negócios, viabilidade financeira, análise de mercado, estratégias de crescimento e muito mais." },
  ]);
  const [input, setInput]       = useState("");
  const [model, setModel]       = useState(MODELS.default);
  const [streaming, setStream]  = useState(false);
  const toast = useToast();
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    const text = input.trim();
    if (!text || streaming) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: text }]);
    setStream(true);

    const history = [
      { role: "system", content: SYSTEM_PROMPT },
      ...messages,
      { role: "user", content: text },
    ];

    try {
      let reply = "";
      setMessages((m) => [...m, { role: "assistant", content: "" }]);
      for await (const chunk of stream({ messages: history, model })) {
        reply += chunk;
        setMessages((m) => [
          ...m.slice(0, -1),
          { role: "assistant", content: reply },
        ]);
      }
    } catch (e) {
      toast.error(e.message || "Erro ao conectar ao modelo.");
      setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: "Desculpe, ocorreu um erro. Verifique sua API key do OpenRouter." }]);
    } finally {
      setStream(false);
      inputRef.current?.focus();
    }
  }

  function onKey(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  }

  function clearChat() {
    setMessages([{ role: "assistant", content: "Chat limpo. Como posso ajudá-lo?" }]);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      {/* Header */}
      <div className="page-header" style={{ borderBottom: "1px solid var(--border)", paddingBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h2>🤖 Chat IA</h2>
            <p style={{ fontSize: 13 }}>Consultor especializado em planos de negócios</p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <select className="input" style={{ width: 190 }} value={model} onChange={(e) => setModel(e.target.value)}>
              {Object.entries(MODEL_LABELS).map(([id, name]) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </select>
            <button className="btn btn-ghost btn-sm" onClick={clearChat}>🗑 Limpar</button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="scrollable" style={{ flex: 1, padding: "16px 28px", display: "flex", flexDirection: "column", gap: 12 }}>
        {messages.map((msg, i) => (
          <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", flexDirection: msg.role === "user" ? "row-reverse" : "row" }}>
            {/* Avatar */}
            <div style={{
              width: 30, height: 30, borderRadius: "50%", flex: "0 0 30px",
              background: msg.role === "user" ? "linear-gradient(135deg,#6d28d9,#10b981)" : "rgba(139,92,246,0.2)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 14, color: "#fff", fontWeight: 700,
            }}>
              {msg.role === "user" ? "U" : "🤖"}
            </div>

            {/* Bubble */}
            <div style={{
              maxWidth: "70%", padding: "10px 14px", borderRadius: 12,
              background: msg.role === "user" ? "rgba(109,40,217,0.2)" : "var(--surface)",
              border: `1px solid ${msg.role === "user" ? "rgba(139,92,246,0.3)" : "var(--border)"}`,
              fontSize: 13, lineHeight: 1.65, color: "var(--text)", whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}>
              {msg.content || (streaming && i === messages.length - 1 ? (
                <span>
                  <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" />
                </span>
              ) : "")}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      {messages.length <= 1 && (
        <div style={{ padding: "0 28px 12px", display: "flex", gap: 6, flexWrap: "wrap" }}>
          {SUGGESTIONS.map((s) => (
            <button key={s} className="btn btn-ghost btn-sm" style={{ fontSize: 11 }} onClick={() => { setInput(s); inputRef.current?.focus(); }}>
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div style={{ padding: "12px 28px 20px", borderTop: "1px solid var(--border)" }}>
        <div style={{ display: "flex", gap: 8 }}>
          <textarea
            ref={inputRef}
            className="input"
            style={{ flex: 1, resize: "none", minHeight: 44, maxHeight: 120 }}
            placeholder="Digite sua pergunta... (Enter para enviar, Shift+Enter para nova linha)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
            rows={1}
          />
          <button className="btn btn-primary" onClick={send} disabled={streaming || !input.trim()} style={{ alignSelf: "flex-end" }}>
            {streaming ? <span className="spinner spinner-sm" /> : "→"}
          </button>
        </div>
        <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 6, textAlign: "center" }}>
          Modelo: {MODEL_LABELS[model]} via OpenRouter
        </div>
      </div>
    </div>
  );
}
