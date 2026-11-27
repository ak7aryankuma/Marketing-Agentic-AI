# Contributing to Marketing Agentic AI

Thank you for contributing to **Marketing Agentic AI**! Please follow these guidelines to keep the codebase clean, tested, and aligned with its standalone architecture.

## Code of Conduct

All contributors are expected to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).

## Local Development Setup

### Backend (Python 3.10+)

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e ".[dev,api]"
copy .env.example .env
```

### Frontend (Node.js 20+)

```powershell
cd frontend
npm install
npm run dev
```

## Running Tests & Checks

Unit tests mock the Gemini provider so no live API key is required:

```powershell
# Backend test suite
.\.venv\Scripts\pytest.exe tests/ -v

# Security & dependency audits
.\.venv\Scripts\bandit.exe -c bandit.yaml -r .
.\.venv\Scripts\pip-audit.exe

# Frontend tests & production build
cd frontend
npm test
npm run build
```

## Pull Request Guidelines

1. Keep changes focused and modular — avoid unrelated refactors.
2. Preserve the centralized Gemini model factory (`models/model_factory.py`); do not instantiate LLM clients directly inside agents or tools.
3. Preserve the standalone architecture: do **not** add external social media OAuth flows or automatic publishing integrations.
4. Add or update unit tests for any new or modified behavior.
5. Never commit `.env`, API keys, or `data/` files.
