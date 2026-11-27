#!/usr/bin/env python3
"""
Marketing Agent — CLI entry point.

Usage:
    loopmark-agent chat             # interactive chat (after pip install)
    loopmark-agent stats
    loopmark-agent serve            # REST API (needs `pip install loopmark-agent[api]`)
    python main.py chat             # from a local clone
"""

from __future__ import annotations

import os
import sys

import typer
from rich.console import Console
from rich.markdown import Markdown
from rich.panel import Panel
from rich.prompt import Prompt
from rich.theme import Theme

# Allow running from a source checkout without installing the package.
_REPO_ROOT = os.path.dirname(os.path.abspath(__file__))
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)

from config import config

# ─── Rich theme ──────────────────────────────────────────────────────────────

theme = Theme({
    "user": "bold cyan",
    "agent": "bold green",
    "intent": "dim yellow",
    "error": "bold red",
    "info": "dim white",
})

console = Console(theme=theme)

BANNER = """
╔══════════════════════════════════════════════════════════╗
║          🚀  MARKETING AGENTIC AI  v1.0                  ║
║  Complaints · Content Posting · Funnel Management        ║
╚══════════════════════════════════════════════════════════╝
Type your request in plain English. Type 'exit' to quit.
"""

INTENT_LABELS = {
    "complaint": "🗣️  Complaints Agent",
    "posting": "📣  Posting Agent",
    "funnel": "📊  Funnel Agent",
    "unknown": "🤖  General",
}

# ─── CLI app ─────────────────────────────────────────────────────────────────

app = typer.Typer(
    add_completion=False,
    help="Marketing Agentic AI — LangGraph marketing CLI",
    no_args_is_help=True,
)


def _require_api_key() -> None:
    from models.model_factory import has_valid_credentials

    if not has_valid_credentials():
        console.print(
            "[error]ERROR:[/error] Set GEMINI_API_KEY in your .env file "
            "(copy .env.example → .env), export it in your shell, or configure Vertex AI "
            "(GOOGLE_GENAI_USE_VERTEXAI=true and GOOGLE_CLOUD_PROJECT)."
        )
        raise typer.Exit(code=1)


@app.command()
def chat(
    model: str = typer.Option(None, help="Override the Gemini model (e.g. gemini-2.5-pro)"),
    verbose: bool = typer.Option(False, "--verbose", "-v", help="Show routing intent labels"),
):
    """Start an interactive marketing agent session."""
    _require_api_key()

    from core.run import run_agent

    console.print(BANNER, style="bold blue")

    conversation_messages: list = []

    while True:
        try:
            user_text = Prompt.ask("\n[user]You[/user]")
        except (KeyboardInterrupt, EOFError):
            console.print("\n[info]Goodbye![/info]")
            break

        user_text = user_text.strip()
        if not user_text:
            continue
        if user_text.lower() in ("exit", "quit", "bye"):
            console.print("[info]Goodbye![/info]")
            break

        try:
            result = run_agent(user_text, history=conversation_messages, model=model)
        except Exception as exc:
            console.print(f"[error]Agent error:[/error] {exc}")
            continue

        conversation_messages = result.messages
        reply = result.reply
        intent = result.intent
        label = INTENT_LABELS.get(intent, "🤖  Agent")

        if verbose:
            console.print(f"[intent]  ↳ Routed to: {label}[/intent]")

        console.print(
            Panel(
                Markdown(reply),
                title=f"[agent]{label}[/agent]",
                border_style="green",
                padding=(1, 2),
            )
        )


@app.command()
def stats():
    """Print a quick summary of complaints, posts, and funnel leads."""
    import json

    console.print("\n[bold]Marketing Agentic AI — Quick Stats[/bold]\n")

    for label, path in [
        ("Complaints", config.COMPLAINTS_FILE),
        ("Posts", config.POSTS_FILE),
        ("Leads", config.LEADS_FILE),
        ("Campaigns", config.CAMPAIGNS_FILE),
    ]:
        if os.path.exists(path):
            with open(path) as f:
                data = json.load(f)
            console.print(f"  {label}: [bold]{len(data)}[/bold] records")
        else:
            console.print(f"  {label}: [dim]no data yet[/dim]")

    console.print()


@app.command()
def serve(
    host: str = typer.Option("127.0.0.1", help="Bind address. Set LOOPMARK_API_KEY before exposing beyond localhost."),
    port: int = typer.Option(8000, help="Port to listen on"),
):
    """Run the REST API (OpenAPI docs at /docs)."""
    try:
        import uvicorn
    except ImportError:
        console.print("[error]ERROR:[/error] Install the API extra: pip install 'loopmark-agent[api]'")
        raise typer.Exit(code=1)

    if host not in ("127.0.0.1", "localhost") and not os.getenv("LOOPMARK_API_KEY"):
        console.print("[error]ERROR:[/error] Set LOOPMARK_API_KEY before binding to a non-local address.")
        raise typer.Exit(code=1)

    uvicorn.run("api.app:app", host=host, port=port)


@app.command()
def export(
    campaign_id: str = typer.Argument(..., help="Campaign ID to export"),
    format: str = typer.Option("zip", "--format", "-f", help="Export format: zip, md, txt, json, csv"),
    output_dir: str = typer.Option(".", "--output", "-o", help="Directory to write exported file"),
    copy: bool = typer.Option(False, "--copy", help="Copy text/markdown/json/csv output to clipboard"),
):
    """Export a saved marketing campaign for manual review and publishing."""
    from pathlib import Path
    from core.export import (
        copy_to_clipboard,
        export_campaign_csv,
        export_campaign_json,
        export_campaign_markdown,
        export_campaign_text,
        export_campaign_zip,
        get_campaign,
        sanitize_filename,
    )

    campaign = get_campaign(campaign_id)
    if not campaign:
        console.print(f"[error]ERROR:[/error] Campaign '{campaign_id}' not found.")
        raise typer.Exit(code=1)

    fmt = format.lower().strip()
    base = sanitize_filename(campaign.get("name") or campaign_id, default="campaign")
    dest_dir = Path(output_dir).resolve()
    dest_dir.mkdir(parents=True, exist_ok=True)
    out_path = dest_dir / f"{base}.{fmt}"

    text_exporters = {
        "md": export_campaign_markdown,
        "txt": export_campaign_text,
        "json": export_campaign_json,
        "csv": export_campaign_csv,
    }

    if fmt == "zip":
        out_path.write_bytes(export_campaign_zip(campaign))
        if copy:
            console.print("[info]Note: --copy is skipped for binary zip archives.[/info]")
    elif fmt in text_exporters:
        content = text_exporters[fmt](campaign)
        out_path.write_text(content, encoding="utf-8")
        if copy:
            copied = copy_to_clipboard(content)
            if not copied:
                console.print("[info]Clipboard tool unavailable; file saved to disk.[/info]")
    else:
        console.print(f"[error]ERROR:[/error] Unsupported format '{format}'. Use zip, md, txt, json, or csv.")
        raise typer.Exit(code=1)

    console.print(f"[agent]Exported:[/agent] {out_path}")


if __name__ == "__main__":
    app()
