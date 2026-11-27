import { useState } from "react";
import { api } from "../../api/client";
import type { AgentActivity, ChatTurn, SystemStatus } from "../../types/api";

interface AgentsWorkspaceProps {
  status: SystemStatus | null;
  selectedModel: string;
  onActivityChange: (next: AgentActivity) => void;
  onLogExecution: (agentName: string, intent: string, operation: string, ok: boolean) => void;
  onRefreshData: () => void;
}

interface AgentCardSpec {
  id: "complaints" | "posting" | "funnel" | "audience_research";
  name: string;
  purpose: string;
  description: string;
  placeholder: string;
}

const AGENT_SPECS: AgentCardSpec[] = [
  {
    id: "complaints",
    name: "Complaints Agent",
    purpose: "Triage, classify & draft empathetic customer responses",
    description: "Logs complaints by severity/category, recommends escalation on critical risks, and drafts solutions.",
    placeholder: "e.g., Customer reported billing double-charge on invoice #402. Log and draft a response.",
  },
  {
    id: "posting",
    name: "Content / Posting Agent",
    purpose: "Generate social posts, email campaigns & content calendars",
    description: "Creates platform-tailored copy (LinkedIn, Instagram, X, Facebook, Blog, Email) for manual export.",
    placeholder: "e.g., Draft a LinkedIn post announcing our Q3 AI workflow release.",
  },
  {
    id: "funnel",
    name: "Funnel Agent",
    purpose: "Lead scoring, stage progression & nurture planning",
    description: "Scores prospects (0–100), moves leads through 8 funnel stages, and builds nurture sequences.",
    placeholder: "e.g., Add lead Jane Doe (jane@acme.com) at evaluation stage with score 75 and suggest next steps.",
  },
  {
    id: "audience_research",
    name: "Audience Research",
    purpose: "Website positioning analysis & persona drafting",
    description: "Fetches public website copy (SSRF-guarded) and extracts offerings, pain points, and draft personas.",
    placeholder: "https://example.com",
  },
];

export function AgentsWorkspace({
  status,
  selectedModel,
  onActivityChange,
  onLogExecution,
  onRefreshData,
}: AgentsWorkspaceProps) {
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [outputs, setOutputs] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [runningId, setRunningId] = useState<string | null>(null);
  const [history, setHistory] = useState<ChatTurn[]>([]);

  const availabilityMap = new Map((status?.agents || []).map((a) => [a.id, a.available]));

  const runAgentCard = async (spec: AgentCardSpec) => {
    const raw = (inputs[spec.id] || "").trim();
    if (!raw || runningId) return;

    setRunningId(spec.id);
    setErrors((prev) => ({ ...prev, [spec.id]: "" }));
    onActivityChange({
      state: "processing",
      agentId: spec.id,
      agentName: spec.name,
      operation: spec.id === "audience_research" ? `Analyzing ${raw}` : "Executing LangGraph turn",
      updatedAt: new Date().toISOString(),
    });

    try {
      if (spec.id === "audience_research") {
        const res = await api.analyzeWebsite(raw);
        const formatted = JSON.stringify(res.research, null, 2);
        setOutputs((prev) => ({ ...prev, [spec.id]: formatted }));
        onActivityChange({
          state: "completed",
          agentId: spec.id,
          agentName: spec.name,
          operation: "Website research complete",
          updatedAt: new Date().toISOString(),
        });
        onLogExecution(spec.name, "audience_research", raw, true);
      } else {
        const res = await api.sendChat(raw, history, selectedModel || undefined);
        setOutputs((prev) => ({ ...prev, [spec.id]: `[Intent: ${res.intent}]\n\n${res.reply}` }));
        setHistory((prev) => [...prev, { role: "user", content: raw }, { role: "assistant", content: res.reply }]);
        onActivityChange({
          state: "completed",
          agentId: spec.id,
          agentName: spec.name,
          operation: `Completed (${res.intent})`,
          updatedAt: new Date().toISOString(),
        });
        onLogExecution(spec.name, res.intent, raw.slice(0, 60), true);
      }
      onRefreshData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Agent execution failed";
      setErrors((prev) => ({ ...prev, [spec.id]: msg }));
      onActivityChange({
        state: "failed",
        agentId: spec.id,
        agentName: spec.name,
        operation: "Execution failed",
        error: msg,
        updatedAt: new Date().toISOString(),
      });
      onLogExecution(spec.name, spec.id, msg, false);
    } finally {
      setRunningId(null);
    }
  };

  return (
    <div className="workspace-grid-2">
      {AGENT_SPECS.map((spec) => {
        const available = availabilityMap.get(spec.id) ?? false;
        const isRunning = runningId === spec.id;
        return (
          <section className="panel" key={spec.id} aria-label={spec.name}>
            <div className="panel-header">
              <div>
                <h2 className="panel-title">{spec.name}</h2>
                <div className="panel-meta">{spec.purpose}</div>
              </div>
              <span
                className="status-pill"
                style={{ color: available ? "var(--cyan-primary)" : "var(--amber-accent)" }}
              >
                {isRunning ? "RUNNING" : available ? "AVAILABLE" : "NEEDS GEMINI KEY"}
              </span>
            </div>

            <p style={{ margin: "0 0 8px", color: "var(--text-secondary)", fontSize: 12 }}>
              {spec.description}
            </p>

            <label className="field-label" htmlFor={`agent-input-${spec.id}`}>
              {spec.id === "audience_research" ? "Website URL" : "Prompt / Instruction"}
            </label>
            <textarea
              id={`agent-input-${spec.id}`}
              className="textarea"
              rows={3}
              placeholder={spec.placeholder}
              value={inputs[spec.id] || ""}
              onChange={(e) => setInputs((prev) => ({ ...prev, [spec.id]: e.target.value }))}
            />

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8, gap: 8 }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={isRunning || !(inputs[spec.id] || "").trim()}
                onClick={() => runAgentCard(spec)}
              >
                {isRunning ? "Running..." : `Run ${spec.name}`}
              </button>
            </div>

            {errors[spec.id] && (
              <div className="error-banner" style={{ marginTop: 8 }}>
                {errors[spec.id]}
              </div>
            )}

            {outputs[spec.id] && (
              <div className="output-box" style={{ marginTop: 8 }}>
                {outputs[spec.id]}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
