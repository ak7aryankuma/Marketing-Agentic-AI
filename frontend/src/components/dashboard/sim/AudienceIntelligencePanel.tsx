import "./simPanels.css";

interface AudienceIntelligencePanelProps {
  personasCount: number;
  hasBusinessProfile: boolean;
  audienceMessage: string;
  segmentBars: Array<{ label: string; pct: number }>;
  onOpenResearch: () => void;
}

export function AudienceIntelligencePanel({
  personasCount,
  hasBusinessProfile,
  audienceMessage,
  segmentBars,
  onOpenResearch,
}: AudienceIntelligencePanelProps) {
  return (
    <div className="panel">
      <div className="panel-header">
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <h3 className="panel-title">D. Audience Intelligence</h3>
          <span className="sim-badge sim-badge-amber">DEMO</span>
        </div>
        <button type="button" className="btn" onClick={onOpenResearch}>
          Research
        </button>
      </div>

      <div className="kv-list">
        <div className="sim-radar-wrap">
          <svg className="sim-radar-svg" viewBox="0 0 54 54" aria-hidden="true">
            <circle cx="27" cy="27" r="24" fill="rgba(8,13,16,0.8)" stroke="#26383D" strokeWidth="1" />
            <circle cx="27" cy="27" r="16" fill="none" stroke="#26383D" strokeWidth="0.7" />
            <circle cx="27" cy="27" r="8" fill="none" stroke="#26383D" strokeWidth="0.7" />
            <line x1="27" y1="3" x2="27" y2="51" stroke="rgba(38,56,61,0.6)" strokeWidth="0.6" />
            <line x1="3" y1="27" x2="51" y2="27" stroke="rgba(38,56,61,0.6)" strokeWidth="0.6" />
            <g className="sim-radar-sweep">
              <path d="M27,27 L27,3 A24,24 0 0,1 48,15 Z" fill="rgba(120,232,224,0.18)" />
              <line x1="27" y1="27" x2="27" y2="3" stroke="#78E8E0" strokeWidth="1.2" />
            </g>
            <circle cx="36" cy="15" r="1.8" fill="#78E8E0" />
            <circle cx="17" cy="34" r="1.6" fill="#E5A94D" />
            <circle cx="38" cy="36" r="1.5" fill="#A78BFA" />
          </svg>

          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
            <div className="sim-row-sub" style={{ color: "var(--cyan-primary)" }}>
              {audienceMessage}
            </div>
            <div className="kv-row">
              <span className="kv-key">SAVED PERSONAS</span>
              <span className="kv-val">{personasCount}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">BRAND PROFILE</span>
              <span className="kv-val">{hasBusinessProfile ? "CONFIGURED" : "NOT SET"}</span>
            </div>
          </div>
        </div>

        {segmentBars.map((seg) => (
          <div key={seg.label} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, fontFamily: "var(--font-mono)" }}>
              <span style={{ color: "var(--text-secondary)" }}>{seg.label} (Demo)</span>
              <span>{seg.pct}%</span>
            </div>
            <div className="sim-bar-track">
              <div className="sim-bar-fill" style={{ width: `${seg.pct}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
