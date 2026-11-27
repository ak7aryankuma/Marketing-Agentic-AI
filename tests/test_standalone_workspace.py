"""Tests for Phase 3 standalone workspace, campaign storage, manual export, and integration removal."""

from __future__ import annotations

import importlib
import io
import json
import zipfile

from fastapi.testclient import TestClient
from typer.testing import CliRunner

from api.app import create_app
from core import export as export_mod
from main import app as cli_app


def _sample_campaign_payload() -> dict:
    return {
        "name": "Q3 Launch Campaign",
        "overview": "Launch overview for Q3.",
        "strategy": "Focus on LinkedIn thought leadership and email nurture.",
        "audience_research": "B2B marketing directors at SaaS companies.",
        "assets": [
            {
                "title": "LinkedIn Launch Post",
                "platform": "linkedin",
                "content": "Introducing our Q3 release.",
                "hashtags": ["SaaS", "Marketing"],
            },
            {
                "title": "Instagram Teaser",
                "platform": "instagram",
                "content": "Big news dropping today.",
                "hashtags": ["Launch"],
            },
            {
                "title": "X Thread Opener",
                "platform": "twitter",
                "content": "We just shipped Q3.",
            },
            {
                "title": "Launch Announcement Email",
                "platform": "email",
                "subject": "Meet our Q3 release",
                "content": "Hi {{first_name}}, check out what is new.",
            },
        ],
    }


def test_removed_modules_are_not_importable():
    for mod_name in ("tools.publisher_tools", "scheduler", "credentials"):
        try:
            importlib.import_module(mod_name)
            raise AssertionError(f"{mod_name} should have been removed")
        except ModuleNotFoundError:
            pass


def test_posting_agent_has_no_auto_publish_tools(monkeypatch):
    from agents import sub_agents

    captured_tools = []

    def fake_create_react_agent(*, model, tools, prompt):
        captured_tools.extend(t.name for t in tools)
        return object()

    monkeypatch.setattr(sub_agents, "get_chat_model", lambda **kwargs: object())
    monkeypatch.setattr(sub_agents, "create_react_agent", fake_create_react_agent)

    sub_agents.build_posting_agent()
    forbidden = {"post_to_twitter", "post_to_linkedin", "schedule_via_buffer", "get_buffer_profiles", "publish_scheduled_posts"}
    assert not (forbidden & set(captured_tools))


def test_cli_starts_without_social_credentials(monkeypatch):
    for key in (
        "TWITTER_API_KEY",
        "TWITTER_API_SECRET",
        "TWITTER_ACCESS_TOKEN",
        "TWITTER_ACCESS_SECRET",
        "LINKEDIN_ACCESS_TOKEN",
        "LINKEDIN_PERSON_ID",
        "BUFFER_ACCESS_TOKEN",
    ):
        monkeypatch.delenv(key, raising=False)

    runner = CliRunner()
    help_res = runner.invoke(cli_app, ["--help"])
    assert help_res.exit_code == 0
    stats_res = runner.invoke(cli_app, ["stats"])
    assert stats_res.exit_code == 0
    assert "Campaigns:" in stats_res.output


def test_campaign_crud_and_exports_via_api():
    client = TestClient(create_app())

    create_res = client.post("/campaigns", json=_sample_campaign_payload())
    assert create_res.status_code == 201
    created = create_res.json()
    cid = created["id"]
    asset_id = created["assets"][0]["id"]

    list_res = client.get("/campaigns")
    assert list_res.status_code == 200
    assert any(c["id"] == cid for c in list_res.json())

    get_res = client.get(f"/campaigns/{cid}")
    assert get_res.status_code == 200
    assert get_res.json()["name"] == "Q3 Launch Campaign"

    upd_res = client.put(f"/campaigns/{cid}", json={"overview": "Updated overview."})
    assert upd_res.status_code == 200
    assert upd_res.json()["overview"] == "Updated overview."

    # Export Markdown, TXT, JSON, CSV
    assert "# Q3 Launch Campaign" in client.get(f"/campaigns/{cid}/export?format=md").text
    assert "OVERVIEW" in client.get(f"/campaigns/{cid}/export?format=txt").text
    assert json.loads(client.get(f"/campaigns/{cid}/export?format=json").text)["id"] == cid
    csv_text = client.get(f"/campaigns/{cid}/export?format=csv").text
    assert "asset_id,platform,title" in csv_text
    assert "LinkedIn Launch Post" in csv_text

    # Export organized ZIP
    zip_res = client.get(f"/campaigns/{cid}/export?format=zip")
    assert zip_res.status_code == 200
    with zipfile.ZipFile(io.BytesIO(zip_res.content)) as zf:
        names = set(zf.namelist())
        assert "Q3_Launch_Campaign/campaign_overview.md" in names
        assert "Q3_Launch_Campaign/strategy.md" in names
        assert "Q3_Launch_Campaign/audience_research.md" in names
        assert "Q3_Launch_Campaign/linkedin/post_01.md" in names
        assert "Q3_Launch_Campaign/instagram/caption_01.md" in names
        assert "Q3_Launch_Campaign/x/post_01.md" in names
        assert "Q3_Launch_Campaign/email/subject.txt" in names
        assert "Q3_Launch_Campaign/email/body.md" in names
        assert "Q3_Launch_Campaign/campaign_data.json" in names

    # Individual asset download
    dl_md = client.get(f"/campaigns/{cid}/assets/{asset_id}/download?format=md")
    assert dl_md.status_code == 200
    assert "Introducing our Q3 release." in dl_md.text
    dl_txt = client.get(f"/campaigns/{cid}/assets/{asset_id}/download?format=txt")
    assert dl_txt.status_code == 200
    assert "Introducing our Q3 release." in dl_txt.text


def test_sanitize_filename_prevents_traversal():
    assert export_mod.sanitize_filename("../../etc/passwd") == "etc_passwd"
    assert export_mod.sanitize_filename("..") == "export"
    assert export_mod.sanitize_filename("") == "export"


def test_cli_export_and_clipboard(tmp_path, monkeypatch):
    client = TestClient(create_app())
    cid = client.post("/campaigns", json=_sample_campaign_payload()).json()["id"]

    copied = []
    monkeypatch.setattr(export_mod.shutil, "which", lambda name: name)
    monkeypatch.setattr(
        export_mod.subprocess,
        "run",
        lambda args, input, text, check: copied.append(input),
    )

    res = CliRunner().invoke(
        cli_app,
        ["export", cid, "--format", "md", "--output", str(tmp_path), "--copy"],
    )
    assert res.exit_code == 0, res.output
    exported = tmp_path / "Q3_Launch_Campaign.md"
    assert exported.exists()
    assert "# Q3 Launch Campaign" in exported.read_text(encoding="utf-8")
    assert len(copied) == 1
    assert "# Q3 Launch Campaign" in copied[0]


def test_clipboard_failure_handled_gracefully(monkeypatch):
    def raise_os_error(*args, **kwargs):
        raise OSError("clipboard unavailable")

    monkeypatch.setattr(export_mod.shutil, "which", lambda name: name)
    monkeypatch.setattr(export_mod.subprocess, "run", raise_os_error)
    assert export_mod.copy_to_clipboard("hello") is False


def test_cli_export_clipboard_call_counts_and_messages(tmp_path, monkeypatch):
    client = TestClient(create_app())
    cid = client.post("/campaigns", json=_sample_campaign_payload()).json()["id"]

    calls = []
    monkeypatch.setattr(export_mod, "copy_to_clipboard", lambda text: (calls.append(text), True)[1])

    # 1. Called exactly once for each supported text format when --copy is passed
    for fmt in ("md", "txt", "json", "csv"):
        calls.clear()
        res = CliRunner().invoke(
            cli_app,
            ["export", cid, "--format", fmt, "--output", str(tmp_path), "--copy"],
        )
        assert res.exit_code == 0, res.output
        assert len(calls) == 1
        assert "Clipboard tool unavailable" not in res.output

    # 2. Not called when --copy is omitted
    calls.clear()
    res_no_copy = CliRunner().invoke(
        cli_app,
        ["export", cid, "--format", "md", "--output", str(tmp_path)],
    )
    assert res_no_copy.exit_code == 0, res_no_copy.output
    assert len(calls) == 0

    # 3. ZIP export does not call copy_to_clipboard even with --copy
    calls.clear()
    res_zip = CliRunner().invoke(
        cli_app,
        ["export", cid, "--format", "zip", "--output", str(tmp_path), "--copy"],
    )
    assert res_zip.exit_code == 0, res_zip.output
    assert len(calls) == 0
    assert "--copy is skipped for binary zip archives" in res_zip.output

    # 4. Clipboard failure displays non-fatal message and calls copy_to_clipboard once
    fail_calls = []
    monkeypatch.setattr(export_mod, "copy_to_clipboard", lambda text: (fail_calls.append(text), False)[1])
    res_fail = CliRunner().invoke(
        cli_app,
        ["export", cid, "--format", "md", "--output", str(tmp_path), "--copy"],
    )
    assert res_fail.exit_code == 0, res_fail.output
    assert len(fail_calls) == 1
    assert "Clipboard tool unavailable; file saved to disk." in res_fail.output


def test_empty_and_malformed_campaign_exports():
    empty_campaign = {}
    malformed_campaign = {"name": "", "assets": None}

    for camp in (empty_campaign, malformed_campaign):
        assert "# Marketing Campaign" in export_mod.export_campaign_markdown(camp)
        assert "Marketing Campaign" in export_mod.export_campaign_text(camp)
        assert json.loads(export_mod.export_campaign_json(camp)) == camp
        csv_out = export_mod.export_campaign_csv(camp)
        assert "asset_id,platform,title" in csv_out
        zip_bytes = export_mod.export_campaign_zip(camp)
        with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
            names = set(zf.namelist())
            assert "Marketing_Campaign/campaign_overview.md" in names
            assert "Marketing_Campaign/campaign_data.json" in names

    assert export_mod.export_asset_markdown({}) == "# GENERAL Asset\n**Platform:** GENERAL\n"
    assert export_mod.export_asset_text({}) == "\n"
