import { useState } from "react";
import { api } from "../../api/client";
import type { AgentActivity, BusinessProfile } from "../../types/api";
import { copyTextToClipboard, downloadTextFile } from "../../utils/browserExport";

interface ContentStudioProps {
  profile: BusinessProfile | null;
  selectedModel: string;
  onActivityChange: (next: AgentActivity) => void;
  onLogExecution: (agentName: string, intent: string, operation: string, ok: boolean) => void;
  onRefreshData: () => void;
}

const PLATFORMS = [
  { id: "linkedin", label: "LinkedIn" },
  { id: "instagram", label: "Instagram" },
  { id: "twitter", label: "X / Twitter" },
  { id: "facebook", label: "Facebook" },
  { id: "email", label: "Email" },
  { id: "blog", label: "Blog" },
];

const CONTENT_TYPES = ["Social Post", "Email Campaign", "Thread / Carousel", "Content Calendar"];

export function ContentStudio({
  profile,
  selectedModel,
  onActivityChange,
  onLogExecution,
  onRefreshData,
}: ContentStudioProps) {
  const [platform, setPlatform] = useState("linkedin");
  const [contentType, setContentType] = useState("Social Post");
  const [topic, setTopic] = useState("");
  const [audience, setAudience] = useState(profile?.target_audience || "");
  const [tone, setTone] = useState(profile?.brand_tone || "professional");
  const [campaignName, setCampaignName] = useState("");
  const [generated, setGenerated] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || loading) return;

    setLoading(true);
    setError(null);
    setFeedback(null);
    onActivityChange({
      state: "processing",
      agentId: "posting",
      agentName: "Content / Posting Agent",
      operation: `Generating ${platform.toUpperCase()} ${contentType}`,
      updatedAt: new Date().toISOString(),
    });

    const prompt = [
      `Create a ${contentType} for ${platform}.`,
      `Topic/Objective: ${topic.trim()}.`,
      audience.trim() ? `Target audience: ${audience.trim()}.` : "",
      tone.trim() ? `Brand tone: ${tone.trim()}.` : "",
      profile?.product_name ? `Product/Brand: ${profile.product_name}.` : "",
      "Return ready-to-review copy formatted cleanly for manual publishing.",
    ]
      .filter(Boolean)
      .join(" ");

    try {
      const res = await api.sendChat(prompt, [], selectedModel || undefined);
      setGenerated(res.reply);
      onActivityChange({
        state: "completed",
        agentId: "posting",
        agentName: "Content / Posting Agent",
        operation: `${platform.toUpperCase()} draft ready`,
        updatedAt: new Date().toISOString(),
      });
      onLogExecution("Content / Posting Agent", res.intent, `${platform}: ${topic.slice(0, 40)}`, true);
      onRefreshData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Content generation failed";
      setError(msg);
      onActivityChange({
        state: "failed",
        agentId: "posting",
        agentName: "Content / Posting Agent",
        operation: "Generation failed",
        error: msg,
        updatedAt: new Date().toISOString(),
      });
      onLogExecution("Content / Posting Agent", "posting", msg, false);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!generated) return;
    const ok = await copyTextToClipboard(generated);
    setFeedback(ok ? "Copied content to clipboard." : "Clipboard unavailable in this browser context.");
  };

  const handleDownload = (ext: "md" | "txt") => {
    if (!generated) return;
    const safeTopic = (topic || "draft").toLowerCase().replace(/[^a-z0-9_-]+/g, "_").slice(0, 40);
    downloadTextFile(
      generated,
      `${platform}_${safeTopic}.${ext}`,
      ext === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8",
    );
    setFeedback(`Downloaded ${platform}_${safeTopic}.${ext}`);
  };

  const handleSaveCampaign = async () => {
    if (!generated.trim()) return;
    setError(null);
    setFeedback(null);
    try {
      const created = await api.createCampaign({
        name: campaignName.trim() || `${platform.toUpperCase()} — ${topic.slice(0, 32) || "Campaign"}`,
        overview: topic.trim(),
        assets: [
          {
            title: `${platform.toUpperCase()} ${contentType}`,
            platform,
            content: generated,
          },
        ],
      });
      setFeedback(`Saved to Campaigns (${created.id}).`);
      onRefreshData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save campaign");
    }
  };

  return (
    <div className="workspace-grid-2">
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Content Studio — Generator</h2>
          <span className="panel-meta">MANUAL PUBLISH WORKFLOW</span>
        </div>

        <form onSubmit={handleGenerate} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div className="workspace-grid-2">
            <div>
              <label className="field-label" htmlFor="studio-platform">
                Platform Format
              </label>
              <select
                id="studio-platform"
                className="select"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
              >
                {PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="studio-type">
                Content Type
              </label>
              <select
                id="studio-type"
                className="select"
                value={contentType}
                onChange={(e) => setContentType(e.target.value)}
              >
                {CONTENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="studio-topic">
              Topic or Campaign Objective
            </label>
            <textarea
              id="studio-topic"
              className="textarea"
              rows={3}
              placeholder="Describe what you want to communicate, product value, and call to action..."
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>

          <div className="workspace-grid-2">
            <div>
              <label className="field-label" htmlFor="studio-audience">
                Target Audience
              </label>
              <input
                id="studio-audience"
                className="input"
                placeholder="e.g., B2B marketing directors"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="studio-tone">
                Brand Tone
              </label>
              <input
                id="studio-tone"
                className="input"
                placeholder="professional, concise, bold"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
              />
            </div>
          </div>

          {profile?.product_name && (
            <div className="kv-row">
              <span className="kv-key">ACTIVE BRAND CONTEXT</span>
              <span className="kv-val">{profile.product_name}</span>
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={loading || !topic.trim()}>
            {loading ? "Generating with Gemini..." : "Generate Content"}
          </button>
        </form>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Review, Edit & Export</h2>
          <span className="panel-meta">{generated.length} chars</span>
        </div>

        {error && (
          <div className="error-banner" style={{ marginBottom: 8 }}>
            {error}
          </div>
        )}
        {feedback && (
          <div className="success-banner" style={{ marginBottom: 8 }}>
            {feedback}
          </div>
        )}

        <label className="field-label" htmlFor="studio-editor">
          Generated Output (Editable)
        </label>
        <textarea
          id="studio-editor"
          className="textarea"
          rows={12}
          placeholder="Generated marketing copy will appear here for manual review and editing..."
          value={generated}
          onChange={(e) => setGenerated(e.target.value)}
        />

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
          <button type="button" className="btn" disabled={!generated} onClick={handleCopy}>
            Copy to Clipboard
          </button>
          <button type="button" className="btn" disabled={!generated} onClick={() => handleDownload("md")}>
            Download .md
          </button>
          <button type="button" className="btn" disabled={!generated} onClick={() => handleDownload("txt")}>
            Download .txt
          </button>
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <input
            type="text"
            className="input"
            placeholder="Campaign name (optional)"
            value={campaignName}
            onChange={(e) => setCampaignName(e.target.value)}
          />
          <button type="button" className="btn btn-primary" disabled={!generated.trim()} onClick={handleSaveCampaign}>
            Save Campaign
          </button>
        </div>
      </section>
    </div>
  );
}
