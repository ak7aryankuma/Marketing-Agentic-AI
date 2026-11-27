import { useCallback, useEffect, useState } from "react";
import { api } from "./api/client";
import { AgentsWorkspace } from "./components/agents/AgentsWorkspace";
import { AnalyticsWorkspace } from "./components/analytics/AnalyticsWorkspace";
import { CampaignsWorkspace } from "./components/campaigns/CampaignsWorkspace";
import { CommandCenter } from "./components/dashboard/CommandCenter";
import { SettingsModal } from "./components/layout/SettingsModal";
import { TopHeader } from "./components/layout/TopHeader";
import { AudienceResearchWorkspace } from "./components/research/AudienceResearchWorkspace";
import { ContentStudio } from "./components/studio/ContentStudio";
import type {
  AgentActivity,
  AgentExecutionLogEntry,
  AudiencePersona,
  BusinessProfile,
  MarketingCampaign,
  NavTab,
  SavedComplaint,
  SavedLead,
  SavedPost,
  SystemStatus,
} from "./types/api";

const IDLE_ACTIVITY: AgentActivity = {
  state: "idle",
  agentId: null,
  agentName: "Standby",
  operation: "Awaiting command",
  updatedAt: new Date().toISOString(),
};

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>("command");
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [activity, setActivity] = useState<AgentActivity>(IDLE_ACTIVITY);
  const [executionLog, setExecutionLog] = useState<AgentExecutionLogEntry[]>([]);

  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>([]);
  const [posts, setPosts] = useState<SavedPost[]>([]);
  const [personas, setPersonas] = useState<AudiencePersona[]>([]);
  const [leads, setLeads] = useState<SavedLead[]>([]);
  const [complaints, setComplaints] = useState<SavedComplaint[]>([]);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);

  const loadWorkspaceData = useCallback(async () => {
    try {
      const sys = await api.getStatus();
      setStatus(sys);
      setBackendError(null);
    } catch (err) {
      setBackendError(err instanceof Error ? err.message : "Backend unreachable");
      return;
    }

    const [campRes, postRes, persRes, leadRes, compRes, profRes] = await Promise.allSettled([
      api.listCampaigns(),
      api.listPosts(),
      api.getPersonas(),
      api.listLeads(),
      api.listComplaints(),
      api.getProfile(),
    ]);

    if (campRes.status === "fulfilled") setCampaigns(campRes.value);
    if (postRes.status === "fulfilled") setPosts(postRes.value);
    if (persRes.status === "fulfilled") setPersonas(persRes.value);
    if (leadRes.status === "fulfilled") setLeads(leadRes.value);
    if (compRes.status === "fulfilled") setComplaints(compRes.value);
    if (profRes.status === "fulfilled") setProfile(profRes.value);
  }, []);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  const handleLogExecution = useCallback(
    (agentName: string, intent: string, operation: string, ok: boolean) => {
      setExecutionLog((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          agentName,
          intent,
          operation,
          status: ok ? "completed" : "failed",
          timestamp: new Date().toISOString(),
        },
        ...prev.slice(0, 24),
      ]);
    },
    [],
  );

  const handleQuickPrompt = async (prompt: string) => {
    setActivity({
      state: "processing",
      agentId: "router",
      agentName: "LangGraph Router",
      operation: "Routing & executing turn...",
      updatedAt: new Date().toISOString(),
    });
    try {
      const res = await api.sendChat(prompt, [], selectedModel || undefined);
      const mappedId =
        res.intent === "complaint"
          ? "complaints"
          : res.intent === "posting" || res.intent === "funnel"
            ? res.intent
            : null;
      setActivity({
        state: "completed",
        agentId: mappedId,
        agentName: res.intent.toUpperCase(),
        operation: res.reply.slice(0, 120),
        updatedAt: new Date().toISOString(),
      });
      handleLogExecution("LangGraph Router", res.intent, prompt.slice(0, 50), true);
      void loadWorkspaceData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Execution failed";
      setActivity({
        state: "failed",
        agentId: null,
        agentName: "Router",
        operation: "Execution failed",
        error: msg,
        updatedAt: new Date().toISOString(),
      });
      handleLogExecution("LangGraph Router", "error", msg, false);
    }
  };

  return (
    <div className="app-shell">
      <TopHeader
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        status={status}
        backendError={backendError}
        activity={activity}
        selectedModel={selectedModel}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className={`main-content ${activeTab === "command" ? "command-mode" : ""}`}>
        {backendError && (
          <div className="error-banner" style={{ marginBottom: 12 }}>
            Backend API unavailable ({backendError}). Start the FastAPI server (`loopmark-agent serve`) to enable live operations.
          </div>
        )}

        {activeTab === "command" && (
          <CommandCenter
            status={status}
            backendError={backendError}
            activity={activity}
            executionLog={executionLog}
            campaigns={campaigns}
            posts={posts}
            personas={personas}
            onRunQuickPrompt={handleQuickPrompt}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === "agents" && (
          <AgentsWorkspace
            status={status}
            selectedModel={selectedModel}
            onActivityChange={setActivity}
            onLogExecution={handleLogExecution}
            onRefreshData={() => void loadWorkspaceData()}
          />
        )}

        {activeTab === "studio" && (
          <ContentStudio
            profile={profile}
            selectedModel={selectedModel}
            onActivityChange={setActivity}
            onLogExecution={handleLogExecution}
            onRefreshData={() => void loadWorkspaceData()}
          />
        )}

        {activeTab === "research" && (
          <AudienceResearchWorkspace
            profile={profile}
            personas={personas}
            onActivityChange={setActivity}
            onLogExecution={handleLogExecution}
            onRefresh={() => void loadWorkspaceData()}
          />
        )}

        {activeTab === "campaigns" && (
          <CampaignsWorkspace
            campaigns={campaigns}
            onRefresh={() => void loadWorkspaceData()}
          />
        )}

        {activeTab === "analytics" && (
          <AnalyticsWorkspace
            posts={posts}
            leads={leads}
            complaints={complaints}
            campaigns={campaigns}
            executionLog={executionLog}
          />
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        selectedModel={selectedModel}
        onChangeModel={setSelectedModel}
        status={status}
        onRefreshStatus={() => void loadWorkspaceData()}
      />
    </div>
  );
}

export default App;
