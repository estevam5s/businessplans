import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/store/authStore";
import { fetchPlans, deletePlan } from "@/lib/supabase";
import { PlanCard } from "@/components/features/PlanCard";
import { useToast } from "@/store/toastStore";

const FILTERS = ["Todos", "Rascunho", "Ativo", "Concluído", "Arquivado"];
const STATUS_MAP = { "Rascunho": "draft", "Ativo": "active", "Concluído": "completed", "Arquivado": "archived" };

export default function Plans() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [plans, setPlans]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState("");
  const [filter, setFilter]   = useState("Todos");
  const [sort, setSort]       = useState("newest");

  useEffect(() => {
    if (!user) return;
    fetchPlans(user.id).then(setPlans).catch(console.error).finally(() => setLoading(false));
  }, [user]);

  async function handleDelete(id) {
    if (!confirm("Excluir este plano permanentemente?")) return;
    try {
      await deletePlan(id);
      setPlans((prev) => prev.filter((p) => p.id !== id));
      toast.success("Plano excluído.");
    } catch {
      toast.error("Erro ao excluir.");
    }
  }

  const displayed = plans
    .filter((p) => {
      const matchSearch = p.title?.toLowerCase().includes(search.toLowerCase()) || p.segment?.toLowerCase().includes(search.toLowerCase());
      const matchFilter = filter === "Todos" || p.status === STATUS_MAP[filter];
      return matchSearch && matchFilter;
    })
    .sort((a, b) => {
      if (sort === "newest")  return new Date(b.created_at) - new Date(a.created_at);
      if (sort === "oldest")  return new Date(a.created_at) - new Date(b.created_at);
      if (sort === "score")   return (b.viability_score ?? 0) - (a.viability_score ?? 0);
      if (sort === "name")    return (a.title || "").localeCompare(b.title || "");
      return 0;
    });

  return (
    <>
      <div className="page-header">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
          <h2>Meus Planos</h2>
          <button className="btn btn-primary btn-sm" onClick={() => navigate("/new-plan")}>+ Novo Plano</button>
        </div>
        <p style={{ fontSize: 13, marginBottom: 16 }}>{plans.length} plano{plans.length !== 1 ? "s" : ""} no total</p>

        {/* Toolbar */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input
            className="input"
            style={{ flex: "1 1 200px", maxWidth: 280 }}
            placeholder="Buscar planos..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div style={{ display: "flex", gap: 6 }}>
            {FILTERS.map((f) => (
              <button
                key={f}
                className={`btn btn-sm ${filter === f ? "btn-primary" : "btn-ghost"}`}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
          <select className="input" style={{ width: 150 }} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="newest">Mais recentes</option>
            <option value="oldest">Mais antigos</option>
            <option value="score">Maior score</option>
            <option value="name">Nome A-Z</option>
          </select>
        </div>
      </div>

      <div className="page-content">
        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: 48 }}>
            <div className="spinner spinner-lg" />
          </div>
        ) : displayed.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-icon">🔍</div>
              <h3>Nenhum plano encontrado</h3>
              <p>{search || filter !== "Todos" ? "Tente ajustar os filtros." : "Crie seu primeiro plano de negócios."}</p>
              {!search && filter === "Todos" && (
                <button className="btn btn-primary" onClick={() => navigate("/new-plan")}>✨ Criar agora</button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid-3 fade-in">
            {displayed.map((plan) => (
              <PlanCard key={plan.id} plan={plan} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
