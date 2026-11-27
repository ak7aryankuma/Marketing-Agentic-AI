import { useState } from "react";
import type {
  AgentActivity,
  AgentExecutionLogEntry,
  AudiencePersona,
  MarketingCampaign,
  SavedPost,
  SystemStatus,
} from "../../types/api";
import { NeuralSphere } from "../visualization/NeuralSphere";
import { AgentStatusPanel } from "./sim/AgentStatusPanel";
import { AudienceIntelligencePanel } from "./sim/AudienceIntelligencePanel";
import { CampaignActivityPanel } from "./sim/CampaignActivityPanel";
import { ContentGenerationPanel } from "./sim/ContentGenerationPanel";
import { useLiveSimulations } from "./sim/useLiveSimulations";

interface CommandCenterProps {
  status: SystemStatus | null;
  backendError: string | null;
  activity: AgentActivity;
  executionLog: AgentExecutionLogEntry[];
  campaigns: MarketingCampaign[];
  posts: SavedPost[];
  personas: AudiencePersona[];
  onRunQuickPrompt: (prompt: string) => Promise<void>;
  onNavigate: (tab: "agents" | "studio" | "research" | "campaigns" | "analytics") => void;
}

export function CommandCenter({
  status,
  backendError,
  activity,
  executionLog,
  campaigns,
  posts,
  personas,
  onRunQuickPrompt,
  onNavigate,
}: CommandCenterProps) {
  const [quickPrompt, setQuickPrompt] = useState("");
  const [quickReply, setQuickReply] = useState<string | null>(null);
  const {
    agentSim,
    campaignSim,
    contentJobs,
    typedText,
    audienceMessage,
    segmentBars,
  } = useLiveSimulations();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim() || activity.state === "processing") return;
    setQuickReply(null);
    await onRunQuickPrompt(quickPrompt.trim());
    setQuickPrompt("");
  };

  // Compute real platform distribution from saved posts
  const platformCounts: Record<string, number> = {};
  for (const p of posts) {
    const key = (p.platform || "other").toLowerCase();
    platformCounts[key] = (platformCounts[key] || 0) + 1;
  }
  const platformEntries = Object.entries(platformCounts).sort((a, b) => b[1] - a[1]);
  const maxPlatformCount = platformEntries[0]?.[1] || 1;

  const counts = status?.storage.counts;
  const totalRecords = counts
    ? counts.posts + counts.emails + counts.campaigns + counts.personas + counts.leads + counts.complaints
    : 0;

  return (
    <div className="command-root">
      <div className="command-layout">
        {/* Centerpiece 3D Neural Sphere */}
        <section className="sphere-stage" aria-label="Central Intelligence Visualization">
          <div className="sphere-hud-top">
            <div>
              <div className="panel-title">NEURAL INTELLIGENCE ENGINE</div>
              <div className="panel-meta">
                ROTATION: ANTICLOCKWISE · STATE: {activity.state.toUpperCase()}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="panel-meta">
                ACTIVE NODE: {activity.agentName.toUpperCase()}
              </div>
              <div className="panel-meta" style={{ color: "var(--cyan-primary)" }}>
                {activity.operation}
              </div>
            </div>
          </div>

          <div className="sphere-canvas-wrap">
            <div className="sphere-tight-box">
              <NeuralSphere activity={activity} />
            </div>
          </div>

          {activity.state === "failed" && activity.error && (
            <div style={{ position: "relative", zIndex: 2, margin: "0 10px 4px" }}>
              <div className="error-banner">{activity.error}</div>
            </div>
          )}

          {quickReply && (
            <div style={{ position: "relative", zIndex: 2, margin: "0 10px 4px" }}>
              <div className="output-box" style={{ maxHeight: 80 }}>
                {quickReply}
              </div>
            </div>
          )}

          <form className="sphere-hud-bottom" onSubmit={handleSubmit} style={{ pointerEvents: "auto" }}>
            <input
              type="text"
              className="input"
              style={{ flex: 1, minWidth: 220 }}
              placeholder="Dispatch command to LangGraph router (e.g., Draft a LinkedIn post for Q3 launch)..."
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={activity.state === "processing" || !quickPrompt.trim()}
            >
              {activity.state === "processing" ? "Processing..." : "Execute"}
            </button>
          </form>
        </section>

        {/* Right-Side Narrow Operational Stack */}
        <aside className="right-rail" aria-label="Operational Telemetry">
          <AgentStatusPanel
            status={status}
            activity={activity}
            agentSim={agentSim}
            onOpen={() => onNavigate("agents")}
          />

          <CampaignActivityPanel
            campaigns={campaigns}
            campaignSim={campaignSim}
            onManage={() => onNavigate("campaigns")}
          />

          <ContentGenerationPanel
            savedPostsCount={counts?.posts}
            savedEmailsCount={counts?.emails}
            jobs={contentJobs}
            typedText={typedText}
            onOpenStudio={() => onNavigate("studio")}
          />

          <AudienceIntelligencePanel
            personasCount={personas.length}
            hasBusinessProfile={Boolean(counts?.has_business_profile)}
            audienceMessage={audienceMessage}
            segmentBars={segmentBars}
            onOpenResearch={() => onNavigate("research")}
          />

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">E. System Status</h3>
              <span className="panel-meta">{backendError ? "ERROR" : "LIVE"}</span>
            </div>
            <div className="kv-list">
              <div className="kv-row">
                <span className="kv-key">BACKEND API</span>
                <span className="kv-val">{backendError ? "UNAVAILABLE" : "CONNECTED"}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">GEMINI MODEL</span>
                <span className="kv-val">{status?.gemini.model || "—"}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">LOCAL STORAGE</span>
                <span className="kv-val">{status?.storage.backend.toUpperCase() || "—"}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Compact Analytics Panels */}
      <section className="bottom-analytics-grid" aria-label="Workspace Analytics">
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Agent Execution History</h3>
            <span className="panel-meta">{executionLog.length} runs</span>
          </div>
          {executionLog.length === 0 ? (
            <div className="empty-state">No executions in this session</div>
          ) : (
            <div className="kv-list">
              {executionLog.slice(0, 4).map((entry) => (
                <div className="kv-row" key={entry.id}>
                  <span className="kv-key">{entry.agentName}</span>
                  <span
                    className="kv-val"
                    style={{ color: entry.status === "completed" ? "var(--cyan-primary)" : "var(--danger-accent)" }}
                  >
                    {entry.status.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Content by Platform</h3>
            <span className="panel-meta">{posts.length} total</span>
          </div>
          {platformEntries.length === 0 ? (
            <div className="empty-state">No generated posts stored</div>
          ) : (
            <div className="kv-list">
              {platformEntries.slice(0, 4).map(([platform, count]) => (
                <div key={platform} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, fontFamily: "var(--font-mono)" }}>
                    <span style={{ color: "var(--text-secondary)" }}>{platform.toUpperCase()}</span>
                    <span>{count}</span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${Math.round((count / maxPlatformCount) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Audience & Funnel</h3>
            <span className="panel-meta">LOCAL DATA</span>
          </div>
          <div className="kv-list">
            <div className="kv-row">
              <span className="kv-key">PERSONAS</span>
              <span className="kv-val">{counts ? counts.personas : "—"}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">CRM CONTACTS</span>
              <span className="kv-val">{counts ? counts.crm_segments : "—"}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">FUNNEL LEADS</span>
              <span className="kv-val">{counts ? counts.leads : "—"}</span>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Workspace Inventory</h3>
            <span className="panel-meta">{totalRecords} records</span>
          </div>
          <div className="kv-list">
            <div className="kv-row">
              <span className="kv-key">CAMPAIGNS</span>
              <span className="kv-val">{counts ? counts.campaigns : "—"}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">COMPLAINTS</span>
              <span className="kv-val">{counts ? counts.complaints : "—"}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">AUTO-PUBLISH</span>
              <span className="kv-val" style={{ color: "var(--amber-accent)" }}>DISABLED</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
