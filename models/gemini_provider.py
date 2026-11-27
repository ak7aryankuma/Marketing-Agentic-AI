"""Google Gemini provider implementation using langchain-google-genai."""

from __future__ import annotations

from typing import Any

from langchain_core.language_models.chat_models import BaseChatModel
from langchain_google_genai import ChatGoogleGenerativeAI

from models.model_config import (
    MissingCredentialsError,
    ModelConfig,
    ModelProviderError,
    is_placeholder_key,
)


def validate_gemini_credentials(cfg: ModelConfig) -> None:
    """Verify that either Gemini API key or Vertex AI project config is present."""
    if cfg.use_vertexai:
        if not cfg.cloud_project:
            raise MissingCredentialsError(
                "GOOGLE_GENAI_USE_VERTEXAI is enabled, but GOOGLE_CLOUD_PROJECT is not set. "
                "Set GOOGLE_CLOUD_PROJECT and GOOGLE_CLOUD_LOCATION in your .env file and configure "
                "Application Default Credentials (gcloud auth application-default login)."
            )
        return

    if is_placeholder_key(cfg.gemini_api_key):
        raise MissingCredentialsError(
            "GEMINI_API_KEY is missing or still set to a placeholder. "
            "Set GEMINI_API_KEY in your .env file (copy .env.example -> .env), or enable "
            "Vertex AI with GOOGLE_GENAI_USE_VERTEXAI=true and GOOGLE_CLOUD_PROJECT."
        )


def create_gemini_chat_model(
    cfg: ModelConfig,
    *,
    structured_schema: Any = None,
    response_mime_type: str | None = None,
) -> BaseChatModel:
    """Instantiate a configured ChatGoogleGenerativeAI model (with optional structured output)."""
    validate_gemini_credentials(cfg)

    kwargs: dict[str, Any] = {
        "model": cfg.model,
        "temperature": cfg.temperature,
        "max_retries": cfg.max_retries,
        "streaming": cfg.streaming,
    }
    if cfg.max_output_tokens is not None:
        kwargs["max_output_tokens"] = cfg.max_output_tokens
    if cfg.timeout is not None:
        kwargs["timeout"] = cfg.timeout
    if response_mime_type is not None:
        kwargs["response_mime_type"] = response_mime_type

    if cfg.use_vertexai:
        kwargs["vertexai"] = True
        kwargs["project"] = cfg.cloud_project
        kwargs["location"] = cfg.cloud_location
    else:
        kwargs["google_api_key"] = cfg.gemini_api_key

    try:
        llm: BaseChatModel = ChatGoogleGenerativeAI(**kwargs)
        if structured_schema is not None:
            return llm.with_structured_output(structured_schema)  # type: ignore[return-value]
        return llm
    except ModelProviderError:
        raise
    except Exception as exc:
        raise ModelProviderError(
            f"Failed to initialize Gemini model '{cfg.model}': {type(exc).__name__}"
        ) from exc
