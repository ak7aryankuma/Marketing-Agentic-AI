import { useEffect, useState } from "react";
import { api } from "../../api/client";
import type { MarketingCampaign } from "../../types/api";
import { copyTextToClipboard, triggerBlobDownload } from "../../utils/browserExport";

interface CampaignsWorkspaceProps {
  campaigns: MarketingCampaign[];
  onRefresh: () => void;
}

export function CampaignsWorkspace({ campaigns, onRefresh }: CampaignsWorkspaceProps) {
  const [selectedId, setSelectedId] = useState<string>(campaigns[0]?.id || "");
  const [newName, setNewName] = useState("");
  const [newOverview, setNewOverview] = useState("");
  const [newAssetTitle, setNewAssetTitle] = useState("");
  const [newAssetPlatform, setNewAssetPlatform] = useState("linkedin");
  const [newAssetContent, setNewAssetContent] = useState("");

  const [editOverview, setEditOverview] = useState("");
  const [editStrategy, setEditStrategy] = useState("");
  const [editResearch, setEditResearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selected = campaigns.find((c) => c.id === selectedId) || campaigns[0] || null;

  useEffect(() => {
    if (selected) {
      setSelectedId(selected.id);
      setEditOverview(selected.overview || "");
      setEditStrategy(selected.strategy || "");
      setEditResearch(selected.audience_research || "");
    }
  }, [selected?.id]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || busy) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const assets = newAssetContent.trim()
        ? [{ title: newAssetTitle.trim() || "Campaign Asset", platform: newAssetPlatform, content: newAssetContent.trim() }]
        : [];
      const created = await api.createCampaign({
        name: newName.trim(),
        overview: newOverview.trim(),
        assets,
      });
      setNewName("");
      setNewOverview("");
      setNewAssetTitle("");
      setNewAssetContent("");
      setSelectedId(created.id);
      setFeedback(`Created campaign ${created.name}`);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create campaign");
    } finally {
      setBusy(false);
    }
  };

  const handleUpdate = async () => {
    if (!selected || busy) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      await api.updateCampaign(selected.id, {
        overview: editOverview,
        strategy: editStrategy,
        audience_research: editResearch,
      });
      setFeedback("Campaign updated.");
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update campaign");
    } finally {
      setBusy(false);
    }
  };

  const handleExport = async (format: "zip" | "md" | "txt" | "json" | "csv") => {
    if (!selected) return;
    setError(null);
    try {
      const { blob, filename } = await api.exportCampaign(selected.id, format);
      triggerBlobDownload(blob, filename);
      setFeedback(`Exported ${filename}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed");
    }
  };

  const handleDownloadAsset = async (assetId: string, format: "md" | "txt") => {
    if (!selected) return;
    setError(null);
    try {
      const { blob, filename } = await api.downloadAsset(selected.id, assetId, format);
      triggerBlobDownload(blob, filename);
      setFeedback(`Downloaded ${filename}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Asset download failed");
    }
  };

  const handleCopyAsset = async (content: string) => {
    const ok = await copyTextToClipboard(content);
    setFeedback(ok ? "Asset copied to clipboard." : "Clipboard unavailable.");
  };

  return (
    <div className="workspace-grid-2">
      {/* Left: Create & List */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Create Campaign</h2>
            <span className="panel-meta">LOCAL STORAGE</span>
          </div>
          <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div>
              <label className="field-label" htmlFor="camp-name">Campaign Name</label>
              <input
                id="camp-name"
                className="input"
                placeholder="e.g., Q4 Product Launch"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="camp-overview">Overview</label>
              <textarea
                id="camp-overview"
                className="textarea"
                rows={2}
                placeholder="Campaign goal & positioning..."
                value={newOverview}
                onChange={(e) => setNewOverview(e.target.value)}
              />
            </div>
            <div className="workspace-grid-2">
              <div>
                <label className="field-label" htmlFor="camp-asset-title">Initial Asset Title (Optional)</label>
                <input
                  id="camp-asset-title"
                  className="input"
                  placeholder="LinkedIn Announcement"
                  value={newAssetTitle}
                  onChange={(e) => setNewAssetTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="camp-asset-plat">Platform</label>
                <select
                  id="camp-asset-plat"
                  className="select"
                  value={newAssetPlatform}
                  onChange={(e) => setNewAssetPlatform(e.target.value)}
                >
                  <option value="linkedin">LinkedIn</option>
                  <option value="instagram">Instagram</option>
                  <option value="twitter">X / Twitter</option>
                  <option value="facebook">Facebook</option>
                  <option value="email">Email</option>
                  <option value="blog">Blog</option>
                </select>
              </div>
            </div>
            <div>
              <label className="field-label" htmlFor="camp-asset-content">Initial Asset Content (Optional)</label>
              <textarea
                id="camp-asset-content"
                className="textarea"
                rows={2}
                placeholder="Optional initial copy..."
                value={newAssetContent}
                onChange={(e) => setNewAssetContent(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy || !newName.trim()}>
              {busy ? "Saving..." : "Create Campaign"}
            </button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Saved Campaigns</h2>
            <span className="panel-meta">{campaigns.length} stored</span>
          </div>
          {campaigns.length === 0 ? (
            <div className="empty-state">No campaigns saved yet. Create one above or from Content Studio.</div>
          ) : (
            <div className="kv-list">
              {campaigns.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="kv-row"
                  style={{
                    cursor: "pointer",
                    borderColor: selected?.id === c.id ? "var(--teal-accent)" : undefined,
                  }}
                  onClick={() => setSelectedId(c.id)}
                >
                  <span className="kv-key" style={{ color: "var(--text-primary)" }}>{c.name}</span>
                  <span className="kv-val">{c.assets?.length || 0} assets</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Right: Details, Edit & Export */}
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">{selected ? selected.name : "Campaign Details"}</h2>
          <span className="panel-meta">{selected?.id || "NONE SELECTED"}</span>
        </div>

        {error && <div className="error-banner" style={{ marginBottom: 8 }}>{error}</div>}
        {feedback && <div className="success-banner" style={{ marginBottom: 8 }}>{feedback}</div>}

        {!selected ? (
          <div className="empty-state">Select a saved campaign to inspect, edit, or export its assets.</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div>
              <label className="field-label" htmlFor="edit-overview">Overview</label>
              <textarea
                id="edit-overview"
                className="textarea"
                rows={2}
                value={editOverview}
                onChange={(e) => setEditOverview(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="edit-strategy">Strategy</label>
              <textarea
                id="edit-strategy"
                className="textarea"
                rows={2}
                value={editStrategy}
                onChange={(e) => setEditStrategy(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="edit-research">Audience Research Summary</label>
              <textarea
                id="edit-research"
                className="textarea"
                rows={2}
                value={editResearch}
                onChange={(e) => setEditResearch(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={handleUpdate}>
                Save Changes
              </button>
              <button type="button" className="btn" onClick={() => handleExport("zip")}>Export ZIP</button>
              <button type="button" className="btn" onClick={() => handleExport("md")}>Export .md</button>
              <button type="button" className="btn" onClick={() => handleExport("txt")}>Export .txt</button>
              <button type="button" className="btn" onClick={() => handleExport("json")}>Export .json</button>
              <button type="button" className="btn" onClick={() => handleExport("csv")}>Export .csv</button>
            </div>

            <div className="panel-header" style={{ marginTop: 6 }}>
              <h3 className="panel-title">Campaign Assets ({selected.assets?.length || 0})</h3>
            </div>

            {(selected.assets || []).length === 0 ? (
              <div className="empty-state">No assets attached to this campaign yet.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {selected.assets.map((asset, idx) => (
                  <div
                    key={asset.id || idx}
                    style={{
                      padding: 8,
                      border: "1px solid var(--border-subtle)",
                      background: "var(--bg-panel-secondary)",
                      borderRadius: "var(--radius-tech)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <span className="panel-title">{asset.title || `Asset ${idx + 1}`}</span>
                      <span className="panel-meta">{(asset.platform || "general").toUpperCase()}</span>
                    </div>
                    <div className="output-box" style={{ maxHeight: 120, marginBottom: 6 }}>
                      {asset.content}
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button type="button" className="btn" onClick={() => handleCopyAsset(asset.content)}>
                        Copy
                      </button>
                      {asset.id && (
                        <>
                          <button type="button" className="btn" onClick={() => handleDownloadAsset(asset.id!, "md")}>
                            Download .md
                          </button>
                          <button type="button" className="btn" onClick={() => handleDownloadAsset(asset.id!, "txt")}>
                            Download .txt
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
