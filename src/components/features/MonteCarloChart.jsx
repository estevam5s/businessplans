import { useMemo } from "react";
import { buildHistogram } from "@/lib/montecarlo";
import { formatCurrency } from "@/lib/calculations";

const W = 540, H = 200, PX = 10, PY = 12, PB = 24;

export function MonteCarloChart({ results, p10, p50, p90 }) {
  const { bins, min, max } = useMemo(() => buildHistogram(results, 50), [results]);

  const maxCount = Math.max(...bins.map((b) => b.count));
  const plotW = W - PX * 2;
  const plotH = H - PY - PB;

  function xPos(val) {
    return PX + ((val - min) / (max - min || 1)) * plotW;
  }
  function barH(count) {
    return (count / maxCount) * plotH;
  }

  const zeroX = xPos(0);
  const p10x  = xPos(p10);
  const p50x  = xPos(p50);
  const p90x  = xPos(p90);

  return (
    <div style={{ overflowX: "auto" }}>
      <svg width={W} height={H} style={{ display: "block" }}>
        {/* Bars */}
        {bins.map((bin, i) => {
          const x  = PX + (i / bins.length) * plotW;
          const bw = plotW / bins.length - 1;
          const bh = barH(bin.count);
          const y  = PY + plotH - bh;
          const negative = bin.max <= 0;
          const fill     = negative
            ? "rgba(239,68,68,0.55)"
            : bin.min >= p90
            ? "rgba(16,185,129,0.65)"
            : bin.min >= p50
            ? "rgba(139,92,246,0.55)"
            : "rgba(139,92,246,0.35)";

          return <rect key={i} x={x} y={y} width={Math.max(1, bw)} height={bh} fill={fill} rx={1} />;
        })}

        {/* Zero line */}
        {min < 0 && max > 0 && (
          <line x1={zeroX} y1={PY} x2={zeroX} y2={H - PB} stroke="rgba(239,68,68,0.5)" strokeWidth={1.5} strokeDasharray="4,3" />
        )}

        {/* P10 */}
        <line x1={p10x} y1={PY} x2={p10x} y2={H - PB} stroke="#f87171" strokeWidth={1.5} strokeDasharray="3,3" />
        <text x={p10x} y={PY + 10} textAnchor="middle" fontSize={8} fill="#f87171">P10</text>

        {/* P50 */}
        <line x1={p50x} y1={PY} x2={p50x} y2={H - PB} stroke="#a78bfa" strokeWidth={2} />
        <text x={p50x} y={PY + 10} textAnchor="middle" fontSize={8} fill="#a78bfa">P50</text>

        {/* P90 */}
        <line x1={p90x} y1={PY} x2={p90x} y2={H - PB} stroke="#34d399" strokeWidth={1.5} strokeDasharray="3,3" />
        <text x={p90x} y={PY + 10} textAnchor="middle" fontSize={8} fill="#34d399">P90</text>

        {/* X labels */}
        <text x={PX}   y={H - 6} fontSize={8} fill="#475569">{formatCurrency(min)}</text>
        <text x={W - PX} y={H - 6} fontSize={8} fill="#475569" textAnchor="end">{formatCurrency(max)}</text>
        <text x={W / 2} y={H - 6} fontSize={8} fill="#94a3b8" textAnchor="middle">Resultado acumulado ({(results.length / 1000).toFixed(0)}k simulações)</text>
      </svg>
    </div>
  );
}

// ── Paths chart (spaghetti) ────────────────────────────────────────────────────
export function MonteCarloPathsChart({ paths, months }) {
  if (!paths?.length) return null;

  const allValues = paths.flatMap((p) => p.map((pt) => pt.value));
  const minV = Math.min(...allValues);
  const maxV = Math.max(...allValues);
  const range = maxV - minV || 1;

  const PW = 520, PH = 180, PPX = 8, PPY = 8, PPB = 20;
  const pw = PW - PPX * 2;
  const ph = PH - PPY - PPB;

  function x(m)   { return PPX + (m / months) * pw; }
  function y(val) { return PPY + ph - ((val - minV) / range) * ph; }

  const zeroY = y(0);

  return (
    <svg width={PW} height={PH} style={{ display: "block" }}>
      {/* Zero line */}
      {minV < 0 && maxV > 0 && (
        <line x1={PPX} y1={zeroY} x2={PW - PPX} y2={zeroY} stroke="rgba(239,68,68,0.3)" strokeWidth={1} />
      )}

      {/* Paths */}
      {paths.map((path, pi) => {
        const d = path.map((pt, i) => `${i === 0 ? "M" : "L"}${x(pt.month)},${y(pt.value)}`).join(" ");
        const lastVal = path[path.length - 1].value;
        const color   = lastVal >= 0 ? "rgba(139,92,246,0.25)" : "rgba(239,68,68,0.2)";
        return <path key={pi} d={d} fill="none" stroke={color} strokeWidth={1} />;
      })}

      {/* Labels */}
      <text x={PPX} y={PH - 4} fontSize={8} fill="#475569">Mês 0</text>
      <text x={PW - PPX} y={PH - 4} fontSize={8} fill="#475569" textAnchor="end">Mês {months}</text>
      <text x={PW / 2} y={PH - 4} fontSize={8} fill="#94a3b8" textAnchor="middle">Trajetórias de caixa simuladas</text>
    </svg>
  );
}
