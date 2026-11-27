# Standalone Marketing Workspace — Marketing Agentic AI

## 1. Architecture Overview

**Marketing Agentic AI** is a standalone AI-powered marketing workspace powered by Google Gemini and LangGraph. It researches audiences, plans campaigns, generates platform-specific content, manages leads and complaints, stores campaign history locally, and exports assets for manual review and publishing.

```text
User Input
    ↓
Gemini Model (models/model_factory.py)
    ↓
LangGraph Agents (Complaints · Content/Posting · Funnel)
    ↓
Marketing Content & Strategy Generation
    ↓
Output Review & Local Campaign History (data/campaigns.json)
    ↓
Manual Editing / Copy / Download / Export (MD, TXT, JSON, CSV, ZIP)
    ↓
User Publishes Manually
```

---

## 2. Removed Integrations & Publishing

- **Removed external social integrations:** Twitter/X API v2, LinkedIn REST API v2, Buffer API v1, and OAuth 1.0a/2.0 credential flows (`tools/publisher_tools.py`, `credentials/`).
- **Removed automatic publishing:** Background publishing daemon (`scheduler.py`), `schedule` dependency, publish-now tools, and scheduled auto-post execution.

---

## 3. Preserved Marketing Capabilities

- **Complaints Agent:** Complaint logging, classification, empathetic response drafting, escalation, and stats.
- **Content / Posting Agent:** Platform-tailored content generation (LinkedIn, X/Twitter, Instagram, Facebook, blog, email), content calendar planning, hashtag suggestions, email campaigns, A/B subject lines, drip sequences, and audience research (website analysis + CRM CSV/JSON import + personas).
- **Funnel Agent:** Lead management, scoring, stage transitions, funnel metrics, and nurture sequences.

---

## 4. Local Campaign Storage & Export Formats

Campaigns are stored locally in `data/campaigns.json` (under `DATA_DIR`) via `JsonStorage`.

Supported manual export actions (`core/export.py`, `api/app.py`, `main.py export`):
- **Copy to clipboard** (`copy_to_clipboard` / `loopmark-agent export ... --copy`)
- **Individual asset download** (`GET /campaigns/{id}/assets/{asset_id}/download?format=md|txt`)
- **Complete campaign export** (`GET /campaigns/{id}/export?format=zip|md|txt|json|csv`):
  - **ZIP** archive organized into `campaign_overview.md`, `strategy.md`, `audience_research.md`, `linkedin/`, `instagram/`, `x/`, `email/`, and `campaign_data.json`
  - **Markdown (`.md`)**, **Plain Text (`.txt`)**, **JSON (`.json`)**, and **CSV (`.csv`)**

---

## 5. Starting the Application

```powershell
cd loopmark-agent
.\.venv\Scripts\Activate.ps1
copy .env.example .env
# Set GEMINI_API_KEY (or Vertex AI config) in .env
loopmark-agent chat
```

Optional REST API:
```powershell
loopmark-agent serve
```
