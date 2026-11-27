"""Local campaign persistence, manual export (MD, TXT, JSON, CSV, ZIP), and clipboard helpers."""

from __future__ import annotations

import csv
import io
import json
import re
import shutil
import subprocess
import sys
import zipfile
from typing import Any

from storage import get_storage
from utils.clock import utcnow

_SAFE_NAME_RE = re.compile(r"[^A-Za-z0-9._-]+")


def sanitize_filename(name: str, default: str = "export") -> str:
    """Return a safe single-segment filename with no path traversal characters."""
    cleaned = _SAFE_NAME_RE.sub("_", (name or "").strip()).strip("._-")
    if not cleaned or cleaned in (".", ".."):
        return default
    return cleaned[:80]


# ─── Local Campaign Storage ──────────────────────────────────────────────────

def list_campaigns() -> list[dict[str, Any]]:
    return get_storage().load_campaigns()


def get_campaign(campaign_id: str) -> dict[str, Any] | None:
    for item in list_campaigns():
        if item.get("id") == campaign_id:
            return item
    return None


def save_campaign(campaign: dict[str, Any]) -> dict[str, Any]:
    campaigns = list_campaigns()
    campaigns.append(campaign)
    get_storage().save_campaigns(campaigns)
    return campaign


def update_campaign(campaign_id: str, updates: dict[str, Any]) -> dict[str, Any] | None:
    campaigns = list_campaigns()
    for idx, item in enumerate(campaigns):
        if item.get("id") == campaign_id:
            updated = {**item, **updates, "id": campaign_id, "updated_at": utcnow().isoformat()}
            campaigns[idx] = updated
            get_storage().save_campaigns(campaigns)
            return updated
    return None


# ─── Asset & Campaign Formatters ─────────────────────────────────────────────

def export_asset_markdown(asset: dict[str, Any]) -> str:
    platform = (asset.get("platform") or "general").upper()
    title = asset.get("title") or f"{platform} Asset"
    lines = [f"# {title}", f"**Platform:** {platform}", ""]
    if asset.get("subject"):
        lines.extend([f"**Subject:** {asset['subject']}", ""])
    lines.append(asset.get("content", ""))
    hashtags = asset.get("hashtags") or []
    if hashtags:
        tags = " ".join(f"#{t.lstrip('#')}" for t in hashtags)
        lines.extend(["", f"**Hashtags:** {tags}"])
    if asset.get("notes"):
        lines.extend(["", f"**Notes:** {asset['notes']}"])
    return "\n".join(lines).rstrip() + "\n"


def export_asset_text(asset: dict[str, Any]) -> str:
    parts: list[str] = []
    if asset.get("title"):
        parts.append(asset["title"])
    if asset.get("subject"):
        parts.append(f"Subject: {asset['subject']}")
    parts.append(asset.get("content", ""))
    hashtags = asset.get("hashtags") or []
    if hashtags:
        parts.append(" ".join(f"#{t.lstrip('#')}" for t in hashtags))
    return "\n\n".join(p for p in parts if p).rstrip() + "\n"


def export_campaign_markdown(campaign: dict[str, Any]) -> str:
    name = campaign.get("name") or "Marketing Campaign"
    lines = [f"# {name}", ""]
    if campaign.get("overview"):
        lines.extend(["## Overview", "", campaign["overview"], ""])
    if campaign.get("strategy"):
        lines.extend(["## Strategy", "", campaign["strategy"], ""])
    if campaign.get("audience_research"):
        lines.extend(["## Audience Research", "", campaign["audience_research"], ""])
    assets = campaign.get("assets") or []
    if assets:
        lines.extend(["## Campaign Assets", ""])
        for idx, asset in enumerate(assets, start=1):
            lines.append(f"### Asset {idx}")
            lines.append("")
            lines.append(export_asset_markdown(asset).rstrip())
            lines.append("")
    return "\n".join(lines).rstrip() + "\n"


def export_campaign_text(campaign: dict[str, Any]) -> str:
    name = campaign.get("name") or "Marketing Campaign"
    sections = [name, "=" * len(name)]
    for key, heading in (
        ("overview", "OVERVIEW"),
        ("strategy", "STRATEGY"),
        ("audience_research", "AUDIENCE RESEARCH"),
    ):
        val = (campaign.get(key) or "").strip()
        if val:
            sections.append(f"{heading}\n{val}")
    for idx, asset in enumerate(campaign.get("assets") or [], start=1):
        platform = (asset.get("platform") or "general").upper()
        sections.append(f"--- ASSET {idx} ({platform}) ---\n{export_asset_text(asset).rstrip()}")
    return "\n\n".join(sections).rstrip() + "\n"


def export_campaign_json(campaign: dict[str, Any]) -> str:
    return json.dumps(campaign, indent=2, default=str) + "\n"


def export_campaign_csv(campaign: dict[str, Any]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["asset_id", "platform", "title", "subject", "content", "hashtags", "notes", "updated_at"])
    for asset in campaign.get("assets") or []:
        writer.writerow([
            asset.get("id", ""),
            asset.get("platform", ""),
            asset.get("title", ""),
            asset.get("subject", ""),
            asset.get("content", ""),
            ", ".join(asset.get("hashtags") or []),
            asset.get("notes", ""),
            asset.get("updated_at", ""),
        ])
    return buf.getvalue()


def _platform_folder(platform: str) -> str:
    p = (platform or "general").strip().lower()
    if p in ("twitter", "x"):
        return "x"
    return sanitize_filename(p, default="general")


def export_campaign_zip(campaign: dict[str, Any]) -> bytes:
    """Package a campaign and its assets into an organized ZIP archive in memory."""
    root = sanitize_filename(campaign.get("name") or "Marketing_Campaign", default="Marketing_Campaign")
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        overview = campaign.get("overview") or f"# {campaign.get('name', 'Marketing Campaign')}\n"
        zf.writestr(f"{root}/campaign_overview.md", overview.rstrip() + "\n")
        if campaign.get("strategy"):
            zf.writestr(f"{root}/strategy.md", campaign["strategy"].rstrip() + "\n")
        if campaign.get("audience_research"):
            zf.writestr(f"{root}/audience_research.md", campaign["audience_research"].rstrip() + "\n")

        counters: dict[str, int] = {}
        for asset in campaign.get("assets") or []:
            folder = _platform_folder(asset.get("platform", "general"))
            counters[folder] = counters.get(folder, 0) + 1
            idx = counters[folder]

            if folder == "email":
                prefix = "" if idx == 1 else f"email_{idx:02d}_"
                if asset.get("subject"):
                    zf.writestr(f"{root}/email/{prefix}subject.txt", asset["subject"].strip() + "\n")
                zf.writestr(f"{root}/email/{prefix}body.md", export_asset_markdown(asset))
            elif folder == "instagram":
                zf.writestr(f"{root}/instagram/caption_{idx:02d}.md", export_asset_markdown(asset))
            else:
                zf.writestr(f"{root}/{folder}/post_{idx:02d}.md", export_asset_markdown(asset))

        zf.writestr(f"{root}/campaign_data.json", export_campaign_json(campaign))
    return buf.getvalue()


# ─── Clipboard Helper ────────────────────────────────────────────────────────

def copy_to_clipboard(text: str) -> bool:
    """Copy text to the system clipboard when a local clipboard tool is available."""
    try:
        if sys.platform == "win32":
            exe = shutil.which("clip")
            if exe:
                subprocess.run([exe], input=text, text=True, check=True)
                return True
        elif sys.platform == "darwin":
            exe = shutil.which("pbcopy")
            if exe:
                subprocess.run([exe], input=text, text=True, check=True)
                return True
        else:
            for cmd in ("xclip", "xsel"):
                exe = shutil.which(cmd)
                if exe:
                    args = [exe, "-selection", "clipboard"] if cmd == "xclip" else [exe, "--clipboard", "--input"]
                    subprocess.run(args, input=text, text=True, check=True)
                    return True
    except (subprocess.SubprocessError, OSError):
        return False
    return False
