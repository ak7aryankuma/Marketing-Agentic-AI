"""Centralized factory for obtaining chat models across Marketing Agentic AI."""

from __future__ import annotations

from typing import Any

from langchain_core.language_models.chat_models import BaseChatModel

from models.gemini_provider import create_gemini_chat_model, validate_gemini_credentials
from models.model_config import (
    MissingCredentialsError,
    UnsupportedProviderError,
    load_model_config,
)


def get_chat_model(
    *,
    model: str | None = None,
    temperature: float | None = None,
    max_output_tokens: int | None = None,
    timeout: float | None = None,
    max_retries: int | None = None,
    streaming: bool | None = None,
    api_key: str | None = None,
    structured_schema: Any = None,
    response_mime_type: str | None = None,
) -> BaseChatModel:
    """Return a configured chat model from the active LLM provider."""
    cfg = load_model_config(
        model=model,
        temperature=temperature,
        max_output_tokens=max_output_tokens,
        timeout=timeout,
        max_retries=max_retries,
        streaming=streaming,
        api_key=api_key,
    )

    if cfg.provider != "gemini":
        raise UnsupportedProviderError(
            f"Unsupported LLM_PROVIDER '{cfg.provider}'. Supported providers: gemini."
        )

    return create_gemini_chat_model(
        cfg,
        structured_schema=structured_schema,
        response_mime_type=response_mime_type,
    )


def has_valid_credentials(*, api_key: str | None = None) -> bool:
    """Return True when the configured LLM provider has non-placeholder credentials."""
    try:
        cfg = load_model_config(api_key=api_key)
        if cfg.provider != "gemini":
            return False
        validate_gemini_credentials(cfg)
        return True
    except MissingCredentialsError:
        return False
