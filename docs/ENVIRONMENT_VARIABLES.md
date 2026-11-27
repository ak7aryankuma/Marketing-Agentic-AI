# Environment Variables Reference — Marketing Agentic AI

All configuration is loaded via `python-dotenv` in `config.py` and `models/model_config.py`. Copy `.env.example` to `.env` for local development. **Never commit `.env` to version control.**

## LLM & Google Gemini

| Variable | Default | Required | Description |
|---|---|---|---|
| `LLM_PROVIDER` | `gemini` | No | Active LLM provider (`gemini` is currently supported). |
| `GEMINI_MODEL` | `gemini-3.8-flash` | No | Default Gemini model ID (can also be overridden per request). |
| `GEMINI_API_KEY` | `""` | Yes (unless Vertex AI) | Google AI Studio / Gemini Developer API key. |
| `GOOGLE_API_KEY` | `""` | No | Alternative env var fallback for `GEMINI_API_KEY`. |
| `GEMINI_TEMPERATURE` | `0.7` | No | Default sampling temperature (agents override per role: `0.0` router, `0.3` complaints, `0.8` posting, `0.2` funnel). |
| `GEMINI_MAX_OUTPUT_TOKENS` | unset | No | Optional maximum output tokens per model call. |
| `GEMINI_TIMEOUT` | `60.0` | No | Request timeout in seconds. |
| `GEMINI_MAX_RETRIES` | `3` | No | Maximum automatic retries on transient API errors. |
| `GEMINI_STREAMING` | `false` | No | Enable streaming mode by default (`true` / `false`). |

## Vertex AI (Alternative to `GEMINI_API_KEY`)

| Variable | Default | Required | Description |
|---|---|---|---|
| `GOOGLE_GENAI_USE_VERTEXAI` | `false` | No | Set to `true` to authenticate via Google Cloud Vertex AI + ADC instead of an API key. |
| `GOOGLE_CLOUD_PROJECT` | `""` | Yes if Vertex AI enabled | Google Cloud project ID. |
| `GOOGLE_CLOUD_LOCATION` | `us-central1` | No | Google Cloud region for Vertex AI endpoints. |

## Storage, Security & Telemetry

| Variable | Default | Required | Description |
|---|---|---|---|
| `DATA_DIR` | `./data` | No | Directory for local JSON persistence (`complaints.json`, `leads.json`, `posts.json`, `emails.json`, `campaigns.json`, `business_profile.json`, `audience_personas.json`, `crm_segments.json`). |
| `LOOPMARK_API_KEY` | `""` | Recommended for non-localhost | Shared secret required in `X-API-Key` header on all FastAPI endpoints except `/health`. Mandatory when binding `serve` beyond `127.0.0.1` / `localhost`. |
| `LANGCHAIN_TRACING_V2` | `false` | No | Opt-in LangSmith tracing. Disabled by default so no prompts leave your machine unless explicitly enabled. |
| `LANGCHAIN_API_KEY` | `""` | No | LangSmith API key (used only if `LANGCHAIN_TRACING_V2=true`). |
| `LANGCHAIN_PROJECT` | `marketing-agent` | No | LangSmith project name. |

## Frontend (`frontend/.env`)

| Variable | Default | Required | Description |
|---|---|---|---|
| `VITE_API_URL` | `/api` | No | Backend base URL for the React app. Defaults to `/api` (proxied to `http://127.0.0.1:8000` by Vite dev server). |
