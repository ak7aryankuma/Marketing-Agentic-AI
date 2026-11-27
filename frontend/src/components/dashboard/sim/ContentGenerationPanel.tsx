import { CONTENT_STAGES, type SimContentJob } from "./useLiveSimulations";
import "./simPanels.css";

interface ContentGenerationPanelProps {
  savedPostsCount: number | undefined;
  savedEmailsCount: number | undefined;
  jobs: SimContentJob[];
  typedText: string;
  onOpenStudio: () => void;
}

export function ContentGenerationPanel({
  savedPostsCount,
  savedEmailsCount,
  jobs,
  typedText,
  onOpenStudio,
}: ContentGenerationPanelProps) {
  return (
    <div className="panel">
      <div className="panel-header">
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <h3 className="panel-title">C. Content Generation</h3>
          <span className="sim-badge">SIM</span>
        </div>
        <button type="button" className="btn" onClick={onOpenStudio}>
          Studio
        </button>
      </div>

      <div className="kv-list">
        <div className="sim-stat-strip">
          <div className="sim-stat-cell">
            <div className="sim-stat-num">{savedPostsCount ?? "—"}</div>
            <div className="sim-stat-lbl">Saved</div>
          </div>
          <div className="sim-stat-cell">
            <div className="sim-stat-num">{savedEmailsCount ?? "—"}</div>
            <div className="sim-stat-lbl">Emails</div>
          </div>
          <div className="sim-stat-cell">
            <div className="sim-stat-num" style={{ color: "var(--amber-accent)" }}>
              {jobs.filter((j) => j.stageIndex < 5).length}
            </div>
            <div className="sim-stat-lbl">Gen (Sim)</div>
          </div>
          <div className="sim-stat-cell">
            <div className="sim-stat-num" style={{ color: "var(--violet-accent)" }}>
              {jobs.filter((j) => j.stageIndex === 5).length}
            </div>
            <div className="sim-stat-lbl">Ready (Sim)</div>
          </div>
        </div>

        {jobs.slice(0, 2).map((job) => (
          <div className="sim-row" key={job.id}>
            <div className="sim-row-top">
              <span className="sim-row-left">
                <span className={`sim-dot ${job.stageIndex === 5 ? "sim-dot-waiting" : "sim-dot-running"}`} />
                <span>{job.label}</span>
              </span>
              <span style={{ color: "var(--text-secondary)", fontSize: 9 }}>{job.platform}</span>
            </div>
            <div className="sim-row-sub">
              {job.contentType} · {CONTENT_STAGES[job.stageIndex]} ({job.progress}%)
            </div>
            <div className="sim-bar-track">
              <div className="sim-bar-fill" style={{ width: `${job.progress}%` }} />
            </div>
          </div>
        ))}

        <div className="sim-typing-box" title={typedText}>
          &gt; {typedText}
          <span style={{ opacity: 0.7 }}>_</span>
        </div>
      </div>
    </div>
  );
}
