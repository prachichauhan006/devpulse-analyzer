import React from 'react'

export default function HealthRing({ score }) {
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const dash = (score / 100) * circumference
  const color = score >= 70 ? '#4ade80' : score >= 40 ? '#fbbf24' : '#fa6d8f'

  return (
    <div style={{ position: 'relative', width: 140, height: 140 }}>
      <svg width={140} height={140} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={70} cy={70} r={radius} fill="none" stroke="#1e1e2e" strokeWidth={10} />
        <circle cx={70} cy={70} r={radius} fill="none" stroke={color} strokeWidth={10}
          strokeDasharray={`${dash} ${circumference}`} strokeLinecap="round" />
      </svg>
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center'
      }}>
        <span style={{ fontSize: 28, fontWeight: 800, color, letterSpacing: '-1px' }}>{score}</span>
        <span style={{ fontSize: 10, color: '#6b6b80', fontFamily: 'Space Mono, monospace' }}>/ 100</span>
      </div>
    </div>
  )
}
