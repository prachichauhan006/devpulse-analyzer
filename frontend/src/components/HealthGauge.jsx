import React, { useEffect, useState } from 'react'
import { scoreLabel, scoreTone, toneColor } from '../lib/format'

export default function HealthGauge({ score, size = 168 }) {
  const radius = 68
  const circumference = 2 * Math.PI * radius
  const [shown, setShown] = useState(0)
  const color = toneColor(scoreTone(score))

  // animate from 0 to the score after mount
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(score))
    return () => cancelAnimationFrame(frame)
  }, [score])

  return (
    <div className="gauge" style={{ width: size, height: size }} role="img" aria-label={`Health score ${score} out of 100, ${scoreLabel(score)}`}>
      <svg width={size} height={size} viewBox="0 0 168 168">
        <circle cx="84" cy="84" r={radius} fill="none" stroke="var(--card-2)" strokeWidth="12" />
        <circle
          className="arc"
          cx="84" cy="84" r={radius} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round"
          strokeDasharray={`${(shown / 100) * circumference} ${circumference}`}
        />
      </svg>
      <div className="center">
        <div className="num" style={{ color }}>{score}</div>
        <div className="muted" style={{ fontSize: 12 }}>{scoreLabel(score)}</div>
      </div>
    </div>
  )
}
