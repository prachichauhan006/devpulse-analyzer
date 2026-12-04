# DevPulse — Developer Productivity & Code Health Analyzer

A full-stack web app that analyzes your GitHub repositories and shows commit activity, pull request stats, and code health score.

##  Live Demo..
> Login with your GitHub account to see real-time data from your repositories.

##  Tech Stack

| Part | Technology |
|------|-----------|  
| Frontend | React + Vite | 
| Backend | Python + FastAPI |
| Authentication | GitHub OAuth, signed httpOnly cookie |
| Database | SQLAlchemy 2, Alembic, SQLite locally / PostgreSQL in production |
| GitHub API | Async HTTPX with pagination, ETags, and rate-limit handling |
| Cache | Redis when configured; in-memory TTL fallback |
| Charts | Recharts |

##  Features

- **GitHub OAuth Login** — connect your GitHub account
- **Secure session** — OAuth state validation and an httpOnly cookie; private repository access is opt-in
- **Repository Selector** — choose any of your repositories
- **Commit Activity Chart** — visualize commits over last 14 days
- **Code Health Score** — score out of 100 based on commit frequency, team size, and PR merge rate
- **Pull Request Analysis** — see open, closed, and merged PRs
- **Smart Insights** — automatic suggestions based on your repo data
- **Health history** — persist each analysis and view repository score trends
- **Efficient GitHub requests** — async parallel requests, bounded pagination, ETag validation, rate-limit responses, and optional Redis caching

##  Project Structure
``` 
devpulse-analyzer/
├── backend/
│   ├── app/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── routers/
│   │   ├── schemas/
│   │   └── services/github_service.py
│   ├── alembic/
│   ├── alembic.ini
│   ├── main.py         # Render-compatible ASGI entry point
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── App.jsx
    │   ├── api/
    │   ├── components/
    │   ├── hooks/
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   └── DashboardPage.jsx
    └── .env.example
```

##  Setup Instructions

### 1. Create GitHub OAuth App
- Go to https://github.com/settings/developers
- Click **New OAuth App**
- Homepage URL: `http://localhost:5173`
- Callback URL: `http://127.0.0.1:8000/auth/callback`

### 2. Backend Setup
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
```
Set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` in `backend/.env`. The local
database defaults to `sqlite:///./devpulse.db`; the API applies Alembic
migrations on startup. Change `DATABASE_URL` to use PostgreSQL.
Run backend:
```bash
uvicorn main:app --reload
```

### 3. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Set `VITE_API_URL` in `frontend/.env` to the backend base URL (local default:
`http://127.0.0.1:8000`).

### 4. Open in browser
```
http://localhost:5173
```

### Production configuration

- **Render:** set `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_REDIRECT_URI` to `https://YOUR-VERCEL-DOMAIN/api/auth/callback`, `FRONTEND_URL` to `https://YOUR-VERCEL-DOMAIN`, `CORS_ORIGINS` to `["https://YOUR-VERCEL-DOMAIN"]`, `APP_ENVIRONMENT=production`, `JWT_SECRET` to a unique random value of at least 32 characters, and `DATABASE_URL` to your PostgreSQL connection string. `REDIS_URL` is optional.
- **Vercel:** set `VITE_API_URL=/api`; `frontend/vercel.json` proxies `/api/*` to Render so the session cookie is same-origin.
- **GitHub OAuth App:** set its callback URL to the same Vercel `/api/auth/callback` URL.
- API startup applies Alembic migrations automatically. SQLite remains the zero-setup local default.

##  How Health Score Works
```
Health Score = Commit Frequency (40%)
             + Team Size        (30%)
             + PR Merge Rate    (30%)
             = Total out of 100
```

##  Privacy & Security
- GitHub OAuth is used; DevPulse never receives your GitHub password.
- OAuth state is validated and the access token is encrypted inside a signed JWT
  held in an httpOnly cookie; it is not placed in URLs.
- Public repositories are the default scope. Private repository access is an
  explicit opt-in and requests GitHub's broader `repo` permission.
- Keep OAuth credentials and `JWT_SECRET` in environment variables; never commit them.
