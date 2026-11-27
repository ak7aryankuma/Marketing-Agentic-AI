# Google Gemini Integration — Marketing Agentic AI

## 1. Selected Integration Architecture

Marketing Agentic AI uses a centralized LLM provider layer under `models/`:

- **`models/model_config.py`** — `ModelConfig` dataclass (with masked `gemini_api_key` in `repr`), `load_model_config()`, placeholder key detection, and typed exceptions (`ModelProviderError`, `MissingCredentialsError`, `UnsupportedProviderError`).
- **`models/gemini_provider.py`** — `validate_gemini_credentials()` and `create_gemini_chat_model()` using `langchain_google_genai.ChatGoogleGenerativeAI` (`google-genai` SDK).
- **`models/model_factory.py`** — Single entry point `get_chat_model(...)` and `has_valid_credentials()` used by all agents, tools, and CLI/scheduler startup checks.

All LangGraph nodes and sub-agents (`agents/graph.py`, `agents/sub_agents.py`) and LLM-assisted tools (`tools/audience_research.py`) obtain their chat models exclusively through `get_chat_model(...)`.

---

## 2. Antigravity IDE Authentication vs. Programmatic Access

**Can this application reuse the Antigravity IDE's personal Google account subscription?**

**No.** The Antigravity IDE's built-in model session is an IDE/agent runtime capability and does not expose a documented, supported programmatic SDK or local API endpoint for external Python applications. Extracting IDE session tokens or calling undocumented internal endpoints is unsupported and insecure.

Therefore, **Marketing Agentic AI** requires one of the two officially supported Google Gemini authentication methods below.

---

## 3. Supported Authentication Methods

### Option A: Gemini Developer API (Recommended for local use)
1. Create an API key in [Google AI Studio](https://aistudio.google.com/apikey).
2. Set `GEMINI_API_KEY` in `.env` (or export `GEMINI_API_KEY` / `GOOGLE_API_KEY` in your shell).

### Option B: Google Cloud Vertex AI
1. Enable the Vertex AI API in your Google Cloud project.
2. Configure Application Default Credentials (`gcloud auth application-default login`).
3. Set in `.env`:
   ```env
   GOOGLE_GENAI_USE_VERTEXAI=true
   GOOGLE_CLOUD_PROJECT=your-gcp-project-id
   GOOGLE_CLOUD_LOCATION=us-central1
   ```

---

## 4. Required & Optional Configuration

| Variable | Default | Description |
|---|---|---|
| `LLM_PROVIDER` | `gemini` | Active LLM provider (`gemini`) |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Default Gemini model |
| `GEMINI_API_KEY` | `""` | Gemini Developer API key (or `GOOGLE_API_KEY`) |
| `GEMINI_TEMPERATURE` | `0.7` | Default sampling temperature |
| `GEMINI_MAX_OUTPUT_TOKENS` | unset | Optional max output token cap |
| `GEMINI_TIMEOUT` | `60.0` | Request timeout in seconds |
| `GEMINI_MAX_RETRIES` | `3` | Automatic retry count |
| `GEMINI_STREAMING` | `false` | Enable streaming by default |
| `GOOGLE_GENAI_USE_VERTEXAI` | `false` | Use Vertex AI instead of Gemini API key |
| `GOOGLE_CLOUD_PROJECT` | `""` | GCP project ID (required when Vertex AI is enabled) |
| `GOOGLE_CLOUD_LOCATION` | `us-central1` | GCP region for Vertex AI |

---

## 5. Switching Gemini Models

- **Via `.env`:** Set `GEMINI_MODEL=gemini-2.5-pro` (or any supported Gemini model).
- **Per-CLI session:** `loopmark-agent chat --model gemini-2.5-pro`
- **Programmatically / API:** `run_agent("...", model="gemini-2.5-pro")` or `{"model": "gemini-2.5-pro"}` on `POST /chat`.

---

## 6. Starting the Application

```powershell
cd loopmark-agent
.\.venv\Scripts\Activate.ps1
copy .env.example .env
# Edit .env and set GEMINI_API_KEY
loopmark-agent chat
```

---

## 7. Known Limitations

- Requires either a `GEMINI_API_KEY` or Google Cloud Vertex AI credentials; cannot reuse Antigravity IDE login.
- Live Gemini API execution was not run in this environment because no live `GEMINI_API_KEY` was configured; unit tests verify initialization, credentials validation, structured output, tool binding, streaming, retry forwarding, and LangGraph execution with mocks.
