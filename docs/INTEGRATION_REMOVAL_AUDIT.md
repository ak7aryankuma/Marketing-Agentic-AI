# Integration & Auto-Publishing Removal Audit

> Conducted during **Phase 3** prior to removing external social integrations and automatic publishing.

## 1. Inventory of External Integrations & Publishing Components

| Component / File | What Exists | Action |
|---|---|---|
| `tools/publisher_tools.py` | `post_to_twitter`, `post_to_linkedin`, `schedule_via_buffer`, `get_buffer_profiles`, `publish_scheduled_posts`, `get_posting_status`, OAuth 1.0a signing, Buffer/LinkedIn/Twitter HTTP clients | **Remove** module completely |
| `scheduler.py` | Background/cron auto-posting daemon (`schedule` loop, `_integration_status`, `_run_once` calling `publish_scheduled_posts`) | **Remove** module completely |
| `credentials/` (`__init__.py`, `base.py`, `env_credentials.py`) | `CredentialsProtocol` & `EnvCredentials` reading `TWITTER_*`, `LINKEDIN_*`, `BUFFER_ACCESS_TOKEN` | **Remove** package completely |
| `agents/sub_agents.py` | Imports `PUBLISHER_TOOLS` and attaches them to `build_posting_agent()` | **Remove** `PUBLISHER_TOOLS` import & attachment; preserve `POSTING_TOOLS`, `EMAIL_TOOLS`, `AUDIENCE_TOOLS` |
| `prompts/templates.py` | `POSTING_SYSTEM` auto-posting workflow (`post_to_twitter`, `post_to_linkedin`, `schedule_via_buffer`, `get_buffer_profiles`) | **Refactor** to manual review & export workflow; preserve platform guidelines (Twitter/X, LinkedIn, Instagram, Facebook, blog, email) |
| `.env.example` | `TWITTER_API_KEY`, `TWITTER_API_SECRET`, `TWITTER_ACCESS_TOKEN`, `TWITTER_ACCESS_SECRET`, `LINKEDIN_ACCESS_TOKEN`, `LINKEDIN_PERSON_ID`, `BUFFER_ACCESS_TOKEN` | **Remove** all social/OAuth/Buffer variables; preserve Gemini & optional LangSmith config |
| `pyproject.toml` & `requirements.txt` | `schedule>=1.2.0` (only used by `scheduler.py`), `py-modules = ["config", "main", "scheduler"]`, `credentials*` in `packages.find` | **Remove** `schedule>=1.2.0`, `"scheduler"` from `py-modules`, and `"credentials*"` from `packages.find` |
| `tests/test_publisher_tools.py`, `tests/test_scheduler.py`, `tests/test_credentials.py` | Unit tests for removed publisher tools, scheduler, and social credentials | **Remove** obsolete test files; replace with standalone workspace, campaign storage, export, and no-auto-publish regression tests |
| `api/app.py` | No direct publishing routes, but lacks campaign persistence & manual export endpoints | **Preserve** existing routes (`/health`, `/profile`, `/personas`, `/analyze/website`, `/crm/import`, `/chat`); **Add** campaign CRUD & export endpoints |
| `main.py` | Interactive Rich CLI (`chat`, `stats`, `serve`) | **Preserve** CLI; **Add** local campaign stats/export support |
| `tools/social_tools.py` | Content generation guidelines (`TWITTER`, `LINKEDIN`, `INSTAGRAM`, `FACEBOOK`, `BLOG`, `EMAIL`), `save_post`, `list_posts`, `generate_content_calendar`, `get_hashtag_suggestions` | **Preserve** as local planning & content generation tools (no auto-publishing) |
| `tools/email_tools.py`, `tools/complaint_tools.py`, `tools/funnel_tools.py`, `tools/audience_tools.py`, `tools/audience_research.py` | Core marketing tools & SSRF-guarded website audience research | **Preserve** intact |
| `storage/json_storage.py`, `storage/base.py`, `models/schemas.py` | Local JSON persistence under `DATA_DIR` | **Preserve** existing entities; **Extend** with local `campaigns.json` storage for campaign history |

## 2. Preserved Marketing Capabilities

- **Complaints Agent:** Log, list, draft empathetic responses, resolve, and track complaint stats.
- **Posting / Content Agent:** Platform-specific content generation (LinkedIn, X/Twitter, Instagram, Facebook, blog, email), content calendars (planning only), hashtags, email campaigns, A/B subject lines, drip sequences, audience research, and personas.
- **Funnel Agent:** Lead management, scoring, stage transitions, funnel metrics, and nurture sequences.
- **Gemini Model Layer:** Centralized `models/model_factory.py` + `models/gemini_provider.py` + `models/model_config.py`.
- **Frontend:** There is no interactive web frontend app in this repository (only the Rich CLI in `main.py`, FastAPI `/docs`, and the static GitHub Pages docs in `site/`). CLI and API actions for copy/download/export/save/history will be provided cleanly.
