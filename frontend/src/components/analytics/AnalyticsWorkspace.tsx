import type {
  AgentExecutionLogEntry,
  MarketingCampaign,
  SavedComplaint,
  SavedLead,
  SavedPost,
} from "../../types/api";

interface AnalyticsWorkspaceProps {
  posts: SavedPost[];
  leads: SavedLead[];
  complaints: SavedComplaint[];
  campaigns: MarketingCampaign[];
  executionLog: AgentExecutionLogEntry[];
}

export function AnalyticsWorkspace({
  posts,
  leads,
  complaints,
  campaigns,
  executionLog,
}: AnalyticsWorkspaceProps) {
  const platformCounts: Record<string, number> = {};
  for (const p of posts) {
    const k = (p.platform || "other").toLowerCase();
    platformCounts[k] = (platformCounts[k] || 0) + 1;
  }
  const platformEntries = Object.entries(platformCounts).sort((a, b) => b[1] - a[1]);
  const maxPlatform = platformEntries[0]?.[1] || 1;

  const stageCounts: Record<string, number> = {};
  for (const l of leads) {
    const s = (l.stage || "awareness").toLowerCase();
    stageCounts[s] = (stageCounts[s] || 0) + 1;
  }
  const stageEntries = Object.entries(stageCounts).sort((a, b) => b[1] - a[1]);
  const maxStage = stageEntries[0]?.[1] || 1;

  const resolvedCount = complaints.filter((c) => c.resolved).length;
  const openCount = complaints.length - resolvedCount;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="workspace-grid-3">
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Content by Platform</h2>
            <span className="panel-meta">{posts.length} posts</span>
          </div>
          {platformEntries.length === 0 ? (
            <div className="empty-state">No saved posts yet.</div>
          ) : (
            <div className="kv-list">
              {platformEntries.map(([plat, count]) => (
                <div key={plat} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, fontFamily: "var(--font-mono)" }}>
                    <span>{plat.toUpperCase()}</span>
                    <span>{count}</span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${Math.round((count / maxPlatform) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Funnel Stage Distribution</h2>
            <span className="panel-meta">{leads.length} leads</span>
          </div>
          {stageEntries.length === 0 ? (
            <div className="empty-state">No leads recorded yet.</div>
          ) : (
            <div className="kv-list">
              {stageEntries.map(([stage, count]) => (
                <div key={stage} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, fontFamily: "var(--font-mono)" }}>
                    <span>{stage.toUpperCase()}</span>
                    <span>{count}</span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${Math.round((count / maxStage) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Complaints & Campaigns</h2>
            <span className="panel-meta">LOCAL RECORDS</span>
          </div>
          <div className="kv-list">
            <div className="kv-row">
              <span className="kv-key">OPEN COMPLAINTS</span>
              <span className="kv-val">{openCount}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">RESOLVED COMPLAINTS</span>
              <span className="kv-val">{resolvedCount}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">SAVED CAMPAIGNS</span>
              <span className="kv-val">{campaigns.length}</span>
            </div>
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Session Agent Execution Timeline</h2>
          <span className="panel-meta">{executionLog.length} events</span>
        </div>
        {executionLog.length === 0 ? (
          <div className="empty-state">No agent executions recorded in this session yet.</div>
        ) : (
          <div className="kv-list">
            {executionLog.map((item) => (
              <div className="kv-row" key={item.id}>
                <span className="kv-key">
                  {item.agentName} ({item.intent}) — {item.operation}
                </span>
                <span
                  className="kv-val"
                  style={{ color: item.status === "completed" ? "var(--cyan-primary)" : "var(--danger-accent)" }}
                >
                  {item.status.toUpperCase()} · {new Date(item.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
