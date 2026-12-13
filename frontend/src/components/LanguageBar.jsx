import React from 'react'
import { CHART_COLORS } from '../lib/format'

export default function LanguageBar({ languages }) {
  if (!languages?.length) return <p className="muted">No language data for this repository.</p>
  return (
    <div>
      <div className="lang-bar" role="img" aria-label="Language breakdown">
        {languages.map((item, index) => (
          <span key={item.name} title={`${item.name} ${item.percent}%`} style={{ width: `${item.percent}%`, background: CHART_COLORS[index % CHART_COLORS.length] }} />
        ))}
      </div>
      <div className="lang-legend">
        {languages.map((item, index) => (
          <span key={item.name}>
            <i className="dot" style={{ background: CHART_COLORS[index % CHART_COLORS.length] }} />
            {item.name} <b className="mono">{item.percent}%</b>
          </span>
        ))}
      </div>
    </div>
  )
}
