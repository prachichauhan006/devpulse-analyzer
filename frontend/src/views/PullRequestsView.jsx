import React, { useMemo, useState } from 'react'
import { ArrowDownUp, GitMerge, GitPullRequest, GitPullRequestClosed, Timer } from 'lucide-react'
import StatCard from '../components/StatCard'
import { Card, EmptyState } from '../components/ui'
import { formatHours, formatPercent } from '../lib/format'

function status(pr) {
  if (pr.merged) return 'merged'
  return pr.state
}

const CHIP = { open: 'good', merged: 'accent', closed: 'bad' }

export default function PullRequestsView({ stats, insights }) {
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [newestFirst, setNewestFirst] = useState(true)

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return stats.pr_list
      .filter(pr => filter === 'all' || status(pr) === filter)
      .filter(pr => !needle || `${pr.title} ${pr.user} ${pr.number}`.toLowerCase().includes(needle))
      .sort((a, b) => (newestFirst ? 1 : -1) * (new Date(b.created_at) - new Date(a.created_at)))
  }, [stats.pr_list, filter, query, newestFirst])

  const total = stats.open_prs + stats.closed_prs
  const mergeRate = insights?.pr_merge_rate ?? (total ? (stats.closed_prs * 100) / total : null)

  return (
    <>
      <div className="grid g4">
        <StatCard label="Open" value={stats.open_prs} icon={GitPullRequest} color="var(--good)" />
        <StatCard label="Closed" value={stats.closed_prs} icon={GitPullRequestClosed} color="var(--accent-2)" />
        <StatCard label="Merge rate" value={formatPercent(mergeRate)} hint="of recently closed PRs" icon={GitMerge} color="var(--warn)" />
        <StatCard label="Median cycle time" value={formatHours(insights?.median_pr_cycle_hours)} hint={`first review ${formatHours(insights?.median_first_review_hours)}`} icon={Timer} />
      </div>

      <Card title="Recent pull requests">
        <div className="toolbar">
          <div className="tabs" role="group" aria-label="Filter by status">
            {['all', 'open', 'merged', 'closed'].map(value => (
              <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>
                {value[0].toUpperCase() + value.slice(1)}
              </button>
            ))}
          </div>
          <input className="input" type="search" placeholder="Search title or author..." aria-label="Search pull requests" value={query} onChange={event => setQuery(event.target.value)} />
          <button className="btn" onClick={() => setNewestFirst(value => !value)}>
            <ArrowDownUp size={14} aria-hidden="true" /> {newestFirst ? 'Newest first' : 'Oldest first'}
          </button>
        </div>

        {stats.pr_list.length === 0 ? (
          <EmptyState title="No pull requests yet" icon={GitPullRequest}>
            Pull requests will show up here once someone opens one in this repository.
          </EmptyState>
        ) : rows.length === 0 ? (
          <EmptyState title="Nothing matches" icon={GitPullRequest}>Try a different filter or search term.</EmptyState>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Status</th><th>Pull request</th><th>Author</th><th>Opened</th></tr>
              </thead>
              <tbody>
                {rows.map(pr => (
                  <tr key={pr.number}>
                    <td><span className={`chip ${CHIP[status(pr)]}`}>{status(pr)}</span></td>
                    <td><b>#{pr.number}</b> {pr.title}</td>
                    <td className="mono muted">@{pr.user}</td>
                    <td className="muted">{new Date(pr.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  )
}
