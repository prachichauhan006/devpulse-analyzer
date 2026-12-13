<div align="center">

# ⚡ DevPulse

### Know how healthy your code really is.

A full-stack GitHub analytics dashboard. It turns commits, pull requests and team habits into a **health score that explains itself**.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-devpulse--analyzer-8b7cff?style=for-the-badge&logo=vercel&logoColor=white)](https://devpulse-analyzer-9biy.vercel.app)

![React](https://img.shields.io/badge/React_19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![Vite](https://img.shields.io/badge/Vite-646cff?style=flat-square&logo=vite&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python_3.12-3776ab?style=flat-square&logo=python&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy_2-d71f00?style=flat-square)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-336791?style=flat-square&logo=postgresql&logoColor=white)
![Tests](https://img.shields.io/badge/backend_tests-24_passing-34d399?style=flat-square)

</div>

---

## Why DevPulse?

Most repo dashboards show raw numbers. DevPulse answers a better question: **"Is this project in good shape, and what should we fix first?"**

Log in with GitHub, pick a repository, and get activity charts, pull request flow, bus factor, a contribution heatmap and a weighted health score. Every part of the score comes with a plain-English explanation and an improvement tip. You can even change the weights to see a what-if score.


## Features

**Analytics**
- 📈 Commit activity chart (14 days) and a GitHub-style **contribution heatmap** (12 weeks) with current and longest **streaks**
- 🔀 **PR flow:** median cycle time, time to first review, merge rate
- 🚌 **Bus factor** (how many people wrote half of the commits) and top contributors
- 🗓️ Commit patterns by weekday, language breakdown, issue resolution time
- 🩺 **Weighted health score** with per-metric explanations, improvement tips, and **custom weights** (what-if mode, never saved to history)
- 🕒 **Score history:** every analysis is saved, so you can see the trend over time

**Product**
- 🎨 Dark and light themes, responsive layout, mobile drawer
- 🔎 Searchable repository switcher and a `Ctrl + K` command palette
- 💀 Skeleton loaders, empty states, retry on error, clear session-expired message

**Engineering**
- 🔐 GitHub OAuth with `state` validation (CSRF protection) and a signed **httpOnly session cookie**. The GitHub token is **encrypted inside the cookie** and never appears in a URL
- 🛡️ Minimal scopes by default (`read:user`, `public_repo`). Private repositories are an explicit opt-in
- ⚡ Async GitHub client with parallel requests, bounded pagination, **ETag conditional requests** and rate-limit handling
- 🧠 Redis cache when configured, with an automatic in-memory fallback
- 🗄️ SQLAlchemy 2 + Alembic migrations (SQLite locally, PostgreSQL in production)
- 🚦 Per-endpoint rate limiting

## How the health score works

The score (0-100) combines four signals. Each signal is scored 0-100 and multiplied by its weight.

| Signal | Default weight | Full marks when |
|---|---:|---|
| Commit activity | 35% | 30 or more commits in the last 30 days |
| Team and bus factor | 20% | 5+ contributors and a bus factor of 3 or more |
| PR flow | 25% | High merge rate and PRs merged within a day |
| Freshness | 20% | Last commit within 3 days (drops to 0 at 60 days) |

If a repository has no data for a signal (for example, no closed PRs yet), that signal is **skipped and the other weights are rescaled**. A young repository is not punished for something it has not done yet.

Custom weights: `GET /repo/{owner}/{repo}/insights?weights=activity=50,team=10,pr_flow=25,freshness=15`

## Architecture

```mermaid
flowchart LR
    U[Browser<br/>React + Vite] -->|"/api/* (same-origin, cookie)"| V[Vercel<br/>static hosting + rewrite]
    V --> A[FastAPI<br/>Render]
    A -->|async httpx<br/>ETag + rate limits| G[(GitHub REST API)]
    A --> C[(Redis cache<br/>optional)]
    A --> D[(PostgreSQL<br/>analysis snapshots)]
```

**Login flow**

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as FastAPI
    participant G as GitHub
    B->>A: GET /auth/login
    A-->>B: 307 to GitHub + state in httpOnly cookie
    B->>G: User authorizes DevPulse
    G-->>B: Redirect to /auth/callback?code&state
    B->>A: /auth/callback (cookie + state)
    A->>A: Verify state matches the cookie
    A->>G: Exchange code for access token
    A-->>B: Signed session cookie, redirect to dashboard
    B->>A: GET /repo/owner/name/stats (cookie)
    A->>G: Parallel, cached GitHub calls
    A-->>B: Stats, insights, history
```

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/auth/login` | Start GitHub OAuth (`?include_private=true` to opt in to private repos) |
| GET | `/auth/callback` | Finish OAuth, set the session cookie |
| GET | `/auth/me` | Current user |
| POST | `/auth/logout` | Clear the session |
| GET | `/repos` | Repositories of the logged-in user |
| GET | `/repo/{owner}/{repo}/stats` | Commits, PRs, contributors, activity (also saves a history snapshot) |
| GET | `/repo/{owner}/{repo}/insights` | Heatmap, streaks, bus factor, PR flow, languages, health breakdown |
| GET | `/repos/{owner}/{repo}/history` | Saved health score snapshots |

Interactive docs are available at `/docs` (Swagger UI) when the backend is running.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Recharts, lucide-react |
| Backend | Python 3.12, FastAPI, httpx (async), Pydantic v2, slowapi |
| Data | SQLAlchemy 2, Alembic, SQLite (dev) / PostgreSQL (prod), optional Redis |
| Auth | GitHub OAuth, signed JWT (HS256) in an httpOnly cookie, token encrypted with Fernet |
| Quality | pytest (24 tests), ESLint |
| Hosting | Vercel (frontend), Render (backend) |

## Project structure

```
devpulse-analyzer/
├── backend/
│   ├── main.py                  # ASGI entry point
│   ├── alembic/                 # database migrations
│   ├── app/
│   │   ├── core/                # config, session cookies, rate limiting
│   │   ├── db/ models/          # SQLAlchemy base, session, tables
│   │   ├── routers/             # auth, users, repositories
│   │   ├── schemas/             # Pydantic response models
│   │   └── services/            # github_service, analytics_service, history_service, cache
│   └── tests/                   # pytest suite (mocked GitHub, no network needed)
└── frontend/
    ├── vercel.json              # /api proxy + SPA routing
    └── src/
        ├── api/                 # fetch client
        ├── components/          # sidebar, charts, heatmap, gauge, palette...
        ├── hooks/               # useDashboardData, useTheme
        ├── views/               # Overview, Health, Pull Requests
        └── pages/               # Login, Dashboard
```

## Run it locally

**Prerequisites:** Python 3.12+, Node.js 20+, a GitHub account.

> Use `localhost` everywhere, never `127.0.0.1`. Cookies are tied to the host name, so mixing them breaks login.

### 1. Create a GitHub OAuth App

GitHub, Settings, Developer settings, OAuth Apps, **New OAuth App**:

| Field | Value |
|---|---|
| Homepage URL | `http://localhost:5173` |
| Redirect URI | `http://localhost:8000/auth/callback` |

Copy the **Client ID** and generate a **Client Secret**.

### 2. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # Windows: copy .env.example .env
```

Fill in `backend/.env` (see the table below), then:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"   # use this as JWT_SECRET
uvicorn main:app --reload --port 8000
```

Migrations run automatically on startup. Open http://localhost:8000/docs to check it works.

### 3. Frontend

```bash
cd frontend
cp .env.example .env            # Windows: copy .env.example .env
npm install
npm run dev
```

Open http://localhost:5173 and log in with GitHub.

> If port 8000 is busy, use another one (for example 8010) in all three places: the `uvicorn --port` flag, `GITHUB_REDIRECT_URI` and `VITE_API_URL`. Update the OAuth App's Redirect URI too.

### Environment variables

| Variable | Where | Description |
|---|---|---|
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | backend | From your OAuth App. Never commit the secret |
| `GITHUB_REDIRECT_URI` | backend | Must match the OAuth App, e.g. `http://localhost:8000/auth/callback` |
| `FRONTEND_URL` | backend | Where users return after login, e.g. `http://localhost:5173` |
| `CORS_ORIGINS` | backend | JSON list, e.g. `["http://localhost:5173"]` |
| `JWT_SECRET` | backend | Long random string that signs the session cookie |
| `DATABASE_URL` | backend | `sqlite:///./devpulse.db` locally, a PostgreSQL URL in production |
| `REDIS_URL` | backend | Optional. Empty means in-memory cache |
| `APP_ENVIRONMENT` | backend | `development` or `production` (production enables secure cookies) |
| `VITE_API_URL` | frontend | Backend base URL, e.g. `http://localhost:8000` |

### Tests and checks

```bash
cd backend && pytest        # 24 tests, GitHub is fully mocked
cd frontend && npm run lint && npm run build
```

## Deployment

- **Frontend:** Vercel, root directory `frontend`. Set `VITE_API_URL=/api`. `vercel.json` proxies `/api/*` to the backend, so the session cookie stays same-origin.
- **Backend:** Render web service, root directory `backend`.
  Build: `pip install -r requirements.txt`. Start: `uvicorn main:app --host 0.0.0.0 --port $PORT`.
  Set `APP_ENVIRONMENT=production`, a managed PostgreSQL `DATABASE_URL`, a unique `JWT_SECRET`, and production values for the redirect, frontend and CORS variables.
- **OAuth App:** use a separate OAuth App for production, with its Redirect URI set to the deployed callback URL.

## Security notes

- The GitHub access token lives only inside the signed httpOnly session cookie, encrypted with Fernet (key derived from `JWT_SECRET`). It is never in a URL or `localStorage`, and the backend never logs it
- OAuth `state` is generated per login and checked on return
- Default scopes are read-only on public data. Private repositories need an explicit opt-in on the login page
- Secrets live in environment variables. `.env` and local databases are git-ignored
- Rate limits protect both DevPulse and the GitHub API quota

## Roadmap

- [x] Phase 0: modular backend and frontend, env-based config
- [x] Phase 1: secure OAuth session (state, httpOnly cookie, minimal scopes)
- [x] Phase 2: database and score history
- [x] Phase 3: async GitHub client, ETag caching, rate-limit handling
- [x] Phase 4: advanced analytics, weighted score, redesigned UI
- [ ] Phase 5: AI repository summary and "Ask your repo" chat (LangChain + Gemini)
- [ ] Phase 6: GitHub Actions CI, Docker, frontend tests
- [ ] Phase 7: architecture decision records and interview notes

## Author

**Prachi Chauhan** · Final-year B.Tech CSE · Backend and AI engineering

[![GitHub](https://img.shields.io/badge/GitHub-prachichauhan006-181717?style=flat-square&logo=github)](https://github.com/prachichauhan006)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0a66c2?style=flat-square&logo=linkedin&logoColor=white)](https://linkedin.com/in/prachitechvision)

---

<div align="center">If DevPulse helped you, a ⭐ on the repo means a lot.</div>
