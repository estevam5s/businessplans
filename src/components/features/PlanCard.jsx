import { useNavigate } from "react-router-dom";
import { ScoreRing } from "./ScoreRing";

const STATUS_BADGE = {
  draft:     { label: "Rascunho",  cls: "badge-slate" },
  active:    { label: "Ativo",     cls: "badge-green" },
  completed: { label: "Concluído", cls: "badge-blue"  },
  archived:  { label: "Arquivado", cls: "badge-amber" },
};

export function PlanCard({ plan, onDelete }) {
  const navigate = useNavigate();
  const badge = STATUS_BADGE[plan.status] || STATUS_BADGE.draft;
  const date  = new Date(plan.created_at).toLocaleDateString("pt-BR");

  return (
    <div
      className="card card-hover"
      style={{ display: "flex", flexDirection: "column", gap: 12, cursor: "pointer" }}
      onClick={() => navigate(`/plans/${plan.id}`)}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ flex: 1, overflow: "hidden", marginRight: 12 }}>
          <h3 style={{ fontSize: ".95rem", marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {plan.title || "Sem título"}
          </h3>
          <p style={{ fontSize: 12, color: "var(--text3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {plan.segment || "Segmento não definido"}
          </p>
        </div>
        <ScoreRing score={plan.viability_score ?? 0} size={54} />
      </div>

      <p style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
        {plan.description || "Sem descrição"}
      </p>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 4 }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <span className={`badge ${badge.cls}`}>{badge.label}</span>
          {plan.business_type && <span className="badge badge-purple">{plan.business_type}</span>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 11, color: "var(--text3)" }}>{date}</span>
          {onDelete && (
            <button
              className="btn btn-danger btn-sm"
              style={{ padding: "3px 8px", fontSize: 11 }}
              onClick={(e) => { e.stopPropagation(); onDelete(plan.id); }}
            >
              🗑
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
