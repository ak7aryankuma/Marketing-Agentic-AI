import type { MarketingCampaign } from "../../../types/api";
import type { SimCampaignState } from "./useLiveSimulations";
import "./simPanels.css";

interface CampaignActivityPanelProps {
  campaigns: MarketingCampaign[];
  campaignSim: SimCampaignState[];
  onManage: () => void;
}

export function CampaignActivityPanel({
  campaigns,
  campaignSim,
  onManage,
}: CampaignActivityPanelProps) {
  return (
    <div className="panel">
      <div className="panel-header">
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <h3 className="panel-title">B. Campaign Activity</h3>
          <span className="sim-badge">SIM</span>
        </div>
        <button type="button" className="btn" onClick={onManage}>
          Manage
        </button>
      </div>

      <div className="kv-list">
        {campaigns.length === 0 ? (
          <div className="sim-row-sub" style={{ padding: "2px 4px" }}>
            Saved campaigns: 0 (No saved campaigns yet)
          </div>
        ) : (
          campaigns.slice(0, 2).map((c) => (
            <div className="kv-row" key={c.id}>
              <span className="kv-key" style={{ color: "var(--text-primary)" }}>{c.name}</span>
              <span className="kv-val">{c.assets?.length || 0} assets</span>
            </div>
          ))
        )}

        {campaignSim.slice(0, 2).map((sim) => (
          <div className="sim-row" key={sim.name}>
            <div className="sim-row-top">
              <span className="sim-row-left">
                <span className="sim-dot sim-dot-running" />
                <span>{sim.name}</span>
              </span>
              <span style={{ color: "var(--text-secondary)", fontSize: 9 }}>{sim.lastUpdated}</span>
            </div>
            <div className="sim-row-sub">{sim.stage}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
              <div className="sim-bar-track" title={`Assets ${sim.assetProgress}%`}>
                <div className="sim-bar-fill" style={{ width: `${sim.assetProgress}%` }} />
              </div>
              <div className="sim-bar-track" title={`Ready ${sim.publishProgress}%`}>
                <div className="sim-bar-fill sim-bar-fill-amber" style={{ width: `${sim.publishProgress}%` }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
