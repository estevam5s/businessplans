import { useMemo } from "react";
import { formatCurrency } from "@/lib/calculations";

export function BreakEvenChart({ fixedCosts, unitPrice, unitCost, breakEvenUnits }) {
  const points = useMemo(() => {
    const max = Math.max(breakEvenUnits * 2, 10);
    const step = Math.ceil(max / 10);
    return Array.from({ length: 11 }, (_, i) => {
      const units = i * step;
      return {
        units,
        revenue:    units * unitPrice,
        totalCost:  fixedCosts + units * unitCost,
      };
    });
  }, [fixedCosts, unitPrice, unitCost, breakEvenUnits]);

  const maxY = Math.max(...points.map((p) => Math.max(p.revenue, p.totalCost)));
  const W = 460, H = 220, PX = 52, PY = 16, PB = 28;
  const plotW = W - PX;
  const plotH = H - PY - PB;
  const maxX  = points[points.length - 1].units;

  const toX = (u)   => PX + (u / maxX) * plotW;
  const toY = (val) => PY + plotH - (val / maxY) * plotH;

  const revPath  = points.map((p, i) => `${i === 0 ? "M" : "L"}${toX(p.units)},${toY(p.revenue)}`).join(" ");
  const costPath = points.map((p, i) => `${i === 0 ? "M" : "L"}${toX(p.units)},${toY(p.totalCost)}`).join(" ");

  const bex = toX(breakEvenUnits);
  const bey = toY(breakEvenUnits * unitPrice);

  return (
    <div style={{ overflowX: "auto" }}>
      <svg width={W} height={H} style={{ display: "block" }}>
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = PY + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={PX} y1={y} x2={W} y2={y} stroke="rgba(139,92,246,0.1)" strokeWidth={1} />
              <text x={PX - 4} y={y + 4} textAnchor="end" fontSize={9} fill="#475569">
                {formatCurrency(maxY * t, "BRL").replace("R$\u00a0", "R$").slice(0, 8)}
              </text>
            </g>
          );
        })}

        {/* Revenue line */}
        <path d={revPath} fill="none" stroke="#10b981" strokeWidth={2} />
        {/* Cost line */}
        <path d={costPath} fill="none" stroke="#f87171" strokeWidth={2} strokeDasharray="5,3" />

        {/* Break-even point */}
        {isFinite(breakEvenUnits) && (
          <>
            <line x1={bex} y1={PY} x2={bex} y2={H - PB} stroke="rgba(167,139,250,0.5)" strokeWidth={1} strokeDasharray="4,3" />
            <circle cx={bex} cy={bey} r={5} fill="#8b5cf6" />
            <text x={bex + 6} y={bey - 6} fontSize={10} fill="#a78bfa">{breakEvenUnits} un.</text>
          </>
        )}

        {/* Legend */}
        <circle cx={PX + 8} cy={H - 8} r={4} fill="#10b981" />
        <text x={PX + 16} y={H - 4} fontSize={10} fill="#94a3b8">Receita</text>
        <line x1={PX + 70} y1={H - 8} x2={PX + 82} y2={H - 8} stroke="#f87171" strokeWidth={2} strokeDasharray="4,2" />
        <text x={PX + 86} y={H - 4} fontSize={10} fill="#94a3b8">Custo Total</text>
        <circle cx={PX + 152} cy={H - 8} r={4} fill="#8b5cf6" />
        <text x={PX + 160} y={H - 4} fontSize={10} fill="#94a3b8">Break-even</text>
      </svg>
    </div>
  );
}
