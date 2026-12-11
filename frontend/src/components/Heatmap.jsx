import React from 'react'
import { heatLevel } from '../lib/format'

// GitHub-style grid: columns are weeks, rows are weekdays (Mon..Sun)
export default function Heatmap({ days }) {
  if (!days?.length) return null
  const max = Math.max(...days.map(day => day.count), 1)
  const firstWeekday = (new Date(`${days[0].date}T00:00:00Z`).getUTCDay() + 6) % 7
  const cells = [...Array(firstWeekday).fill(null), ...days]

  return (
    <div className="heat" role="img" aria-label="Commit heatmap for the last 12 weeks">
      {cells.map((day, index) =>
        day ? (
          <i key={day.date} data-l={heatLevel(day.count, max)} title={`${day.date}: ${day.count} commit${day.count === 1 ? '' : 's'}`} />
        ) : (
          <i key={`blank-${index}`} style={{ background: 'transparent' }} />
        ),
      )}
    </div>
  )
}
