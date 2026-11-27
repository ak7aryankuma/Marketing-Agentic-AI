# Branding Audit

Search performed across all tracked files for `loopmark`, `Loopmark`, `LOOPMARK`, and `Loopmark Agent`.

## Summary of Findings & Planned Actions

| Current Reference | File | Type | Planned Action |
|---|---|---|---|
| `help="Loopmark Agent — open-source LangGraph marketing CLI"` | `main.py` | Visible CLI branding | **Replace** with `"Marketing Agentic AI — LangGraph marketing CLI"` (Phase 1) |
| `MARKETING AGENT v1.0` / `Marketing Agent — Quick Stats` | `main.py` | Visible CLI branding | **Update** banner/title to `MARKETING AGENTIC AI` (Phase 1) |
| `loopmark-agent chat/stats/serve` (docstring & pip extra hint) | `main.py` | CLI command / package identifier | **Keep** in Phase 1 to match `pyproject.toml` console script |
| `LOOPMARK_API_KEY` | `main.py`, `api/app.py`, `README.md` | Environment variable name | **Keep** in Phase 1; evaluate in later config phase |
| `title="Loopmark Agent API"` | `api/app.py` | Visible API title (OpenAPI `/docs`) | **Replace** with `"Marketing Agentic AI API"` (Phase 1) |
| `pip install loopmark-agent[api]` | `api/__init__.py` | Package identifier in docstring | **Keep** in Phase 1 |
| `help="Marketing Agent — Auto-posting Scheduler"` | `scheduler.py` | Visible CLI branding | **Replace** with `"Marketing Agentic AI — Auto-posting Scheduler"` (Phase 1) |
| `# Override via DATA_DIR (e.g. Loopmark monorepo or a shared volume).` | `config.py` | Code comment | **Keep** in Phase 1 |
| `I'm your Marketing Agent.` | `agents/graph.py` | Visible fallback message | **Keep** or update safely; no `Loopmark` reference |
| `Loopmark Agent — Open-Source AI Marketing Assistant`, logo alt, links, `Open source vs hosted (Loopmark)` | `README.md` | Visible documentation & attribution | **Update** intro to `# Marketing Agentic AI` with upstream attribution (Phase 1) |
| `name = "loopmark-agent"`, `loopmark-agent = "main:app"`, `authors`, `urls` | `pyproject.toml` | Package & CLI entry point metadata | **Keep** in Phase 1 to avoid breaking editable install/CLI/CI |
| `Contributing to Loopmark Agent` & upstream links | `CONTRIBUTING.md` | Upstream contributor guide | **Keep** in Phase 1 |
| `Loopmark Agent` in `docs/DISCOVERABILITY.md`, `docs/RELEASING.md`, `docs/medium-build-marketing-agent-langgraph.md` | `docs/*.md` | Upstream docs/blog drafts | **Keep** as upstream historical/reference docs in Phase 1 |
| `Loopmark Agent`, `loopmark-opensource.github.io`, `amplifyapp.com` | `scripts/build_docs_site.py`, `site/*.html`, `site/styles.css`, `site/search-index.json`, `site/sitemap.xml`, `site/robots.txt`, `scripts/check_links.py` | Static GitHub Pages site & generator | **Keep** in Phase 1 (note: `test_docs_site.py` validates `site/` against `scripts/build_docs_site.py`) |
| `loopmark-agent` CLI & URLs | `.github/workflows/*.yml`, `.github/ISSUE_TEMPLATE/*` | Upstream CI & GitHub templates | **Keep** in Phase 1 |
| `"Loopmark"`, `loopmark.example`, `{"owner": "loopmark-opensource", "repo": "loopmark-agent"}` | `tests/test_api.py`, `tests/test_audience_tools.py`, `tests/test_business_context.py`, `tests/test_workflow_scripts.py` | Test fixtures & assertions | **Keep** in Phase 1 (do not alter existing test expectations) |
