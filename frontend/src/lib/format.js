export function scoreTone(score) {
  if (score === null || score === undefined) return 'muted'
  if (score >= 70) return 'good'
  if (score >= 40) return 'warn'
  return 'bad'
}

export function toneColor(tone) {
  return { good: 'var(--good)', warn: 'var(--warn)', bad: 'var(--bad)' }[tone] || 'var(--muted)'
}

export function scoreLabel(score) {
  const tone = scoreTone(score)
  return { good: 'Healthy', warn: 'Room to improve', bad: 'Needs attention' }[tone] || 'No data'
}

export function formatHours(hours) {
  if (hours === null || hours === undefined) return '—'
  if (hours < 1) return `${Math.round(hours * 60)}m`
  if (hours < 48) return `${Math.round(hours)}h`
  return `${(hours / 24).toFixed(1)}d`
}

export function formatPercent(value) {
  return value === null || value === undefined ? '—' : `${Math.round(value)}%`
}

export function heatLevel(count, max) {
  if (!count) return 0
  return Math.min(4, Math.max(1, Math.ceil((count / Math.max(max, 1)) * 4)))
}

export const CHART_COLORS = ['#8b7cff', '#ff6fa5', '#34d399', '#fbbf24', '#38bdf8', '#fb923c', '#94a3b8']

export const PAGES = [
  { id: 'dashboard', label: 'Dashboard', eyebrow: 'Overview' },
  { id: 'health', label: 'Code Health', eyebrow: 'Analysis' },
  { id: 'prs', label: 'Pull Requests', eyebrow: 'Review' },
]
