import type { AgentActivity, SystemStatus } from "../../../types/api";
import type { SimAgentState } from "./useLiveSimulations";
import "./simPanels.css";

interface AgentStatusPanelProps {
  status: SystemStatus | null;
  activity: AgentActivity;
  agentSim: Record<string, SimAgentState>;
  onOpen: () => void;
}

export function AgentStatusPanel({ status, activity, agentSim, onOpen }: AgentStatusPanelProps) {
  const agents = status?.agents || [];

  return (
    <div className="panel">
      <div className="panel-header">
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <h3 className="panel-title">A. Agent Status</h3>
          <span className="sim-badge">SIM</span>
        </div>
        <button type="button" className="btn" onClick={onOpen}>
          Open
        </button>
      </div>

      {agents.length === 0 ? (
        <div className="empty-state">Backend status unavailable</div>
      ) : (
        <div className="kv-list">
          {agents.map((ag) => {
            const sim = agentSim[ag.id];
            const isRealActive = activity.state === "processing" && activity.agentId === ag.id;
            const isRealFailed = activity.state === "failed" && activity.agentId === ag.id;
            const dotClass = isRealFailed
              ? "sim-dot-failed"
              : isRealActive
                ? "sim-dot-running"
                : sim?.state === "running"
                  ? "sim-dot-running"
                  : sim?.state === "waiting"
                    ? "sim-dot-waiting"
                    : "sim-dot-idle";

            const statusLabel = isRealActive
              ? "ACTIVE"
              : !ag.available
                ? "NO KEY"
                : (sim?.state || "idle").toUpperCase();

            return (
              <div className="sim-row" key={ag.id}>
                <div className="sim-row-top">
                  <span className="sim-row-left">
                    <span className={`sim-dot ${dotClass}`} />
                    <span>{ag.name}</span>
                  </span>
                  <span style={{ color: ag.available ? "var(--cyan-primary)" : "var(--amber-accent)", fontSize: 9 }}>
                    {statusLabel} · {sim ? `${sim.durationSec}s · #${sim.completedCount}` : "—"}
                  </span>
                </div>
                {sim && (
                  <>
                    <div className="sim-row-sub">
                      {sim.message} ({sim.lastUpdated})
                    </div>
                    <div className="sim-bar-track">
                      <div className="sim-bar-fill" style={{ width: `${sim.progress}%` }} />
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
