import React from 'react'
import { scoreTone, toneColor } from '../lib/format'

export default function HealthBreakdown({ components }) {
  return (
    <div>
      {components.map(item => {
        const tone = scoreTone(item.score)
        return (
          <div className="bar-row" key={item.key}>
            <div className="top">
              <span>
                {item.label} <span className="muted mono" style={{ fontSize: 11 }}>· weight {item.weight}%</span>
              </span>
              <span className="mono" style={{ color: toneColor(tone), fontWeight: 700 }}>
                {item.score === null ? 'n/a' : `${item.score}`}
              </span>
            </div>
            <div className="bar" role="progressbar" aria-valuenow={item.score ?? 0} aria-valuemin={0} aria-valuemax={100} aria-label={item.label}>
              <i style={{ width: `${item.score ?? 0}%`, background: toneColor(tone) }} />
            </div>
            <div className="note">{item.explanation}</div>
          </div>
        )
      })}
    </div>
  )
}
