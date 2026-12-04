import React from 'react'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ChartTooltip from './ChartTooltip'
import HealthTrendChart from './HealthTrendChart'
import HealthRing from './HealthRing'
import StatCard from './StatCard'

const panelStyle = {
  background: '#111118',
  border: '1px solid #1e1e2e',
  borderRadius: 16,
}
const monoHeadingStyle = {
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '2px',
  textTransform: 'uppercase',
  color: '#6b6b80',
  fontFamily: 'Space Mono, monospace',
}

export function DashboardOverview({ stats, history }) {
  const insights = [
    { title: stats.commits_30d > 20 ? '🔥 Highly active repo' : '📦 Low activity', detail: `${stats.commits_30d} commits in 30 days` },
    { title: stats.open_prs > 5 ? '⚠️ PR backlog detected' : '✅ PR flow healthy', detail: `${stats.open_prs} open, ${stats.closed_prs} closed` },
    { title: stats.contributors >= 3 ? '👥 Active team' : '👤 Solo project', detail: `${stats.contributors} contributors` },
    { title: stats.health_score >= 70 ? '💚 Good code health' : stats.health_score >= 40 ? '🟡 Moderate health' : '🔴 Needs attention', detail: `Health score: ${stats.health_score}/100` },
  ]

  return (
    <>
      <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <StatCard label="Commits (30d)" value={stats.commits_30d} sub="last 30 days" accent="#7c6dfa" icon="◎" />
        <StatCard label="Open PRs" value={stats.open_prs} sub={`${stats.closed_prs} closed`} accent="#fa6d8f" icon="⊞" />
        <StatCard label="Contributors" value={stats.contributors} sub="unique authors" accent="#4ade80" icon="◉" />
        <StatCard label="Stars" value={stats.stars} sub={`${stats.forks} forks`} accent="#fbbf24" icon="★" />
      </div>

      <div style={{ ...panelStyle, padding: 24, marginBottom: 24 }}>
        <div style={{ ...monoHeadingStyle, fontSize: 13, marginBottom: 4 }}>Commit Activity</div>
        <div style={{ fontSize: 11, color: '#3a3a4a', fontFamily: 'Space Mono, monospace', marginBottom: 20 }}>Last 14 days</div>
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={stats.activity} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7c6dfa" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#7c6dfa" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="date" tick={{ fill: '#3a3a4a', fontSize: 10, fontFamily: 'Space Mono' }}
              tickFormatter={date => date.slice(5)} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#3a3a4a', fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTooltip />} />
            <Area type="monotone" dataKey="commits" stroke="#7c6dfa" strokeWidth={2} fill="url(#cg)" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <HealthTrendChart snapshots={history} />

      <div style={{ ...panelStyle, padding: 24 }}>
        <div style={{ ...monoHeadingStyle, fontSize: 13, marginBottom: 20 }}>Insights</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {insights.map(insight => (
            <div key={insight.title} style={{ background: '#0d0d14', border: '1px solid #1e1e2e', borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>{insight.title}</div>
              <div style={{ fontSize: 12, color: '#6b6b80', fontFamily: 'Space Mono, monospace' }}>{insight.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

export function CodeHealthView({ stats }) {
  const metrics = [
    { label: 'Commit Frequency', value: Math.min(100, Math.round((stats.commits_30d / 30) * 100)), color: '#7c6dfa' },
    { label: 'Team Size', value: Math.min(100, stats.contributors * 20), color: '#4ade80' },
    { label: 'PR Merge Rate', value: stats.closed_prs + stats.open_prs > 0 ? Math.round((stats.closed_prs / (stats.closed_prs + stats.open_prs)) * 100) : 0, color: '#fbbf24' },
  ]
  const suggestions = [
    stats.commits_30d < 10 && '📌 Increase commit frequency for better tracking',
    stats.open_prs > 5 && '🔁 Review and merge open pull requests',
    stats.contributors < 2 && '👥 Consider involving more contributors',
    stats.health_score < 50 && '⚡ Focus on consistent development cadence',
    stats.health_score >= 70 && '🎉 Keep up the great work!',
  ].filter(Boolean)

  return (
    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
      <div style={{ ...panelStyle, padding: 32, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, minWidth: 220 }}>
        <div style={monoHeadingStyle}>Health Score</div>
        <HealthRing score={stats.health_score} />
        <div style={{ fontSize: 12, color: '#6b6b80', fontFamily: 'Space Mono, monospace', textAlign: 'center' }}>
          {stats.health_score >= 70 ? 'Great shape!' : stats.health_score >= 40 ? 'Room to improve' : 'Needs attention'}
        </div>
      </div>

      <div style={{ ...panelStyle, flex: 1, padding: 32, minWidth: 280 }}>
        <div style={{ ...monoHeadingStyle, marginBottom: 20 }}>Score Breakdown</div>
        {metrics.map(metric => (
          <div key={metric.label} style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
              <span>{metric.label}</span>
              <span style={{ fontFamily: 'Space Mono, monospace', color: metric.color, fontWeight: 700 }}>{metric.value}%</span>
            </div>
            <div style={{ height: 6, background: '#1e1e2e', borderRadius: 3 }}>
              <div style={{ height: '100%', width: `${metric.value}%`, background: metric.color, borderRadius: 3 }} />
            </div>
          </div>
        ))}
      </div>

      <div style={{ ...panelStyle, flex: 1, padding: 32, minWidth: 280 }}>
        <div style={{ ...monoHeadingStyle, marginBottom: 20 }}>Suggestions</div>
        {suggestions.map(suggestion => (
          <div key={suggestion} style={{ padding: '12px 16px', background: '#0d0d14', border: '1px solid #1e1e2e', borderRadius: 10, marginBottom: 10, fontSize: 13, lineHeight: 1.5 }}>{suggestion}</div>
        ))}
      </div>
    </div>
  )
}

export function PullRequestsView({ stats }) {
  const totalPullRequests = stats.closed_prs + stats.open_prs
  const mergeRate = totalPullRequests > 0 ? Math.round((stats.closed_prs / totalPullRequests) * 100) : 0

  return (
    <>
      <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
        <StatCard label="Open" value={stats.open_prs} accent="#fa6d8f" icon="○" />
        <StatCard label="Closed" value={stats.closed_prs} accent="#4ade80" icon="●" />
        <StatCard label="Merge Rate" value={`${mergeRate}%`} accent="#fbbf24" icon="%" />
      </div>

      <div style={{ ...panelStyle, overflow: 'hidden' }}>
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #1e1e2e', ...monoHeadingStyle }}>
          Recent Pull Requests
        </div>
        {stats.pr_list.length === 0 ? (
          <div style={{ padding: 32, color: '#6b6b80', fontFamily: 'Space Mono, monospace' }}>No pull requests found.</div>
        ) : stats.pr_list.map(pullRequest => (
          <div key={pullRequest.number} style={{ padding: '16px 24px', borderBottom: '1px solid #0d0d14', display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{
              fontSize: 10, fontWeight: 700, fontFamily: 'Space Mono, monospace',
              padding: '3px 8px', borderRadius: 6, minWidth: 52, textAlign: 'center',
              background: pullRequest.state === 'open' ? 'rgba(74,222,128,0.1)' : 'rgba(124,109,250,0.1)',
              color: pullRequest.state === 'open' ? '#4ade80' : '#7c6dfa',
              border: `1px solid ${pullRequest.state === 'open' ? 'rgba(74,222,128,0.2)' : 'rgba(124,109,250,0.2)'}`,
            }}>{pullRequest.state}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>#{pullRequest.number} {pullRequest.title}</div>
              <div style={{ fontSize: 11, color: '#6b6b80', fontFamily: 'Space Mono, monospace' }}>
                by @{pullRequest.user} · {new Date(pullRequest.created_at).toLocaleDateString()}
              </div>
            </div>
            {pullRequest.merged && (
              <span style={{ fontSize: 10, color: '#7c6dfa', fontFamily: 'Space Mono, monospace', background: 'rgba(124,109,250,0.1)', padding: '2px 8px', borderRadius: 6 }}>merged</span>
            )}
          </div>
        ))}
      </div>
    </>
  )
}
