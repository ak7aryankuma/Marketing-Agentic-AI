import { useState } from "react";
import { getRuntimeApiKey, setRuntimeApiKey } from "../../api/client";
import type { SystemStatus } from "../../types/api";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  selectedModel: string;
  onChangeModel: (model: string) => void;
  status: SystemStatus | null;
  onRefreshStatus: () => void;
}

const GEMINI_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.8-pro",
  "gemini-2.5-flash",
];

export function SettingsModal({
  open,
  onClose,
  selectedModel,
  onChangeModel,
  status,
  onRefreshStatus,
}: SettingsModalProps) {
  const [apiKeyInput, setApiKeyInput] = useState(getRuntimeApiKey());

  if (!open) return null;

  const handleSave = () => {
    setRuntimeApiKey(apiKeyInput);
    onRefreshStatus();
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Workspace Settings">
      <div className="modal-card">
        <div className="panel-header">
          <h2 className="panel-title">Workspace Settings</h2>
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label className="field-label" htmlFor="gemini-model-select">
              Gemini Model Override (Session)
            </label>
            <select
              id="gemini-model-select"
              className="select"
              value={selectedModel}
              onChange={(e) => onChangeModel(e.target.value)}
            >
              <option value="">Default ({status?.gemini.model || "gemini-2.5-flash"})</option>
              {GEMINI_MODELS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="field-label" htmlFor="loopmark-api-key">
              Optional Backend X-API-Key (In-Memory Only)
            </label>
            <input
              id="loopmark-api-key"
              type="password"
              className="input"
              placeholder="Leave blank for localhost without API key"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
            />
          </div>

          <div className="kv-list">
            <div className="kv-row">
              <span className="kv-key">LLM PROVIDER</span>
              <span className="kv-val">{status?.gemini.provider || "gemini"}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">VERTEX AI MODE</span>
              <span className="kv-val">{status?.gemini.vertexai ? "ENABLED" : "DISABLED"}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">EXTERNAL SOCIAL APIS</span>
              <span className="kv-val">NONE (STANDALONE)</span>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              Apply
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
