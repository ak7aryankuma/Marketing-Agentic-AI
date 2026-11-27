import { useState } from "react";
import { api } from "../../api/client";
import type {
  AgentActivity,
  AudiencePersona,
  BusinessProfile,
  WebsiteAnalysisResponse,
} from "../../types/api";

interface AudienceResearchWorkspaceProps {
  profile: BusinessProfile | null;
  personas: AudiencePersona[];
  onActivityChange: (next: AgentActivity) => void;
  onLogExecution: (agentName: string, intent: string, operation: string, ok: boolean) => void;
  onRefresh: () => void;
}

export function AudienceResearchWorkspace({
  profile,
  personas,
  onActivityChange,
  onLogExecution,
  onRefresh,
}: AudienceResearchWorkspaceProps) {
  const [urlInput, setUrlInput] = useState("");
  const [analysis, setAnalysis] = useState<WebsiteAnalysisResponse | null>(null);
  const [crmText, setCrmText] = useState("");
  const [crmFormat, setCrmFormat] = useState<"csv" | "json">("csv");
  const [crmResult, setCrmResult] = useState<string | null>(null);

  const [productName, setProductName] = useState(profile?.product_name || "");
  const [targetAudience, setTargetAudience] = useState(profile?.target_audience || "");
  const [brandTone, setBrandTone] = useState(profile?.brand_tone || "");
  const [websiteUrl, setWebsiteUrl] = useState(profile?.website_url || "");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleAnalyzeWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim() || busy) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    onActivityChange({
      state: "processing",
      agentId: "audience_research",
      agentName: "Audience Research",
      operation: `Fetching ${urlInput.trim()}`,
      updatedAt: new Date().toISOString(),
    });
    try {
      const res = await api.analyzeWebsite(urlInput.trim());
      setAnalysis(res);
      onActivityChange({
        state: "completed",
        agentId: "audience_research",
        agentName: "Audience Research",
        operation: "Website analysis complete",
        updatedAt: new Date().toISOString(),
      });
      onLogExecution("Audience Research", "audience_research", urlInput.trim(), true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Website analysis failed";
      setError(msg);
      onActivityChange({
        state: "failed",
        agentId: "audience_research",
        agentName: "Audience Research",
        operation: "Website analysis failed",
        error: msg,
        updatedAt: new Date().toISOString(),
      });
      onLogExecution("Audience Research", "audience_research", msg, false);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim() || busy) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      await api.saveProfile({
        product_name: productName.trim(),
        tagline: profile?.tagline || "",
        description: profile?.description || "",
        target_audience: targetAudience.trim(),
        brand_tone: brandTone.trim(),
        website_url: websiteUrl.trim(),
        default_cta: profile?.default_cta || "",
      });
      setFeedback("Business profile saved locally.");
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setBusy(false);
    }
  };

  const handleImportCrm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!crmText.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.importCrm(crmText, crmFormat, true);
      setCrmResult(`Imported ${res.imported} contacts (total ${res.total}).\n${res.summary}`);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "CRM import failed");
    } finally {
      setBusy(false);
    }
  };

  const handleSavePersona = async (persona: AudiencePersona) => {
    setError(null);
    try {
      await api.createPersona({
        name: persona.name,
        demographics: persona.demographics || "",
        pain_points: Array.isArray(persona.pain_points) ? persona.pain_points.join("; ") : persona.pain_points || "",
        goals: Array.isArray(persona.goals) ? persona.goals.join("; ") : persona.goals || "",
        preferred_platforms: persona.platforms || persona.preferred_platforms || [],
        messaging_angles: persona.messaging_angles || [],
        source: "website",
      });
      setFeedback(`Saved persona "${persona.name}".`);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save persona");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {error && <div className="error-banner">{error}</div>}
      {feedback && <div className="success-banner">{feedback}</div>}

      <div className="workspace-grid-2">
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Website Audience Analyzer</h2>
            <span className="panel-meta">SSRF-GUARDED PUBLIC FETCH</span>
          </div>
          <form onSubmit={handleAnalyzeWebsite} style={{ display: "flex", gap: 8 }}>
            <input
              type="text"
              className="input"
              placeholder="https://yourcompany.com"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={busy || !urlInput.trim()}>
              {busy ? "Analyzing..." : "Analyze"}
            </button>
          </form>

          {analysis && (
            <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="kv-row">
                <span className="kv-key">ANALYSIS SOURCE</span>
                <span className="kv-val">{(analysis.research.analysis_source || "website").toUpperCase()}</span>
              </div>

              <div className="panel" style={{ background: "var(--bg-panel-secondary)" }}>
                <div className="panel-title" style={{ marginBottom: 4 }}>Observed Website Findings (Real Data)</div>
                <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>
                  <div><strong>Title:</strong> {analysis.site.title || "—"}</div>
                  <div><strong>Services Found:</strong> {(analysis.research.research_findings?.services_found || []).join(", ") || "None extracted"}</div>
                  <div><strong>Social Links Found:</strong> {(analysis.research.research_findings?.social_profiles_found || []).length}</div>
                </div>
              </div>

              <div className="panel" style={{ background: "var(--bg-panel-secondary)" }}>
                <div className="panel-title" style={{ marginBottom: 4, color: "var(--amber-accent)" }}>
                  Generated Recommendations & Draft Personas
                </div>
                <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 6 }}>
                  {analysis.research.suggested_target_audience}
                </div>
                {(analysis.research.personas || []).map((p, idx) => (
                  <div key={idx} className="kv-row" style={{ marginBottom: 4 }}>
                    <span className="kv-key" style={{ color: "var(--text-primary)" }}>{p.name}</span>
                    <button type="button" className="btn" onClick={() => handleSavePersona(p)}>
                      Save Persona
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Business Brand Profile</h2>
            <span className="panel-meta">PROMPT CONTEXT</span>
          </div>
          <form onSubmit={handleSaveProfile} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div className="workspace-grid-2">
              <div>
                <label className="field-label" htmlFor="prof-name">Product / Brand Name</label>
                <input id="prof-name" className="input" value={productName} onChange={(e) => setProductName(e.target.value)} />
              </div>
              <div>
                <label className="field-label" htmlFor="prof-url">Website URL</label>
                <input id="prof-url" className="input" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="field-label" htmlFor="prof-aud">Target Audience</label>
              <input id="prof-aud" className="input" value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)} />
            </div>
            <div>
              <label className="field-label" htmlFor="prof-tone">Brand Tone</label>
              <input id="prof-tone" className="input" value={brandTone} onChange={(e) => setBrandTone(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy || !productName.trim()}>
              Save Brand Profile
            </button>
          </form>
        </section>
      </div>

      <div className="workspace-grid-2">
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Saved Audience Personas</h2>
            <span className="panel-meta">{personas.length} stored</span>
          </div>
          {personas.length === 0 ? (
            <div className="empty-state">No personas saved yet. Analyze a website above to draft and save personas.</div>
          ) : (
            <div className="kv-list">
              {personas.map((p, idx) => (
                <div className="kv-row" key={p.id || idx}>
                  <span className="kv-key" style={{ color: "var(--text-primary)" }}>{p.name}</span>
                  <span className="kv-val">{p.demographics || p.source || "saved"}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Import CRM Segments (CSV / JSON)</h2>
            <span className="panel-meta">LOCAL ONLY</span>
          </div>
          <form onSubmit={handleImportCrm} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <select className="select" value={crmFormat} onChange={(e) => setCrmFormat(e.target.value as "csv" | "json")}>
              <option value="csv">CSV</option>
              <option value="json">JSON</option>
            </select>
            <textarea
              className="textarea"
              rows={3}
              placeholder="name,email,company,segment&#10;Jane,jane@acme.com,Acme,enterprise"
              value={crmText}
              onChange={(e) => setCrmText(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={busy || !crmText.trim()}>
              Import CRM Data
            </button>
            {crmResult && <div className="output-box">{crmResult}</div>}
          </form>
        </section>
      </div>
    </div>
  );
}
