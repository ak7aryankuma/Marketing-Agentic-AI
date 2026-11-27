import type { AgentActivity, NavTab, SystemStatus } from "../../types/api";

interface TopHeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  status: SystemStatus | null;
  backendError: string | null;
  activity: AgentActivity;
  selectedModel: string;
  onOpenSettings: () => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: "command", label: "Command Center" },
  { id: "agents", label: "Agents" },
  { id: "studio", label: "Content Studio" },
  { id: "research", label: "Audience Research" },
  { id: "campaigns", label: "Campaigns" },
  { id: "analytics", label: "Analytics" },
];

export function TopHeader({
  activeTab,
  onSelectTab,
  status,
  backendError,
  activity,
  selectedModel,
  onOpenSettings,
}: TopHeaderProps) {
  const backendOk = Boolean(status && !backendError);
  const geminiOk = Boolean(status?.gemini.configured);
  const activeModel = selectedModel || status?.gemini.model || "gemini-2.5-flash";

  const activityDotClass =
    activity.state === "processing"
      ? "busy"
      : activity.state === "failed"
        ? "err"
        : "ok";

  return (
    <header className="top-header">
      <div className="brand-cluster">
        <div className="brand-mark">MA</div>
        <div>
          <div className="brand-title">Marketing Agentic AI</div>
          <div className="brand-sub">STANDALONE INTELLIGENCE COMMAND CENTER</div>
        </div>
      </div>

      <nav className="nav-tabs" aria-label="Primary Navigation">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-tab ${activeTab === item.id ? "active" : ""}`}
            onClick={() => onSelectTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="header-telemetry">
        <div className="status-pill" title={backendError || "Backend API Status"}>
          <span className={`status-dot ${backendOk ? "ok" : "err"}`} />
          <span>SYS: {backendOk ? "ONLINE" : "OFFLINE"}</span>
        </div>

        <div className="status-pill" title="Gemini Model Configuration">
          <span className={`status-dot ${geminiOk ? "ok" : "warn"}`} />
          <span>
            GEMINI: {activeModel} ({geminiOk ? "KEY READY" : "NO KEY"})
          </span>
        </div>

        <div className="status-pill" title={activity.operation}>
          <span className={`status-dot ${activityDotClass}`} />
          <span>
            {activity.state === "idle"
              ? "AGENT: IDLE"
              : `${activity.agentName.toUpperCase()}: ${activity.state.toUpperCase()}`}
          </span>
        </div>

        <button type="button" className="btn" onClick={onOpenSettings}>
          Settings
        </button>
      </div>
    </header>
  );
}
