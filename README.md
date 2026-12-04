# DevPulse — Developer Productivity & Code Health Analyzer

A full-stack web app that analyzes your GitHub repositories and shows commit activity, pull request stats, and code health score.

##  Live Demo..
> Login with your GitHub account to see real-time data from your repositories.

##  Tech Stack

| Part | Technology |
|------|-----------|  
| Frontend | React + Vite | 
| Backend | Python + FastAPI |
| Authentication | GitHub OAuth |
| Charts | Recharts |
| GitHub Data | PyGithub |  

##  Features

- **GitHub OAuth Login** — connect your GitHub account
- **Repository Selector** — choose any of your repositories
- **Commit Activity Chart** — visualize commits over last 14 days
- **Code Health Score** — score out of 100 based on commit frequency, team size, and PR merge rate
- **Pull Request Analysis** — see open, closed, and merged PRs
- **Smart Insights** — automatic suggestions based on your repo data

##  Project Structure
``` 
devpulse-analyzer/
├── backend/
│   ├── app/
│   │   ├── core/config.py
│   │   ├── routers/
│   │   ├── schemas/
│   │   └── services/github_service.py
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
Set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` in `backend/.env`.
`GITHUB_REDIRECT_URI`, `FRONTEND_URL`, and `CORS_ORIGINS` can also be changed
there to match your local or deployed URLs.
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
Set `VITE_API_URL` in `frontend/.env` to the backend base URL.

### 4. Open in browser
```
http://localhost:5173
```

##  How Health Score Works
```
Health Score = Commit Frequency (40%)
             + Team Size        (30%)
             + PR Merge Rate    (30%)
             = Total out of 100
```

##  Privacy & Security
- GitHub OAuth is used; DevPulse never receives your GitHub password.
- Configure credentials in local `.env` files; do not commit them.
- Session hardening and replacing the current token-in-URL flow are planned for Phase 1.
