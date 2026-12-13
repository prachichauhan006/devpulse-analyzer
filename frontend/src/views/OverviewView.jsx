import React from 'react'
import { AlertTriangle, CheckCircle2, CircleAlert, Flame, GitCommitHorizontal, GitPullRequest, Star, Users } from 'lucide-react'
import { ActivityChart, WeekdayChart } from '../components/ActivityChart'
import Heatmap from '../components/Heatmap'
import HealthGauge from '../components/HealthGauge'
import HealthTrendChart from '../components/HealthTrendChart'
import LanguageBar from '../components/LanguageBar'
import StatCard from '../components/StatCard'
import { Banner, Card, Skeleton } from '../components/ui'
import { formatHours, scoreTone, toneColor } from '../lib/format'

const TONE_ICON = { good: CheckCircle2, warn: AlertTriangle, bad: CircleAlert }

function buildInsights(stats, insights) {
  const items = []
  const commits = stats.commits_30d
  items.push(
    commits === 0
      ? { tone: 'bad', title: 'No commits in 30 days', text: 'This repository has been quiet. Even small commits keep it healthy.' }
      : commits < 10
        ? { tone: 'warn', title: 'Low commit activity', text: `${commits} commits in the last 30 days.` }
        : { tone: 'good', title: 'Active development', text: `${commits} commits in the last 30 days.` },
  )
  items.push(
    stats.open_prs > 5
      ? { tone: 'warn', title: 'Pull request backlog', text: `${stats.open_prs} open pull requests are waiting.` }
      : { tone: 'good', title: 'PR flow looks healthy', text: `${stats.open_prs} open, ${stats.closed_prs} closed.` },
  )
  if (insights) {
    if (insights.bus_factor === 1 && stats.contributors > 1) {
      items.push({ tone: 'warn', title: 'Bus factor of 1', text: 'One person wrote most of the commits. Share the knowledge.' })
    } else if (insights.bus_factor) {
      items.push({ tone: insights.bus_factor >= 2 ? 'good' : 'warn', title: `Bus factor ${insights.bus_factor}`, text: `${stats.contributors} contributor(s) in total.` })
    }
    if (insights.median_pr_cycle_hours !== null) {
      items.push({
        tone: insights.median_pr_cycle_hours <= 72 ? 'good' : 'warn',
        title: `PRs merge in ${formatHours(insights.median_pr_cycle_hours)}`,
        text: 'Median time from opening a pull request to merging it.',
      })
    }
    if (insights.current_streak >= 3) {
      items.push({ tone: 'good', title: `${insights.current_streak}-day commit streak`, text: `Longest streak in 12 weeks: ${insights.longest_streak} days.` })
    }
  }
  return items
}

export default function OverviewView({ stats, insights, loadingInsights, insightsError, history }) {
  const spark = stats.activity.map(point => ({ v: point.commits }))
  const score = insights?.health.score ?? stats.health_score
  const tone = scoreTone(score)
  const insightCards = buildInsights(stats, insights)

  return (
    <>
      {stats.commits_30d === 0 && (
        <Banner kind="info">
          No commits in the last 30 days, so the charts below are flat. Try another repository from the switcher above.
        </Banner>
      )}
      {insightsError && <Banner kind="error">Advanced insights failed to load: {insightsError}</Banner>}

      <div className="grid g4">
        <StatCard label="Commits · 30 days" value={stats.commits_30d} hint="last 30 days" icon={GitCommitHorizontal} spark={spark} />
        <StatCard label="Open PRs" value={stats.open_prs} hint={`${stats.closed_prs} closed`} icon={GitPullRequest} color="var(--accent-2)" />
        <StatCard
          label="Contributors"
          value={stats.contributors}
          hint={insights?.bus_factor ? `bus factor ${insights.bus_factor}` : 'unique authors'}
          icon={Users}
          color="var(--good)"
        />
        <StatCard label="Stars" value={stats.stars} hint={`${stats.forks} forks`} icon={Star} color="var(--warn)" />
      </div>

      <div className="grid g2">
        <Card title="Commit activity" aside={<span className="muted mono" style={{ textTransform: 'none' }}>last 14 days</span>}>
          <ActivityChart data={stats.activity} />
        </Card>
        <Card title="Health score">
          <HealthGauge score={score} />
          <div style={{ textAlign: 'center', marginTop: 14 }}>
            <span className={`chip ${tone}`}>{stats.language || 'Repository'} · {stats.full_name.split('/')[1]}</span>
          </div>
        </Card>
      </div>

      <div className="grid g2">
        <Card
          title="Contribution heatmap"
          aside={
            insights && (
              <span className="chip accent" style={{ textTransform: 'none', letterSpacing: 0 }}>
                <Flame size={13} aria-hidden="true" /> {insights.current_streak} day streak
              </span>
            )
          }
        >
          {loadingInsights ? <Skeleton height={130} /> : insights ? <Heatmap days={insights.heatmap} /> : <p className="muted">Heatmap unavailable.</p>}
        </Card>
        <Card title="Languages">
          {loadingInsights ? <Skeleton height={60} /> : insights ? <LanguageBar languages={insights.languages} /> : <p className="muted">Unavailable.</p>}
        </Card>
      </div>

      <div className="grid g2e">
        <Card title="Insights">
          <div style={{ display: 'grid', gap: 10 }}>
            {insightCards.map(item => {
              const Icon = TONE_ICON[item.tone]
              return (
                <div className="insight" key={item.title}>
                  <span className="ico" style={{ background: `color-mix(in srgb, ${toneColor(item.tone)} 14%, transparent)`, color: toneColor(item.tone) }}>
                    <Icon size={17} aria-hidden="true" />
                  </span>
                  <div>
                    <b>{item.title}</b>
                    <span>{item.text}</span>
                  </div>
                </div>
              )
            })}
            {loadingInsights && <Skeleton height={64} />}
          </div>
        </Card>
        <Card title="Health score trend">
          <HealthTrendChart snapshots={history} />
        </Card>
      </div>

      {insights && (
        <Card title="When do commits happen?" className="">
          <WeekdayChart counts={insights.commits_by_weekday} />
        </Card>
      )}
    </>
  )
}
