import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/store/authStore";
import { signOut } from "@/lib/supabase";
import { useToast } from "@/store/toastStore";

const NAV = [
  {
    section: "Principal",
    items: [
      { to: "/dashboard",  icon: "🏠", label: "Dashboard" },
      { to: "/plans",      icon: "📋", label: "Meus Planos" },
      { to: "/new-plan",   icon: "✨", label: "Novo Plano" },
    ],
  },
  {
    section: "Análise",
    items: [
      { to: "/viability",   icon: "📊", label: "Viabilidade" },
      { to: "/market",      icon: "🌍", label: "Mercado" },
      { to: "/financial",   icon: "💰", label: "Financeiro" },
      { to: "/predictive",  icon: "🔮", label: "Análise Preditiva" },
    ],
  },
  {
    section: "Inteligência",
    items: [
      { to: "/ai-chat",    icon: "🤖", label: "Chat IA" },
      { to: "/suggestions",icon: "💡", label: "Sugestões IA" },
    ],
  },
  {
    section: "Gestão",
    items: [
      { to: "/export",     icon: "📤", label: "Exportar" },
      { to: "/settings",   icon: "⚙️", label: "Configurações" },
    ],
  },
];

export function Sidebar() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const initials = (profile?.full_name || user?.email || "U")
    .split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  async function handleSignOut() {
    try {
      await signOut();
      navigate("/login");
    } catch {
      toast.error("Erro ao sair. Tente novamente.");
    }
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">⚡</div>
        <div className="sidebar-logo-name">BusinessPlans</div>
        <div className="sidebar-logo-sub">AI — Desktop</div>
      </div>

      <nav className="sidebar-nav scrollable">
        {NAV.map((group) => (
          <div key={group.section}>
            <div className="nav-section-label">{group.section}</div>
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
              >
                <span className="nav-item-icon">{item.icon}</span>
                {item.label}
                {item.badge && <span className="nav-badge">{item.badge}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-card" onClick={handleSignOut} title="Clique para sair">
          <div className="user-avatar">{initials}</div>
          <div style={{ overflow: "hidden" }}>
            <div className="user-name" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {profile?.full_name || "Usuário"}
            </div>
            <div className="user-email" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {user?.email}
            </div>
          </div>
          <span style={{ marginLeft: "auto", color: "var(--text3)", fontSize: 13 }}>↩</span>
        </div>
      </div>
    </aside>
  );
}
