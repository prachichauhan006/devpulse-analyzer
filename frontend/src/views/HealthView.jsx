import React, { useState } from 'react'
import { Lightbulb } from 'lucide-react'
import HealthBreakdown from '../components/HealthBreakdown'
import HealthGauge from '../components/HealthGauge'
import { Banner, Card, Skeleton } from '../components/ui'

const TIPS = {
  activity: 'Commit small changes often. Around 30 commits a month earns full marks.',
  team: 'Invite a collaborator or write docs so more than one person can maintain the code.',
  pr_flow: 'Open smaller pull requests, ask for a review quickly, and merge or close stale ones.',
  freshness: 'Push something this week. Even docs or tests show that the project is alive.',
}

const DEFAULTS = { activity: 35, team: 20, pr_flow: 25, freshness: 20 }
const LABELS = { activity: 'Commit activity', team: 'Team & bus factor', pr_flow: 'PR flow', freshness: 'Freshness' }

function WeightsEditor({ onApply, onReset, applied, loading }) {
  const [values, setValues] = useState(DEFAULTS)
  const total = Object.values(values).reduce((sum, value) => sum + value, 0)

  return (
    <Card title="Customize weights">
      <p className="muted" style={{ marginBottom: 14 }}>
        What matters most to your team? Adjust the sliders to see a what-if score. This does not change your saved history.
      </p>
      {Object.keys(DEFAULTS).map(key => (
        <div className="slider-row" key={key}>
          <label htmlFor={`w-${key}`}>{LABELS[key]}</label>
          <input id={`w-${key}`} type="range" min="0" max="100" value={values[key]} onChange={event => setValues(prev => ({ ...prev, [key]: Number(event.target.value) }))} />
          <span className="mono">{values[key]}</span>
        </div>
      ))}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8 }}>
        <button className="btn btn-primary" disabled={total === 0 || loading} onClick={() => onApply(Object.entries(values).map(([key, value]) => `${key}=${value}`).join(','))}>
          {loading ? 'Calculating...' : 'Recalculate'}
        </button>
        {applied && (
          <button
            className="btn"
            onClick={() => {
              setValues(DEFAULTS)
              onReset()
            }}
          >
            Reset to default
          </button>
        )}
      </div>
    </Card>
  )
}

export default function HealthView({ stats, insights, loadingInsights, weightsApplied, loadingWeights, onApplyWeights, onResetWeights }) {
  if (loadingInsights && !insights) {
    return <div className="grid g2e"><Skeleton height={300} /><Skeleton height={300} /></div>
  }
  if (!insights) {
    return (
      <Banner kind="error">
        Detailed health analysis is unavailable right now. The basic score for this repository is {stats.health_score}/100.
      </Banner>
    )
  }

  const weakest = [...insights.health.components]
    .filter(item => item.score !== null && item.score < 70)
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)

  return (
    <>
      {weightsApplied && <Banner kind="info">Showing a what-if score with your custom weights. It is not saved to history.</Banner>}
      <div className="grid g2e">
        <Card title="Health score">
          <HealthGauge score={insights.health.score} size={190} />
          <p className="muted" style={{ textAlign: 'center', marginTop: 14 }}>
            Weighted from four signals. Metrics without data are skipped and the other weights are rescaled.
          </p>
        </Card>
        <Card title="Score breakdown">
          <HealthBreakdown components={insights.health.components} />
        </Card>
      </div>
      <div className="grid g2e">
        <Card title="How to improve">
          {weakest.length === 0 ? (
            <p className="muted">Every signal looks strong. Keep the momentum going.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {weakest.map(item => (
                <div className="insight" key={item.key}>
                  <span className="ico" style={{ background: 'color-mix(in srgb, var(--warn) 14%, transparent)', color: 'var(--warn)' }}>
                    <Lightbulb size={17} aria-hidden="true" />
                  </span>
                  <div>
                    <b>{item.label}</b>
                    <span>{TIPS[item.key]}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
        <WeightsEditor onApply={onApplyWeights} onReset={onResetWeights} applied={weightsApplied} loading={loadingWeights} />
      </div>
    </>
  )
}
