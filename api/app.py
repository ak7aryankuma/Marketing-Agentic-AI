"""
FastAPI wrapper around the marketing agent.

Endpoints reuse `storage`, `core.run`, and the audience research helpers, so the
HTTP layer holds no agent logic of its own. OpenAPI docs are served at `/docs`.

Set `LOOPMARK_API_KEY` to require an `X-API-Key` header on every request
except `/health`. Leave it unset only when the server is bound to localhost.
"""

from __future__ import annotations

import hmac
import json
import os
from datetime import datetime
from typing import Literal

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from langchain_core.messages import AIMessage, BaseMessage, HumanMessage
from pydantic import BaseModel, Field

from config import config
from models.model_factory import has_valid_credentials

from core.export import (
    export_asset_markdown,
    export_asset_text,
    export_campaign_csv,
    export_campaign_json,
    export_campaign_markdown,
    export_campaign_text,
    export_campaign_zip,
    get_campaign,
    list_campaigns,
    sanitize_filename,
    save_campaign,
    update_campaign,
)
from models.schemas import AudiencePersona, BusinessProfile, CampaignAsset, MarketingCampaign
from storage import get_storage
from tools.audience_research import (
    UnsafeURLError,
    _enrich_site_with_social_crawl,
    assert_public_http_url,
    fetch_site_summary,
    personas_from_website,
)
from tools.audience_tools import _parse_crm_csv, _parse_crm_json, _summarize_crm_segments

API_KEY_ENV = "LOOPMARK_API_KEY"


# ─── request / response models ─────────────────────────────────────────────

class ProfileIn(BaseModel):
    product_name: str
    tagline: str = ""
    description: str = ""
    target_audience: str = ""
    brand_tone: str = ""
    website_url: str = ""
    default_cta: str = ""


class PersonaIn(BaseModel):
    name: str
    demographics: str = ""
    pain_points: str = ""
    goals: str = ""
    preferred_platforms: list[str] = Field(default_factory=list)
    messaging_angles: list[str] = Field(default_factory=list)
    source: str = "api"


class WebsiteIn(BaseModel):
    url: str


class CRMImportIn(BaseModel):
    data: str
    format: Literal["csv", "json"] = "csv"
    merge: bool = True


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatIn(BaseModel):
    message: str = Field(min_length=1)
    history: list[ChatTurn] = Field(default_factory=list)
    model: str | None = None


class ChatOut(BaseModel):
    reply: str
    intent: str


class CampaignAssetIn(BaseModel):
    title: str = ""
    platform: str = "general"
    content: str
    subject: str = ""
    hashtags: list[str] = Field(default_factory=list)
    notes: str = ""


class CampaignIn(BaseModel):
    name: str = Field(min_length=1)
    overview: str = ""
    strategy: str = ""
    audience_research: str = ""
    assets: list[CampaignAssetIn] = Field(default_factory=list)
    metadata: dict[str, str] = Field(default_factory=dict)


class CampaignUpdateIn(BaseModel):
    name: str | None = None
    overview: str | None = None
    strategy: str | None = None
    audience_research: str | None = None
    assets: list[CampaignAssetIn] | None = None
    metadata: dict[str, str] | None = None


# ─── helpers ───────────────────────────────────────────────────────────────

def require_api_key(x_api_key: str | None = Header(default=None)) -> None:
    expected = os.getenv(API_KEY_ENV)
    if not expected:
        return
    if not x_api_key or not hmac.compare_digest(x_api_key, expected):
        raise HTTPException(status_code=401, detail="Invalid or missing X-API-Key header.")


def _to_messages(history: list[ChatTurn]) -> list[BaseMessage]:
    return [
        HumanMessage(content=t.content) if t.role == "user" else AIMessage(content=t.content)
        for t in history
    ]


# ─── app ───────────────────────────────────────────────────────────────────

def create_app() -> FastAPI:
    app = FastAPI(
        title="Marketing Agentic AI API",
        description="REST API for Marketing Agentic AI.",
        version="1.0.0",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:4173",
            "http://127.0.0.1:4173",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    secured = [Depends(require_api_key)]

    @app.get("/health")
    def health() -> dict:
        return {"status": "ok"}

    @app.get("/status", dependencies=secured)
    def system_status() -> dict:
        storage = get_storage()
        gemini_ready = has_valid_credentials()
        return {
            "status": "ok",
            "gemini": {
                "provider": config.LLM_PROVIDER,
                "model": config.GEMINI_MODEL,
                "configured": gemini_ready,
                "vertexai": config.GOOGLE_GENAI_USE_VERTEXAI,
            },
            "storage": {
                "backend": "json",
                "counts": {
                    "complaints": len(storage.load_complaints()),
                    "posts": len(storage.load_posts()),
                    "leads": len(storage.load_leads()),
                    "emails": len(storage.load_emails()),
                    "campaigns": len(storage.load_campaigns()),
                    "personas": len(storage.load_audience_personas()),
                    "crm_segments": len(storage.load_crm_segments()),
                    "has_business_profile": storage.load_business_profile() is not None,
                },
            },
            "agents": [
                {"id": "complaints", "name": "Complaints Agent", "available": gemini_ready},
                {"id": "posting", "name": "Content / Posting Agent", "available": gemini_ready},
                {"id": "funnel", "name": "Funnel Agent", "available": gemini_ready},
                {"id": "audience_research", "name": "Audience Research", "available": True},
            ],
        }

    @app.get("/posts", dependencies=secured)
    def list_saved_posts(limit: int = Query(default=100, ge=1, le=500)) -> list[dict]:
        return get_storage().load_posts()[:limit]

    @app.get("/emails", dependencies=secured)
    def list_saved_emails(limit: int = Query(default=100, ge=1, le=500)) -> list[dict]:
        return get_storage().load_emails()[:limit]

    @app.get("/complaints", dependencies=secured)
    def list_saved_complaints(limit: int = Query(default=100, ge=1, le=500)) -> list[dict]:
        return get_storage().load_complaints()[:limit]

    @app.get("/leads", dependencies=secured)
    def list_saved_leads(limit: int = Query(default=100, ge=1, le=500)) -> list[dict]:
        return get_storage().load_leads()[:limit]

    @app.get("/crm/segments", dependencies=secured)
    def list_crm_segments(limit: int = Query(default=200, ge=1, le=1000)) -> list[dict]:
        return get_storage().load_crm_segments()[:limit]

    @app.get("/profile", dependencies=secured)
    def get_profile() -> dict:
        profile = get_storage().load_business_profile()
        if not profile:
            raise HTTPException(status_code=404, detail="No business profile saved yet.")
        return profile

    @app.put("/profile", dependencies=secured)
    def put_profile(body: ProfileIn) -> dict:
        profile = BusinessProfile(**body.model_dump(), updated_at=datetime.utcnow())
        data = profile.model_dump(mode="json")
        get_storage().save_business_profile(data)
        return data

    @app.get("/personas", dependencies=secured)
    def list_personas(limit: int = Query(default=50, ge=1, le=500)) -> list[dict]:
        return get_storage().load_audience_personas()[:limit]

    @app.post("/personas", status_code=201, dependencies=secured)
    def create_persona(body: PersonaIn) -> dict:
        persona = AudiencePersona(**body.model_dump()).model_dump(mode="json")
        storage = get_storage()
        personas = storage.load_audience_personas()
        personas.append(persona)
        storage.save_audience_personas(personas)
        return persona

    @app.post("/analyze/website", dependencies=secured)
    def analyze_website(body: WebsiteIn) -> dict:
        try:
            assert_public_http_url(body.url)
            site = fetch_site_summary(body.url)
        except UnsafeURLError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        if site.get("error") and "public address" in site["error"].lower():
            raise HTTPException(status_code=422, detail=site["error"])
        site = _enrich_site_with_social_crawl(site)
        profile = get_storage().load_business_profile() or {}
        research = personas_from_website(
            site,
            product_name=profile.get("product_name"),
            existing_audience=profile.get("target_audience"),
        )
        return {"site": site, "research": research}

    @app.post("/crm/import", dependencies=secured)
    def crm_import(body: CRMImportIn) -> dict:
        try:
            contacts = _parse_crm_csv(body.data) if body.format == "csv" else _parse_crm_json(body.data)
        except (ValueError, json.JSONDecodeError) as exc:
            raise HTTPException(status_code=422, detail=f"Failed to parse CRM data: {exc}")
        if not contacts:
            raise HTTPException(status_code=422, detail="No contacts found in the provided data.")

        storage = get_storage()
        existing = storage.load_crm_segments() if body.merge else []
        existing.extend(c.model_dump() for c in contacts)
        storage.save_crm_segments(existing)

        segments: dict[str, int] = {}
        for c in contacts:
            segments[c.segment or "general"] = segments.get(c.segment or "general", 0) + 1
        return {
            "imported": len(contacts),
            "total": len(existing),
            "segments": segments,
            "summary": _summarize_crm_segments(contacts),
        }

    @app.post("/chat", response_model=ChatOut, dependencies=secured)
    def chat(body: ChatIn) -> ChatOut:
        from core.run import run_agent

        result = run_agent(body.message, history=_to_messages(body.history), model=body.model)
        return ChatOut(reply=str(result.reply), intent=result.intent)

    @app.get("/campaigns", dependencies=secured)
    def get_campaigns(limit: int = Query(default=50, ge=1, le=500)) -> list[dict]:
        return list_campaigns()[:limit]

    @app.post("/campaigns", status_code=201, dependencies=secured)
    def create_campaign(body: CampaignIn) -> dict:
        assets = [CampaignAsset(**a.model_dump()) for a in body.assets]
        campaign = MarketingCampaign(
            name=body.name,
            overview=body.overview,
            strategy=body.strategy,
            audience_research=body.audience_research,
            assets=assets,
            metadata=body.metadata,
        ).model_dump(mode="json")
        return save_campaign(campaign)

    @app.get("/campaigns/{campaign_id}", dependencies=secured)
    def read_campaign(campaign_id: str) -> dict:
        campaign = get_campaign(campaign_id)
        if not campaign:
            raise HTTPException(status_code=404, detail="Campaign not found.")
        return campaign

    @app.put("/campaigns/{campaign_id}", dependencies=secured)
    def edit_campaign(campaign_id: str, body: CampaignUpdateIn) -> dict:
        updates = body.model_dump(exclude_none=True)
        if "assets" in updates:
            updates["assets"] = [
                CampaignAsset(**a).model_dump(mode="json") for a in updates["assets"]
            ]
        updated = update_campaign(campaign_id, updates)
        if not updated:
            raise HTTPException(status_code=404, detail="Campaign not found.")
        return updated

    @app.get("/campaigns/{campaign_id}/export", dependencies=secured)
    def export_campaign_endpoint(
        campaign_id: str,
        format: Literal["zip", "md", "txt", "json", "csv"] = Query(default="zip"),
    ) -> Response:
        campaign = get_campaign(campaign_id)
        if not campaign:
            raise HTTPException(status_code=404, detail="Campaign not found.")
        base = sanitize_filename(campaign.get("name") or campaign_id, default="campaign")
        if format == "zip":
            payload = export_campaign_zip(campaign)
            return Response(
                content=payload,
                media_type="application/zip",
                headers={"Content-Disposition": f'attachment; filename="{base}.zip"'},
            )
        if format == "md":
            return Response(
                content=export_campaign_markdown(campaign),
                media_type="text/markdown; charset=utf-8",
                headers={"Content-Disposition": f'attachment; filename="{base}.md"'},
            )
        if format == "txt":
            return Response(
                content=export_campaign_text(campaign),
                media_type="text/plain; charset=utf-8",
                headers={"Content-Disposition": f'attachment; filename="{base}.txt"'},
            )
        if format == "csv":
            return Response(
                content=export_campaign_csv(campaign),
                media_type="text/csv; charset=utf-8",
                headers={"Content-Disposition": f'attachment; filename="{base}.csv"'},
            )
        return Response(
            content=export_campaign_json(campaign),
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="{base}.json"'},
        )

    @app.get("/campaigns/{campaign_id}/assets/{asset_id}/download", dependencies=secured)
    def download_asset(
        campaign_id: str,
        asset_id: str,
        format: Literal["md", "txt"] = Query(default="md"),
    ) -> Response:
        campaign = get_campaign(campaign_id)
        if not campaign:
            raise HTTPException(status_code=404, detail="Campaign not found.")
        asset = next((a for a in campaign.get("assets") or [] if a.get("id") == asset_id), None)
        if not asset:
            raise HTTPException(status_code=404, detail="Asset not found.")
        base = sanitize_filename(asset.get("title") or asset_id, default="asset")
        if format == "txt":
            return Response(
                content=export_asset_text(asset),
                media_type="text/plain; charset=utf-8",
                headers={"Content-Disposition": f'attachment; filename="{base}.txt"'},
            )
        return Response(
            content=export_asset_markdown(asset),
            media_type="text/markdown; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="{base}.md"'},
        )

    return app


app = create_app()
