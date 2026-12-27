const BASE_URL = import.meta.env.VITE_OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1";
const API_KEY  = import.meta.env.VITE_OPENROUTER_API_KEY;

export const MODELS = {
  default:  import.meta.env.VITE_MODEL_DEFAULT  || "anthropic/claude-3.5-sonnet",
  fast:     import.meta.env.VITE_MODEL_FAST     || "openai/gpt-4o-mini",
  creative: import.meta.env.VITE_MODEL_CREATIVE || "google/gemini-pro",
};

export const MODEL_LABELS = {
  [MODELS.default]:  "Claude 3.5 Sonnet",
  [MODELS.fast]:     "GPT-4o Mini",
  [MODELS.creative]: "Gemini Pro",
};

// ── Core completion ───────────────────────────────────────────────────────────
export async function complete({ messages, model = MODELS.default, temperature = 0.7, maxTokens = 2048 }) {
  if (!API_KEY) throw new Error("VITE_OPENROUTER_API_KEY não configurada no .env");

  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Authorization":  `Bearer ${API_KEY}`,
      "Content-Type":   "application/json",
      "HTTP-Referer":   "https://bizanalyticsai.com.br",
      "X-Title":        "BizAnalyticsAI Desktop",
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `OpenRouter error: ${res.status}`);
  }

  const json = await res.json();
  return json.choices?.[0]?.message?.content ?? "";
}

// ── Streaming completion ──────────────────────────────────────────────────────
export async function* stream({ messages, model = MODELS.default, temperature = 0.7 }) {
  if (!API_KEY) throw new Error("VITE_OPENROUTER_API_KEY não configurada no .env");

  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${API_KEY}`,
      "Content-Type":  "application/json",
      "HTTP-Referer":  "https://bizanalyticsai.com.br",
      "X-Title":       "BizAnalyticsAI Desktop",
    },
    body: JSON.stringify({ model, messages, temperature, stream: true }),
  });

  if (!res.ok) throw new Error(`OpenRouter stream error: ${res.status}`);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();

    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const raw = line.slice(6).trim();
      if (raw === "[DONE]") return;
      try {
        const chunk = JSON.parse(raw);
        const delta = chunk.choices?.[0]?.delta?.content;
        if (delta) yield delta;
      } catch { /* ignore parse errors */ }
    }
  }
}

// ── Business plan prompts ─────────────────────────────────────────────────────
export async function generateMissionVision({ businessName, segment, keywords, model }) {
  return complete({
    model,
    messages: [{
      role: "system",
      content: "Você é um especialista em estratégia empresarial. Responda sempre em português, de forma concisa e profissional.",
    }, {
      role: "user",
      content: `Crie a Missão, Visão e Valores para a empresa "${businessName}" no segmento "${segment}". Palavras-chave: ${keywords.join(", ")}. Formato JSON: { "missao": "...", "visao": "...", "valores": ["...", "..."] }`,
    }],
  });
}

export async function generateProductDescription({ productName, category, keywords, model }) {
  return complete({
    model,
    messages: [{
      role: "system",
      content: "Você é um especialista em marketing e produto. Responda em português, de forma atrativa e objetiva.",
    }, {
      role: "user",
      content: `Escreva uma descrição persuasiva para o produto/serviço "${productName}" na categoria "${category}". Palavras-chave: ${keywords.join(", ")}. Máximo 150 palavras.`,
    }],
  });
}

export async function generateSuggestions({ businessIdea, segment, model }) {
  return complete({
    model,
    messages: [{
      role: "system",
      content: "Você é um consultor de negócios experiente. Responda em português. Use JSON válido.",
    }, {
      role: "user",
      content: `Para o negócio "${businessIdea}" no segmento "${segment}", sugira: público-alvo, proposta de valor, diferenciais, principais riscos e 3 cases de sucesso similares. Formato JSON: { "publicoAlvo": "...", "propostaValor": "...", "diferenciais": ["...", "..."], "riscos": ["...", "..."], "cases": [{"nome": "...", "descricao": "..."}] }`,
    }],
  });
}

export async function generateMarketAnalysis({ businessName, segment, region, model }) {
  return complete({
    model,
    messages: [{
      role: "system",
      content: "Você é um analista de mercado sênior. Responda em português com estimativas embasadas. Use JSON válido.",
    }, {
      role: "user",
      content: `Faça uma análise de mercado para "${businessName}" no segmento "${segment}" na região "${region}". Estime TAM, SAM, SOM e principais concorrentes. Formato JSON: { "tam": "...", "sam": "...", "som": "...", "concorrentes": [{"nome":"...","share":"..."}], "tendencias": ["...", "..."] }`,
    }],
  });
}
