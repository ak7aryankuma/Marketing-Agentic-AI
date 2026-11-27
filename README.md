# Marketing Agentic AI

> A standalone, private-by-default AI marketing workspace that researches audiences, plans campaigns, generates platform-tailored content, and exports assets for manual publishing using Google Gemini and LangGraph.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Python 3.10+](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![LangGraph](https://img.shields.io/badge/LangGraph-Orchestration-35B8A9)](https://github.com/langchain-ai/langgraph)
[![Gemini](https://img.shields.io/badge/Google-Gemini-78E8E0)](docs/GEMINI_INTEGRATION.md)
[![React + TypeScript](https://img.shields.io/badge/Frontend-React%2019%20%2B%20TypeScript-61DAFB)](docs/FRONTEND_ARCHITECTURE.md)

---

## Attribution & Origin

**Marketing Agentic AI** is a customized and extended personal project based on the open-source [Loopmark Agent](https://github.com/loopmark-opensource/loopmark-agent) (`loopmark-opensource/loopmark-agent`) under the [MIT License](LICENSE). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for upstream copyright and license notices.

---

## Key Features

- **Intelligence Command Center:** Single-viewport (`100vh`) web dashboard with a 3D anticlockwise toroidal connectome visualization, real-time system/Gemini status, and interactive operational panels.
- **Multi-Agent LangGraph Routing:** Plain-English intent router dispatching requests to specialized ReAct sub-agents (**Complaints**, **Content / Posting**, **Funnel**) plus **Audience Research**.
- **Content Studio:** Generate, edit, copy to clipboard, and download platform-formatted copy for LinkedIn, Instagram, X/Twitter, Facebook, Email, and Blog.
- **Campaign Workspace & Manual Export:** Save, edit, and export complete campaigns as organized **ZIP** archives, **Markdown**, **TXT**, **JSON**, or **CSV**, plus individual asset downloads.
- **Audience Research:** Reusable brand profile context, SSRF-guarded public website analysis, CRM CSV/JSON segment import, and local persona management.
- **Private-by-Default & Standalone:** Zero social media OAuth, zero automatic publishing, local JSON persistence, and external LangSmith tracing disabled by default.

---

## Screenshots / Demo

![Marketing Agentic AI — Intelligence Command Center](docs/command-center.jpg)

- **Command Center:** Central 3D anticlockwise toroidal neural connectome, quick-dispatch bar, live operational panels, and workspace analytics.
- **Content Studio & Campaigns:** Platform-tailored generation, live editing, clipboard copy, and multi-format ZIP/MD/CSV export.

---

## Architecture Overview

```text
┌───────────────────────────────────────────────────────────────────────────┐
│  Clients:  React/Vite Command Center (:5173)  │  Rich CLI  │  REST (:8000) │
└──────────────────────────────────────┬────────────────────────────────────┘
                                       │
                                       ▼
┌───────────────────────────────────────────────────────────────────────────┐
│  Programmatic Core (core/run.py)  &  Export Engine (core/export.py)       │
└──────────────────────────────────────┬────────────────────────────────────┘
                                       │
                                       ▼
┌───────────────────────────────────────────────────────────────────────────┐
│  LangGraph Orchestrator (agents/graph.py)                                 │
│    START ──► route_intent (temp=0.0)                                      │
│                ├── complaint ──► Complaints Agent (temp=0.3)              │
│                ├── posting   ──► Content / Posting Agent (temp=0.8)       │
│                ├── funnel    ──► Funnel Agent (temp=0.2)                  │
│                └── unknown   ──► Fallback Guidance                        │
└──────────────────────────────────────┬────────────────────────────────────┘
                                       │
          ┌────────────────────────────┴────────────────────────────┐
          ▼                                                         ▼
┌──────────────────────────────┐                        ┌──────────────────────┐
│ Centralized Gemini Layer     │                        │ Local JSON Storage   │
│ models/model_factory.py      │                        │ storage/json_storage │
│ models/gemini_provider.py    │                        │ data/*.json          │
└──────────────────────────────┘                        └──────────────────────┘
```

- **Centralized LLM Layer (`models/`):** Every agent and LLM-assisted tool obtains its model exclusively via `models.model_factory.get_chat_model()`, supporting both Gemini Developer API (`GEMINI_API_KEY`) and Google Cloud Vertex AI (`GOOGLE_GENAI_USE_VERTEXAI=true`). See [docs/GEMINI_INTEGRATION.md](docs/GEMINI_INTEGRATION.md).
- **Standalone Execution (`core/export.py`, `api/app.py`):** All social media APIs and background auto-publishing schedulers were removed in Phase 3; users review, edit, copy, and export generated assets manually. See [docs/STANDALONE_WORKSPACE.md](docs/STANDALONE_WORKSPACE.md).

---

## Agents & Intelligence Modules

| Agent / Module | Temperature | Capabilities |
|---|---|---|
| **LangGraph Router** | `0.0` | Classifies plain-English prompts into `complaint`, `posting`, `funnel`, or `unknown` and routes to the matching node. |
| **Complaints Agent** | `0.3` | Logs/classifies customer complaints by category & severity, drafts empathetic responses, recommends escalation for critical risks, and computes stats. |
| **Content / Posting Agent** | `0.8` | Generates platform-optimised posts, content calendars, hashtag suggestions, email campaigns, A/B subject lines, and drip sequences; saves drafts locally. |
| **Funnel Agent** | `0.2` | Tracks leads across 8 stages (`awareness` → `advocacy`), scores prospects (`0–100`), recommends next actions, and builds nurture sequences. |
| **Audience Research** | `0.35` | Extracts website positioning signals (SSRF-guarded HTTP GET), imports CRM CSV/JSON segments, and drafts/stores audience personas. |

---

## Tech Stack

- **Backend:** Python 3.10+, FastAPI, Uvicorn, LangGraph, LangChain, `langchain-google-genai` (`google-genai`), Pydantic v2, Typer, Rich, `httpx`
- **Frontend:** React 19, TypeScript 5, Vite 6, Three.js, CSS custom properties
- **Testing & Quality:** `pytest`, `vitest`, `@testing-library/react`, `bandit`, `pip-audit`

---

## Quick Start

### 1. Backend Setup

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e ".[dev,api]"
copy .env.example .env
```

Edit `.env` and set your `GEMINI_API_KEY` (or Vertex AI configuration), then start the API server:

```powershell
.\.venv\Scripts\loopmark-agent.exe serve --host 127.0.0.1 --port 8000
```

- **Swagger API Docs:** `http://127.0.0.1:8000/docs`

### 2. Frontend Setup

```powershell
cd frontend
npm install
npm run dev
```

- **Command Center UI:** `http://127.0.0.1:5173` (Vite proxies `/api/*` to `http://127.0.0.1:8000`)

---

## Configuration

Marketing Agentic AI supports two official Google Gemini authentication paths:

1. **Gemini Developer API (Recommended for local use):**
   ```env
   LLM_PROVIDER=gemini
   GEMINI_MODEL=gemini-3.8-flash
   GEMINI_API_KEY=your-gemini-api-key-here
   ```
2. **Google Cloud Vertex AI:**
   ```env
   LLM_PROVIDER=gemini
   GEMINI_MODEL=gemini-3.8-flash
   GOOGLE_GENAI_USE_VERTEXAI=true
   GOOGLE_CLOUD_PROJECT=your-gcp-project-id
   GOOGLE_CLOUD_LOCATION=us-central1
   ```
   Requires Application Default Credentials (`gcloud auth application-default login`).

### Key Environment Variables

| Variable | Default | Description |
|---|---|---|
| `LLM_PROVIDER` | `gemini` | Active LLM provider. |
| `GEMINI_MODEL` | `gemini-3.8-flash` | Default Gemini model ID. |
| `GEMINI_API_KEY` | `""` | Gemini Developer API key (or `GOOGLE_API_KEY`). |
| `GEMINI_TEMPERATURE` | `0.7` | Default sampling temperature. |
| `GEMINI_MAX_OUTPUT_TOKENS` | unset | Optional output token cap. |
| `GEMINI_TIMEOUT` | `60.0` | Request timeout in seconds. |
| `GEMINI_MAX_RETRIES` | `3` | Retry count for transient errors. |
| `GOOGLE_GENAI_USE_VERTEXAI` | `false` | Enable Vertex AI authentication. |
| `GOOGLE_CLOUD_PROJECT` | `""` | GCP project ID for Vertex AI. |
| `GOOGLE_CLOUD_LOCATION` | `us-central1` | GCP region for Vertex AI. |
| `DATA_DIR` | `./data` | Directory for local JSON persistence. |
| `LOOPMARK_API_KEY` | `""` | Optional `X-API-Key` secret (required when binding `serve` beyond localhost). |
| `LANGCHAIN_TRACING_V2` | `false` | Opt-in LangSmith tracing (disabled by default). |
| `VITE_API_URL` | `/api` | Frontend API base URL override. |

See [docs/ENVIRONMENT_VARIABLES.md](docs/ENVIRONMENT_VARIABLES.md) for the complete reference.

---

## Usage Examples

### End-to-End CLI Workflow

```powershell
# 1. Start interactive AI chat
.\.venv\Scripts\loopmark-agent.exe chat --verbose

# 2. Check stored record counts
.\.venv\Scripts\loopmark-agent.exe stats

# 3. Export a saved campaign as an organized ZIP (or md/txt/json/csv)
.\.venv\Scripts\loopmark-agent.exe export CMPN-1234 --format zip --output ./exports
.\.venv\Scripts\loopmark-agent.exe export CMPN-1234 --format md --copy
```

### REST API Workflow (`curl`)

```bash
# 1. Check system & Gemini readiness
curl http://127.0.0.1:8000/status

# 2. Generate content via LangGraph + Gemini
curl -X POST http://127.0.0.1:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Draft a concise LinkedIn launch post for our AI analytics release."}'

# 3. Save a campaign and export it as a ZIP archive
curl -X POST http://127.0.0.1:8000/campaigns \
  -H "Content-Type: application/json" \
  -d '{"name": "Q4 Launch", "overview": "Product launch", "assets": [{"title": "LinkedIn Post", "platform": "linkedin", "content": "Introducing Q4..."}]}'

curl -L "http://127.0.0.1:8000/campaigns/<CAMPAIGN_ID>/export?format=zip" -o Q4_Launch.zip
```

### Web Command Center Workflow

1. Open `http://127.0.0.1:5173` and verify `SYS: ONLINE` and `GEMINI: ... (KEY READY)` in the top header.
2. Use **Audience Research** to save your Brand Profile or analyze a public website URL.
3. Open **Content Studio** to generate platform-formatted copy, refine it in the editor, copy to clipboard, download `.md`/`.txt`, or click **Save Campaign**.
4. Open **Campaigns** to manage saved campaigns and export individual assets or complete ZIP/Markdown/TXT/JSON/CSV packages.

---

## Campaign Export Format

Exporting a campaign with `format=zip` (`GET /campaigns/{id}/export?format=zip` or `loopmark-agent export <id> --format zip`) produces an organized archive:

```text
<Campaign_Name>/
  campaign_overview.md
  strategy.md                # included when present
  audience_research.md       # included when present
  linkedin/
    post_01.md
  instagram/
    caption_01.md
  x/
    post_01.md
  email/
    subject.txt
    body.md
  campaign_data.json
```

Supported single-file campaign formats: `md`, `txt`, `json`, `csv`, `zip`. Individual assets can be downloaded in `md` or `txt`.

---

## Data Storage Structure

All workspace data is stored locally under `DATA_DIR` (`./data` by default) via `storage/json_storage.py`:

| File | Contents |
|---|---|
| `data/campaigns.json` | Saved `MarketingCampaign` records and nested `CampaignAsset` items |
| `data/posts.json` | Draft and planned social posts (`save_post`) |
| `data/emails.json` | Saved email campaigns (`save_email_campaign`) |
| `data/complaints.json` | Logged customer complaints and resolution notes |
| `data/leads.json` | Funnel leads, scores, and stage history |
| `data/business_profile.json` | Saved brand profile injected into agent system prompts |
| `data/audience_personas.json` | Saved target audience personas |
| `data/crm_segments.json` | Imported CRM segment rows (CSV/JSON) |

---

## Security Notes

- **API Keys & Secrets:** `GEMINI_API_KEY` is excluded from `ModelConfig.__repr__()` and never exposed to the frontend. Never commit `.env` or `data/` (which may contain customer/lead PII).
- **API Access Control:** Set `LOOPMARK_API_KEY` when running `serve` beyond `127.0.0.1` / `localhost`; all endpoints except `/health` enforce `X-API-Key` via `hmac.compare_digest`.
- **SSRF Protection:** Website analysis (`tools/audience_research.py`) blocks private, loopback, and link-local IPs, validates redirects (max 5 hops), and pins TCP connections to the resolved public IP.
- **Path Traversal Prevention:** Export and asset download endpoints sanitize filenames via `core/export.py:sanitize_filename()`.
- **Prompt Injection & Data Privacy:** Untrusted website HTML/copy is truncated and treated as data during analysis; external LangSmith tracing is disabled (`LANGCHAIN_TRACING_V2=false`) by default.

See [SECURITY.md](SECURITY.md) for full details and vulnerability reporting.

---

## Development & Testing

Unit tests mock the Gemini provider so the suite runs offline without live API credentials:

```powershell
# Backend unit & integration tests (mocked Gemini)
.\.venv\Scripts\pytest.exe tests/ -v

# Security & dependency audits
.\.venv\Scripts\bandit.exe -c bandit.yaml -r .
.\.venv\Scripts\pip-audit.exe

# Frontend tests & production build
cd frontend
npm test
npm run build
```

---

## Production Deployment

A Docker Compose template and production hardening checklist (TLS termination, `LOOPMARK_API_KEY`, CORS restriction, persistent `DATA_DIR` volume) are documented in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Project Status & Known Limitations

**Status:** **Beta / Actively Developed**

- **Standalone by Design:** There is no social media OAuth, ad-platform API integration (Meta/LinkedIn/Google Ads), or automatic publishing scheduler. All generated content is reviewed and published manually.
- **Local JSON Persistence:** Storage uses local JSON files under `DATA_DIR` rather than a multi-tenant SQL database; suitable for single-user or small-team local deployments.
- **No Built-In Multi-User Auth / RBAC:** API protection relies on an optional shared `LOOPMARK_API_KEY` header.
- **Gemini Credentials Required for AI Features:** Non-LLM workspace features (campaign CRUD/export, CRM import, profile/persona storage) work without an API key, while chat and LLM-assisted analysis require a valid `GEMINI_API_KEY` or Vertex AI setup.

---

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) before opening a pull request.

---

## License

Licensed under the [MIT License](LICENSE). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for upstream attribution.

---

## Acknowledgments

- Built on the open-source foundation of [Loopmark Agent](https://github.com/loopmark-opensource/loopmark-agent).
- Powered by [LangGraph](https://github.com/langchain-ai/langgraph), [FastAPI](https://fastapi.tiangolo.com/), [Google Gemini](https://ai.google.dev/), [React](https://react.dev/), and [Three.js](https://threejs.org/).
