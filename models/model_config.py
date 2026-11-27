"""Centralized LLM configuration and provider exceptions."""

from __future__ import annotations

import os
from dataclasses import dataclass, field

DEFAULT_GEMINI_MODEL = "gemini-3.8-flash"

_PLACEHOLDER_KEYS = (
    "your-gemini-api-key-here",
    "your-api-key",
    "sk-...",
)


class ModelProviderError(RuntimeError):
    """Base exception for LLM provider configuration and initialization failures."""


class MissingCredentialsError(ModelProviderError):
    """Raised when required provider credentials are missing or placeholders."""


class UnsupportedProviderError(ModelProviderError):
    """Raised when an unsupported LLM_PROVIDER is configured."""


@dataclass
class ModelConfig:
    """Resolved model configuration for a single LLM instantiation."""

    provider: str = "gemini"
    model: str = DEFAULT_GEMINI_MODEL
    temperature: float = 0.7
    max_output_tokens: int | None = None
    timeout: float | None = 60.0
    max_retries: int = 3
    streaming: bool = False
    gemini_api_key: str = field(default="", repr=False)
    use_vertexai: bool = False
    cloud_project: str = ""
    cloud_location: str = "us-central1"


def is_placeholder_key(value: str | None) -> bool:
    """Return True if an API key is empty or an obvious placeholder."""
    if not value or not value.strip():
        return True
    cleaned = value.strip().lower()
    return any(cleaned.startswith(p) or cleaned == p for p in _PLACEHOLDER_KEYS)


def load_model_config(
    *,
    model: str | None = None,
    temperature: float | None = None,
    max_output_tokens: int | None = None,
    timeout: float | None = None,
    max_retries: int | None = None,
    streaming: bool | None = None,
    api_key: str | None = None,
) -> ModelConfig:
    """Build a ModelConfig from config.py/environment with optional per-call overrides."""
    from config import config

    provider = (getattr(config, "LLM_PROVIDER", None) or os.getenv("LLM_PROVIDER", "gemini")).strip().lower()
    resolved_model = model or getattr(config, "GEMINI_MODEL", None) or os.getenv("GEMINI_MODEL", DEFAULT_GEMINI_MODEL)

    if temperature is not None:
        resolved_temp = float(temperature)
    else:
        resolved_temp = float(getattr(config, "GEMINI_TEMPERATURE", 0.7))

    if max_output_tokens is not None:
        resolved_max_tokens: int | None = max_output_tokens
    else:
        resolved_max_tokens = getattr(config, "GEMINI_MAX_OUTPUT_TOKENS", None)

    resolved_timeout = timeout if timeout is not None else getattr(config, "GEMINI_TIMEOUT", 60.0)
    resolved_retries = max_retries if max_retries is not None else int(getattr(config, "GEMINI_MAX_RETRIES", 3))
    resolved_streaming = streaming if streaming is not None else bool(getattr(config, "GEMINI_STREAMING", False))

    resolved_key = (
        api_key
        if api_key is not None
        else (getattr(config, "GEMINI_API_KEY", "") or os.getenv("GEMINI_API_KEY", "") or os.getenv("GOOGLE_API_KEY", ""))
    )

    use_vertexai = bool(getattr(config, "GOOGLE_GENAI_USE_VERTEXAI", False))
    cloud_project = getattr(config, "GOOGLE_CLOUD_PROJECT", "") or os.getenv("GOOGLE_CLOUD_PROJECT", "")
    cloud_location = getattr(config, "GOOGLE_CLOUD_LOCATION", "") or os.getenv("GOOGLE_CLOUD_LOCATION", "us-central1")

    return ModelConfig(
        provider=provider,
        model=resolved_model,
        temperature=resolved_temp,
        max_output_tokens=resolved_max_tokens,
        timeout=resolved_timeout,
        max_retries=resolved_retries,
        streaming=resolved_streaming,
        gemini_api_key=resolved_key.strip() if resolved_key else "",
        use_vertexai=use_vertexai,
        cloud_project=cloud_project.strip(),
        cloud_location=cloud_location.strip() or "us-central1",
    )
