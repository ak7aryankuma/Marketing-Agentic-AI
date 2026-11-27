# Production & Docker Deployment Guide — Marketing Agentic AI

This guide covers containerized deployment and production hardening for **Marketing Agentic AI**.

---

## 1. Docker Compose Example

Because Marketing Agentic AI uses local JSON persistence under `DATA_DIR` and separates the FastAPI backend (`:8000`) from the Vite/React frontend (`:5173` in dev, static `frontend/dist` in production), you can run both services with Docker Compose:

```yaml
services:
  backend:
    image: python:3.12-slim
    working_dir: /app
    volumes:
      - .:/app
      - marketing_data:/data
    environment:
      LLM_PROVIDER: gemini
      GEMINI_MODEL: gemini-3.8-flash
      GEMINI_API_KEY: ${GEMINI_API_KEY}
      DATA_DIR: /data
      LOOPMARK_API_KEY: ${LOOPMARK_API_KEY}
    command: >
      sh -c "pip install --no-cache-dir -e '.[api]' &&
             loopmark-agent serve --host 0.0.0.0 --port 8000"
    ports:
      - "8000:8000"
    restart: unless-stopped

  frontend:
    image: node:22-alpine
    working_dir: /app/frontend
    volumes:
      - ./frontend:/app/frontend
    environment:
      VITE_API_URL: http://localhost:8000
    command: >
      sh -c "npm ci && npm run build &&
             npx vite preview --host 0.0.0.0 --port 4173"
    ports:
      - "4173:4173"
    depends_on:
      - backend
    restart: unless-stopped

volumes:
  marketing_data:
```

> **Tip:** For production static hosting, serve `frontend/dist` behind Nginx or Caddy and reverse-proxy `/api/` to `http://backend:8000/`.

---

## 2. Production Hardening Checklist

1. **Require `LOOPMARK_API_KEY`:** Never expose `loopmark-agent serve` on `0.0.0.0` without setting a strong `LOOPMARK_API_KEY`. The CLI enforces this check at startup.
2. **Terminate TLS at a Reverse Proxy:** Place Nginx, Caddy, or a cloud load balancer in front of FastAPI and the frontend so `X-API-Key` and prompts are encrypted in transit (HTTPS).
3. **Restrict CORS Origins:** Update `allow_origins` in `api/app.py` to match your exact production frontend domain instead of localhost dev ports.
4. **Persist & Back Up `DATA_DIR`:** Mount a persistent volume to `DATA_DIR` (`/data`) and back up the JSON files regularly, as `data/` is gitignored and may contain customer/lead PII.
5. **Keep Telemetry Disabled Unless Needed:** Leave `LANGCHAIN_TRACING_V2=false` in production unless you explicitly want traces sent to LangSmith.
