"""Unit tests for the centralized Gemini model provider and factory."""

from __future__ import annotations

from unittest.mock import MagicMock

import pytest
from langchain_core.messages import AIMessage
from langchain_core.tools import tool
from pydantic import BaseModel

from config import config
from models import (
    MissingCredentialsError,
    ModelConfig,
    ModelProviderError,
    UnsupportedProviderError,
    get_chat_model,
    has_valid_credentials,
)
from models import gemini_provider


class _SampleOutput(BaseModel):
    headline: str
    score: int


@tool
def _dummy_tool(topic: str) -> str:
    """Return a sample topic string."""
    return f"topic:{topic}"


def test_gemini_api_key_initialization(monkeypatch):
    captured = {}

    class FakeGemini:
        def __init__(self, **kwargs):
            captured.update(kwargs)

    monkeypatch.setattr(gemini_provider, "ChatGoogleGenerativeAI", FakeGemini)
    monkeypatch.setattr(config, "LLM_PROVIDER", "gemini")
    monkeypatch.setattr(config, "GEMINI_MODEL", "gemini-2.5-flash")
    monkeypatch.setattr(config, "GEMINI_API_KEY", "AIzaFakeTestKey123")
    monkeypatch.setattr(config, "GOOGLE_GENAI_USE_VERTEXAI", False)

    llm = get_chat_model(temperature=0.4, max_output_tokens=1024, timeout=45.0, max_retries=5)
    assert isinstance(llm, FakeGemini)
    assert captured["model"] == "gemini-2.5-flash"
    assert captured["temperature"] == 0.4
    assert captured["max_output_tokens"] == 1024
    assert captured["timeout"] == 45.0
    assert captured["max_retries"] == 5
    assert captured["google_api_key"] == "AIzaFakeTestKey123"


def test_vertex_ai_initialization(monkeypatch):
    captured = {}

    class FakeGemini:
        def __init__(self, **kwargs):
            captured.update(kwargs)

    monkeypatch.setattr(gemini_provider, "ChatGoogleGenerativeAI", FakeGemini)
    monkeypatch.setattr(config, "LLM_PROVIDER", "gemini")
    monkeypatch.setattr(config, "GEMINI_API_KEY", "")
    monkeypatch.setattr(config, "GOOGLE_GENAI_USE_VERTEXAI", True)
    monkeypatch.setattr(config, "GOOGLE_CLOUD_PROJECT", "my-gcp-project")
    monkeypatch.setattr(config, "GOOGLE_CLOUD_LOCATION", "us-central1")

    get_chat_model(model="gemini-2.5-pro")
    assert captured["vertexai"] is True
    assert captured["project"] == "my-gcp-project"
    assert captured["location"] == "us-central1"
    assert "google_api_key" not in captured


def test_missing_credentials_raises(monkeypatch):
    monkeypatch.setattr(config, "GEMINI_API_KEY", "")
    monkeypatch.setattr(config, "GOOGLE_GENAI_USE_VERTEXAI", False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("GOOGLE_API_KEY", raising=False)

    assert not has_valid_credentials()
    with pytest.raises(MissingCredentialsError):
        get_chat_model()


def test_placeholder_credentials_rejected(monkeypatch):
    monkeypatch.setattr(config, "GEMINI_API_KEY", "your-gemini-api-key-here")
    monkeypatch.setattr(config, "GOOGLE_GENAI_USE_VERTEXAI", False)

    assert not has_valid_credentials()
    with pytest.raises(MissingCredentialsError):
        get_chat_model()


def test_vertex_missing_project_raises(monkeypatch):
    monkeypatch.setattr(config, "GOOGLE_GENAI_USE_VERTEXAI", True)
    monkeypatch.setattr(config, "GOOGLE_CLOUD_PROJECT", "")
    monkeypatch.delenv("GOOGLE_CLOUD_PROJECT", raising=False)

    with pytest.raises(MissingCredentialsError):
        get_chat_model()


def test_unsupported_provider_raises(monkeypatch):
    monkeypatch.setattr(config, "LLM_PROVIDER", "unknown-provider")
    with pytest.raises(UnsupportedProviderError):
        get_chat_model()


def test_invalid_init_does_not_leak_api_key(monkeypatch):
    secret = "AIzaSuperSecretDoNotLeak"

    class FailingGemini:
        def __init__(self, **kwargs):
            raise ValueError(f"bad key: {secret}")

    monkeypatch.setattr(gemini_provider, "ChatGoogleGenerativeAI", FailingGemini)
    monkeypatch.setattr(config, "GEMINI_API_KEY", secret)
    monkeypatch.setattr(config, "GOOGLE_GENAI_USE_VERTEXAI", False)

    with pytest.raises(ModelProviderError) as exc_info:
        get_chat_model()
    assert secret not in str(exc_info.value)


def test_structured_output_tool_calling_and_streaming(monkeypatch):
    mock_structured = MagicMock()
    mock_structured.invoke.return_value = _SampleOutput(headline="Launch Day", score=95)

    mock_llm = MagicMock()
    mock_llm.with_structured_output.return_value = mock_structured
    mock_llm.bind_tools.return_value = mock_llm
    mock_llm.invoke.return_value = AIMessage(content="Hello from Gemini")
    mock_llm.stream.return_value = iter([AIMessage(content="Hello "), AIMessage(content="Gemini")])

    monkeypatch.setattr(gemini_provider, "ChatGoogleGenerativeAI", lambda **kwargs: mock_llm)
    monkeypatch.setattr(config, "GEMINI_API_KEY", "AIzaValidTestKey")
    monkeypatch.setattr(config, "GOOGLE_GENAI_USE_VERTEXAI", False)

    # Structured output
    structured = get_chat_model(structured_schema=_SampleOutput)
    res = structured.invoke("Summarize")
    assert res.headline == "Launch Day"
    mock_llm.with_structured_output.assert_called_once_with(_SampleOutput)

    # Standard invoke, tool binding, and streaming
    llm = get_chat_model(streaming=True)
    bound = llm.bind_tools([_dummy_tool])
    assert bound.invoke("hi").content == "Hello from Gemini"
    chunks = [c.content for c in llm.stream("hi")]
    assert chunks == ["Hello ", "Gemini"]


def test_model_config_repr_hides_api_key():
    cfg = ModelConfig(gemini_api_key="AIzaSecretValue")
    assert "AIzaSecretValue" not in repr(cfg)


def test_audience_research_uses_centralized_get_chat_model(monkeypatch):
    import json
    from tools import audience_research

    payload = {
        "suggested_target_audience": "B2B SaaS marketing teams",
        "what_they_do": "AI marketing automation",
        "suggested_business_goals": "Increase qualified leads",
        "suggested_audience_engagement": "LinkedIn thought leadership",
        "personas": [
            {
                "name": "Growth Lead",
                "description": "Manages demand gen",
                "demographics": "B2B SaaS, 28-45",
                "pain_points": ["Manual campaign work"],
                "goals": ["Scale content"],
                "platforms": ["linkedin", "email"],
            }
        ],
    }
    mock_llm = MagicMock()
    mock_llm.invoke.return_value = AIMessage(content=json.dumps(payload))

    monkeypatch.setattr("models.model_factory.has_valid_credentials", lambda: True)
    monkeypatch.setattr("models.model_factory.get_chat_model", lambda **kwargs: mock_llm)

    res = audience_research._analyze_with_llm("SaaS marketing platform", "Acme", "https://acme.example")
    assert res is not None
    assert res["personas"][0]["name"] == "Growth Lead"
    mock_llm.invoke.assert_called_once()


def test_audience_research_no_duplicate_llm_calls_and_fallback(monkeypatch):
    import json
    from tools import audience_research

    site = {
        "url": "https://acme.example",
        "title": "Acme | AI Marketing",
        "description": "AI marketing automation for B2B teams.",
        "headings": "Scale your marketing",
        "subheadings": "Content · Funnel",
        "paragraphs": ["Acme helps B2B teams automate content and grow pipeline."],
    }
    payload = {
        "suggested_target_audience": "B2B marketing teams",
        "what_they_do": "AI marketing automation",
        "suggested_business_goals": "Grow pipeline",
        "suggested_audience_engagement": "LinkedIn posts",
        "personas": [
            {
                "name": "VP Marketing",
                "description": "Leads demand gen",
                "demographics": "B2B, 30-50",
                "pain_points": ["Limited bandwidth"],
                "goals": ["Pipeline growth"],
                "platforms": ["linkedin"],
            }
        ],
    }
    mock_llm = MagicMock()
    mock_llm.invoke.return_value = AIMessage(content=json.dumps(payload))

    monkeypatch.setattr("models.model_factory.has_valid_credentials", lambda: True)
    monkeypatch.setattr("models.model_factory.get_chat_model", lambda **kwargs: mock_llm)

    result = audience_research.personas_from_website(site, product_name="Acme")
    assert result["analysis_source"] == "llm"
    assert mock_llm.invoke.call_count == 1

    # Fallback when credentials are missing
    monkeypatch.setattr("models.model_factory.has_valid_credentials", lambda: False)
    fallback_res = audience_research.personas_from_website(site, product_name="Acme")
    assert fallback_res["analysis_source"] == "website_content"
    assert mock_llm.invoke.call_count == 1
