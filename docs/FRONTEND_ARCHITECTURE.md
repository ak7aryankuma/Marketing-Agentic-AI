# Frontend Architecture — Marketing Agentic AI

## 1. Technology Stack

- **Framework:** React 19 + TypeScript 5
- **Build & Dev Server:** Vite 6 (with `/api` proxy to `http://127.0.0.1:8000`)
- **3D Visualization:** Three.js (`WebGLRenderer`, `BufferGeometry`, `PointsMaterial`, `LineSegments`)
- **Testing:** Vitest + React Testing Library + jsdom

---

## 2. Directory Structure

```text
frontend/
  src/
    api/client.ts                        # Typed HTTP client for FastAPI endpoints
    types/api.ts                         # Shared TypeScript interfaces
    styles/
      tokens.css                         # Command-center color & typography tokens
      global.css                         # Technical grid, panels, responsive layout
    utils/browserExport.ts               # Browser Clipboard API & Blob download helpers
    components/
      layout/
        TopHeader.tsx                    # Branding, nav tabs, live status pills, Settings
        SettingsModal.tsx                # Session Gemini model override & optional X-API-Key
      visualization/
        NeuralSphere.tsx                 # Independent 3D anticlockwise neural-network sphere
      dashboard/
        CommandCenter.tsx                # Sphere stage, right operational rail, bottom analytics
      agents/
        AgentsWorkspace.tsx              # Complaints, Content/Posting, Funnel, Audience Research
      studio/
        ContentStudio.tsx                # Platform-tailored generation, editor, copy/download/save
      research/
        AudienceResearchWorkspace.tsx    # Website analyzer, brand profile, CRM import, personas
      analytics/
        AnalyticsWorkspace.tsx           # Real storage distributions & session execution log
    App.tsx                              # Root state, navigation, truthful lifecycle tracking
    main.tsx                             # React entrypoint
```

---

## 3. Central Neural Sphere & Anticlockwise Rotation

`NeuralSphere.tsx` renders a layered 1,400-node Fibonacci spherical network with connection paths and an inner core.

- **Anticlockwise Rotation:** In Three.js right-handed coordinates (`+X` right, `+Y` up, `+Z` toward the camera), `computeNextAnticlockwiseRotation()` strictly increments `sphereGroup.rotation.z` (`currentZ + deltaSeconds * speed`), moving front-facing particles counterclockwise in the screen plane continuously during both idle and active states.
- **Truthful Agent Activity:** The sphere responds only to real request lifecycle states (`idle`, `processing`, `completed`, `failed`) emitted by `App.tsx` during actual FastAPI requests.

---

## 4. Backend Communication

All requests go through `src/api/client.ts` (`/api/*` proxied to `127.0.0.1:8000` in dev, or `VITE_API_URL`):

- `GET /status` — Gemini config status, local storage counts, agent availability
- `POST /chat` — LangGraph router & sub-agent execution
- `GET/PUT /profile`, `GET/POST /personas`, `POST /analyze/website`, `POST /crm/import`
- `GET/POST /campaigns`, `GET/PUT /campaigns/{id}`, `GET /campaigns/{id}/export`, `GET /campaigns/{id}/assets/{asset_id}/download`
- `GET /posts`, `GET /emails`, `GET /complaints`, `GET /leads`
