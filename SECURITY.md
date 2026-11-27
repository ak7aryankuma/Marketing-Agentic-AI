# Security Policy — Marketing Agentic AI

## Supported Versions

Only the latest state on the `main` branch is actively maintained.

## Security Architecture

Marketing Agentic AI is designed as a **private-by-default, standalone local workspace**:

1. **No External Social OAuth / Auto-Publishing:** All social media publishing APIs and OAuth credential flows were removed. Generated content is exported manually by the user.
2. **API Authentication (`LOOPMARK_API_KEY`):**
   - Set `LOOPMARK_API_KEY` to require an `X-API-Key` header (validated via `hmac.compare_digest`) on every REST API endpoint except `/health`.
   - `loopmark-agent serve` refuses to bind beyond `127.0.0.1` / `localhost` unless `LOOPMARK_API_KEY` is configured.
3. **SSRF Protections (`tools/audience_research.py`):**
   - Website analysis (`POST /analyze/website` and `analyze_website_for_audience`) validates `http`/`https` schemes, blocks private, loopback, and link-local IP ranges, validates redirect hops (max 5), and pins TCP connections to the resolved public IP.
4. **Path Traversal Protection (`core/export.py`):**
   - All campaign and asset download filenames are sanitized via `sanitize_filename()`, preventing directory traversal or arbitrary filesystem reads.
5. **Credential & Telemetry Hygiene:**
   - `GEMINI_API_KEY` is excluded from `ModelConfig.__repr__()` and never exposed in frontend code or error messages.
   - External LangSmith tracing (`LANGCHAIN_TRACING_V2`) is disabled (`false`) by default.

## Reporting a Vulnerability

If you discover a security vulnerability, **do not** open a public issue with exploit details. Instead:

1. Contact the repository maintainer privately with steps to reproduce, affected files, and potential impact.
2. Allow reasonable time for a fix and verification before public disclosure.

## Running Security Checks Locally

```powershell
.\.venv\Scripts\bandit.exe -c bandit.yaml -r .
.\.venv\Scripts\pip-audit.exe
.\.venv\Scripts\pytest.exe tests\test_security.py -v
```
