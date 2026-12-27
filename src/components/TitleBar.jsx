import { useEffect, useState } from "react";

export function TitleBar({ title = "BusinessPlans AI" }) {
  const [platform, setPlatform] = useState("win32");

  useEffect(() => {
    window.electronAPI?.getPlatform().then(setPlatform);
  }, []);

  // On macOS, native traffic lights are shown via hiddenInset; only show title
  if (platform === "darwin") {
    return (
      <div className="titlebar" style={{ justifyContent: "center", paddingLeft: 80 }}>
        <span className="titlebar-title" style={{ position: "static", transform: "none", fontSize: 13, color: "var(--text2)" }}>
          {title}
        </span>
      </div>
    );
  }

  return (
    <div className="titlebar">
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{
          width: 22, height: 22, borderRadius: 5,
          background: "linear-gradient(135deg,#6d28d9,#10b981)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 11,
        }}>⚡</div>
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)" }}>{title}</span>
      </div>

      <div className="titlebar-controls">
        <button className="tb-btn tb-btn-min" onClick={() => window.electronAPI?.minimize()} title="Minimizar">—</button>
        <button className="tb-btn tb-btn-max" onClick={() => window.electronAPI?.maximize()} title="Maximizar">□</button>
        <button className="tb-btn tb-btn-close" onClick={() => window.electronAPI?.close()} title="Fechar">✕</button>
      </div>
    </div>
  );
}
