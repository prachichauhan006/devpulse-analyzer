import React, { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Activity, GitPullRequest, ShieldCheck, Sparkles, Zap } from 'lucide-react'
import { Banner } from '../components/ui'
import { getLoginUrl, isApiConfigured } from '../api/client'

const GITHUB_PATH =
  'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z'

const FEATURES = [
  [Activity, 'Commit activity, heatmap and streaks'],
  [GitPullRequest, 'PR cycle time, review speed and merge rate'],
  [Sparkles, 'A weighted health score you can customize'],
  [ShieldCheck, 'Read-only by default, private repos are opt-in'],
]

function ProductPreview() {
  const bars = [
    ['Commit activity', 86, 'var(--good)'],
    ['Team & bus factor', 54, 'var(--warn)'],
    ['PR flow', 72, 'var(--good)'],
    ['Freshness', 31, 'var(--bad)'],
  ]
  return (
    <div className="card preview" aria-hidden="true">
      <h2><span>Health score</span><span className="chip good">Healthy</span></h2>
      <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 18 }}>
        <div className="mono" style={{ fontSize: 56, fontWeight: 700, letterSpacing: -3, color: 'var(--good)' }}>74</div>
        <div className="muted">Weighted from activity, team, PR flow and freshness.</div>
      </div>
      {bars.map(([label, value, color]) => (
        <div className="bar-row" key={label}>
          <div className="top"><span>{label}</span><span className="mono" style={{ color }}>{value}</span></div>
          <div className="bar"><i style={{ width: `${value}%`, background: color }} /></div>
        </div>
      ))}
    </div>
  )
}

const LOGIN_ERRORS = {
  state_missing:
    'Login could not be verified: the security cookie from the start of the login was not found. This happens if the login took too long, cookies are blocked, or the login was started on a different address (for example 127.0.0.1 instead of localhost). Please try again from this page.',
  state_mismatch:
    'Login could not be verified: this attempt was replaced by a newer one. Close other GitHub tabs and try once more.',
}

export default function LoginPage() {
  const [includePrivate, setIncludePrivate] = useState(false)
  const [params] = useSearchParams()
  const loginError = LOGIN_ERRORS[params.get('login_error')]

  return (
    <main className="login">
      <section>
        <div className="brand" style={{ padding: 0 }}>
          <span className="brand-mark"><Zap size={18} aria-hidden="true" /></span>
          DevPulse
        </div>
        <h1>Know how <span className="grad">healthy</span> your code really is.</h1>
        <p className="muted" style={{ fontSize: 16, maxWidth: 480, marginBottom: 22 }}>
          Connect GitHub and get a clear picture of commits, pull requests and team habits, with a score that explains itself.
        </p>
        {FEATURES.map(([icon, text]) => {
          const Icon = icon
          return (
            <div className="feature" key={text}>
              <Icon size={17} aria-hidden="true" style={{ color: 'var(--accent)' }} />
              {text}
            </div>
          )
        })}

        {loginError && <div style={{ marginTop: 20, maxWidth: 480 }}><Banner kind="error">{loginError}</Banner></div>}

        <div style={{ marginTop: 28, maxWidth: 380 }}>
          {isApiConfigured ? (
            <a className="btn btn-primary" style={{ justifyContent: 'center', width: '100%', padding: '14px 20px' }} href={getLoginUrl(includePrivate)}>
              <svg height="20" width="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d={GITHUB_PATH} /></svg>
              Continue with GitHub
            </a>
          ) : (
            <>
              <button className="btn" disabled style={{ width: '100%', justifyContent: 'center', padding: '14px 20px', cursor: 'not-allowed' }}>
                Continue with GitHub
              </button>
              <p role="alert" style={{ marginTop: 12, color: 'var(--bad)', fontSize: 12 }}>
                API URL is not configured. Copy <code>frontend/.env.example</code> to <code>frontend/.env</code>, set <code>VITE_API_URL</code>, then restart Vite.
              </p>
            </>
          )}
          {isApiConfigured && (
            <label className="muted" style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 14, fontSize: 12 }}>
              <input type="checkbox" checked={includePrivate} onChange={event => setIncludePrivate(event.target.checked)} />
              Include private repositories (asks GitHub for broader access)
            </label>
          )}
        </div>
      </section>
      <ProductPreview />
    </main>
  )
}
