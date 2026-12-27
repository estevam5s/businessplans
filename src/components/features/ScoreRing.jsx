export function ScoreRing({ score = 0, size = 100 }) {
  const r     = (size / 2) - 8;
  const circ  = 2 * Math.PI * r;
  const fill  = ((score / 100) * circ).toFixed(2);
  const color = score >= 70 ? "#10b981" : score >= 45 ? "#f59e0b" : "#ef4444";

  return (
    <div className="score-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(139,92,246,0.15)" strokeWidth={8} />
        <circle
          cx={size/2} cy={size/2} r={r}
          fill="none" stroke={color} strokeWidth={8}
          strokeDasharray={`${fill} ${circ}`}
          strokeLinecap="round"
          style={{ transition: "stroke-dasharray .6s ease" }}
        />
      </svg>
      <div className="score-value" style={{ fontSize: size * 0.2, color }}>
        {score}
      </div>
    </div>
  );
}
