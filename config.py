from __future__ import annotations

import os
from dotenv import load_dotenv

load_dotenv()


def _optional_int(name: str) -> int | None:
    raw = os.getenv(name, "").strip()
    return int(raw) if raw else None


class Config:
    LLM_PROVIDER: str = os.getenv("LLM_PROVIDER", "gemini")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY", "")
    GEMINI_TEMPERATURE: float = float(os.getenv("GEMINI_TEMPERATURE", "0.7"))
    GEMINI_MAX_OUTPUT_TOKENS: int | None = _optional_int("GEMINI_MAX_OUTPUT_TOKENS")
    GEMINI_TIMEOUT: float = float(os.getenv("GEMINI_TIMEOUT", "60.0"))
    GEMINI_MAX_RETRIES: int = int(os.getenv("GEMINI_MAX_RETRIES", "3"))
    GEMINI_STREAMING: bool = os.getenv("GEMINI_STREAMING", "false").lower() == "true"

    # Optional Vertex AI authentication
    GOOGLE_GENAI_USE_VERTEXAI: bool = os.getenv("GOOGLE_GENAI_USE_VERTEXAI", "false").lower() == "true"
    GOOGLE_CLOUD_PROJECT: str = os.getenv("GOOGLE_CLOUD_PROJECT", "")
    GOOGLE_CLOUD_LOCATION: str = os.getenv("GOOGLE_CLOUD_LOCATION", "us-central1")

    # LangSmith
    LANGCHAIN_TRACING_V2: bool = os.getenv("LANGCHAIN_TRACING_V2", "false").lower() == "true"
    LANGCHAIN_PROJECT: str = os.getenv("LANGCHAIN_PROJECT", "marketing-agent")

    # Data persistence: cwd/data by default so pip-installed CLI writes beside the user.
    # Override via DATA_DIR (e.g. Loopmark monorepo or a shared volume).
    DATA_DIR: str = os.getenv("DATA_DIR", os.path.join(os.getcwd(), "data"))
    COMPLAINTS_FILE: str = os.path.join(DATA_DIR, "complaints.json")
    LEADS_FILE: str = os.path.join(DATA_DIR, "leads.json")
    POSTS_FILE: str = os.path.join(DATA_DIR, "posts.json")
    EMAILS_FILE: str = os.path.join(DATA_DIR, "emails.json")
    BUSINESS_PROFILE_FILE: str = os.path.join(DATA_DIR, "business_profile.json")
    AUDIENCE_PERSONAS_FILE: str = os.path.join(DATA_DIR, "audience_personas.json")
    CRM_SEGMENTS_FILE: str = os.path.join(DATA_DIR, "crm_segments.json")
    CAMPAIGNS_FILE: str = os.path.join(DATA_DIR, "campaigns.json")


config = Config()
