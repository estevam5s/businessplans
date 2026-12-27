import { useState } from "react";
import { useAuth } from "@/store/authStore";
import { updateProfile } from "@/lib/supabase";
import { useToast } from "@/store/toastStore";
import { MODELS, MODEL_LABELS } from "@/lib/openrouter";

export default function Settings() {
  const { user, profile } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState(0);
  const [saving, setSaving] = useState(false);

  // Profile
  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [company,  setCompany]  = useState(profile?.company || "");
  const [bio,      setBio]      = useState(profile?.bio || "");

  // Preferences
  const [defaultModel, setDefaultModel] = useState(MODELS.default);

  async function saveProfile() {
    setSaving(true);
    try {
      await updateProfile(user.id, { full_name: fullName, company, bio });
      toast.success("Perfil atualizado!");
    } catch {
      toast.error("Erro ao salvar perfil.");
    } finally {
      setSaving(false);
    }
  }

  const apiKey  = import.meta.env.VITE_OPENROUTER_API_KEY || "";
  const supaUrl = import.meta.env.VITE_SUPABASE_URL || "";

  return (
    <>
      <div className="page-header">
        <h2>⚙️ Configurações</h2>
        <p style={{ fontSize: 13, marginBottom: 16 }}>Gerencie seu perfil, preferências e integrações.</p>
        <div style={{ display: "flex", gap: 6 }}>
          {["Perfil", "Preferências", "Integrações", "Sobre"].map((t, i) => (
            <button key={t} className={`btn btn-sm ${tab === i ? "btn-primary" : "btn-ghost"}`} onClick={() => setTab(i)}>{t}</button>
          ))}
        </div>
      </div>

      <div className="page-content fade-in">
        {/* Perfil */}
        {tab === 0 && (
          <div style={{ maxWidth: 480 }}>
            <div className="card">
              {/* Avatar */}
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 20 }}>
                <div style={{
                  width: 60, height: 60, borderRadius: "50%",
                  background: "linear-gradient(135deg,#6d28d9,#10b981)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 22, fontWeight: 700, color: "#fff",
                }}>
                  {(fullName || user?.email || "U")[0]?.toUpperCase()}
                </div>
                <div>
                  <h3 style={{ fontSize: "1rem", marginBottom: 3 }}>{fullName || "Usuário"}</h3>
                  <p style={{ fontSize: 12 }}>{user?.email}</p>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div className="input-wrap">
                  <label className="input-label">Nome completo</label>
                  <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Seu nome" />
                </div>
                <div className="input-wrap">
                  <label className="input-label">Empresa / Negócio</label>
                  <input className="input" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Nome da sua empresa" />
                </div>
                <div className="input-wrap">
                  <label className="input-label">Bio</label>
                  <textarea className="input" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Breve descrição sobre você..." />
                </div>
                <button className="btn btn-primary" onClick={saveProfile} disabled={saving}>
                  {saving ? <><span className="spinner spinner-sm" /> Salvando...</> : "Salvar perfil"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Preferências */}
        {tab === 1 && (
          <div style={{ maxWidth: 480 }}>
            <div className="card">
              <h3 style={{ marginBottom: 16, fontSize: ".9rem" }}>Modelo de IA padrão</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {Object.entries(MODEL_LABELS).map(([id, name]) => (
                  <label key={id} style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", padding: "10px 14px", borderRadius: 8, background: defaultModel === id ? "rgba(139,92,246,0.1)" : "transparent", border: `1px solid ${defaultModel === id ? "var(--border2)" : "var(--border)"}`, transition: "all .15s" }}>
                    <input type="radio" name="model" value={id} checked={defaultModel === id} onChange={() => setDefaultModel(id)} style={{ accentColor: "var(--primary)" }} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#fff" }}>{name}</div>
                      <div style={{ fontSize: 11, color: "var(--text3)" }}>{id}</div>
                    </div>
                  </label>
                ))}
              </div>
              <p style={{ fontSize: 12, color: "var(--text3)", marginTop: 12 }}>
                Preferência salva localmente. Pode ser alterada individualmente em cada geração.
              </p>
            </div>
          </div>
        )}

        {/* Integrações */}
        {tab === 2 && (
          <div style={{ maxWidth: 540 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="card">
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <div style={{ fontSize: 20 }}>🔑</div>
                  <h3 style={{ fontSize: ".9rem" }}>OpenRouter API</h3>
                  <span className={`badge ${apiKey ? "badge-green" : "badge-red"}`}>{apiKey ? "✓ Configurado" : "✕ Não configurado"}</span>
                </div>
                <p style={{ fontSize: 12, color: "var(--text2)", marginBottom: 10 }}>
                  Chave: <code style={{ background: "var(--surface2)", padding: "2px 6px", borderRadius: 4, fontSize: 11 }}>
                    {apiKey ? apiKey.slice(0, 12) + "•".repeat(20) : "Não definida"}
                  </code>
                </p>
                <p style={{ fontSize: 12, color: "var(--text3)" }}>
                  Para alterar, edite o arquivo <code>.env</code> na raiz do aplicativo e reinicie.
                </p>
              </div>
              <div className="card">
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <div style={{ fontSize: 20 }}>🗄️</div>
                  <h3 style={{ fontSize: ".9rem" }}>Supabase</h3>
                  <span className={`badge ${supaUrl ? "badge-green" : "badge-red"}`}>{supaUrl ? "✓ Conectado" : "✕ Desconectado"}</span>
                </div>
                <p style={{ fontSize: 12, color: "var(--text2)" }}>
                  Projeto: <code style={{ background: "var(--surface2)", padding: "2px 6px", borderRadius: 4, fontSize: 11 }}>
                    {supaUrl.replace("https://", "").split(".")[0] || "—"}
                  </code>
                </p>
                <p style={{ fontSize: 12, color: "var(--text3)", marginTop: 6 }}>Mesmo banco de dados do BizAnalyticsAI web.</p>
              </div>
            </div>
          </div>
        )}

        {/* Sobre */}
        {tab === 3 && (
          <div style={{ maxWidth: 460 }}>
            <div className="card" style={{ textAlign: "center", padding: "40px 20px" }}>
              <div style={{ width: 70, height: 70, borderRadius: 18, background: "linear-gradient(135deg,#6d28d9,#10b981)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, margin: "0 auto 16px", boxShadow: "0 0 40px rgba(109,40,217,0.3)" }}>⚡</div>
              <h2 style={{ marginBottom: 6 }}>BusinessPlans AI</h2>
              <p style={{ fontSize: 13, marginBottom: 4 }}>Versão 1.1.0</p>
              <p style={{ fontSize: 13 }}>by BizAnalyticsAI — Florianópolis, SC</p>
              <hr className="divider" />
              <p style={{ fontSize: 12, color: "var(--text3)", lineHeight: 1.7 }}>
                Software desktop para criação e análise de planos de negócios com Inteligência Artificial.<br />
                Integrado ao BizAnalyticsAI — a plataforma SaaS completa para empreendedores.
              </p>
              <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 16 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => window.electronAPI?.openExternal("https://bizanalyticsai.com.br")}>
                  🌐 Site
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => window.electronAPI?.openExternal("https://openrouter.ai")}>
                  🤖 OpenRouter
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
