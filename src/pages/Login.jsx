import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signIn } from "@/lib/supabase";
import { useToast } from "@/store/toastStore";

export default function Login() {
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [showPass, setShowPass] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email || !password) return toast.error("Preencha e-mail e senha.");
    setLoading(true);
    try {
      await signIn(email, password);
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.message === "Invalid login credentials"
        ? "E-mail ou senha incorretos."
        : err.message || "Erro ao entrar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
      background: "var(--bg)",
      backgroundImage: "radial-gradient(ellipse 60% 50% at 50% 60%, rgba(109,40,217,0.08) 0%, transparent 70%)",
    }}>
      <div className="slide-up" style={{ width: "100%", maxWidth: 380, padding: "0 20px" }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{
            width: 52, height: 52, borderRadius: 14,
            background: "linear-gradient(135deg,#6d28d9,#10b981)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 24, margin: "0 auto 14px",
            boxShadow: "0 0 32px rgba(109,40,217,0.35)",
          }}>⚡</div>
          <h1 style={{ fontSize: "1.4rem", marginBottom: 6 }}>
            Business<span className="grad">Plans AI</span>
          </h1>
          <p style={{ fontSize: 13 }}>Entre com sua conta BizAnalyticsAI</p>
        </div>

        {/* Form */}
        <div className="card" style={{ padding: "28px 24px" }}>
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="input-wrap">
              <label className="input-label">E-mail</label>
              <input
                className="input"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                autoFocus
              />
            </div>

            <div className="input-wrap">
              <label className="input-label">Senha</label>
              <div style={{ position: "relative" }}>
                <input
                  className="input"
                  type={showPass ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  style={{
                    position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                    background: "none", border: "none", color: "var(--text3)", cursor: "pointer", fontSize: 14,
                  }}
                >{showPass ? "🙈" : "👁"}</button>
              </div>
            </div>

            <button className="btn btn-primary btn-lg" type="submit" disabled={loading} style={{ marginTop: 4 }}>
              {loading ? <><span className="spinner spinner-sm" /> Entrando...</> : "Entrar"}
            </button>
          </form>
        </div>

        <p style={{ textAlign: "center", fontSize: 12, color: "var(--text3)", marginTop: 20 }}>
          Use as mesmas credenciais do{" "}
          <span
            style={{ color: "var(--primary)", cursor: "pointer" }}
            onClick={() => window.electronAPI?.openExternal("https://bizanalyticsai.com.br/login")}
          >
            BizAnalyticsAI
          </span>
        </p>
      </div>
    </div>
  );
}
