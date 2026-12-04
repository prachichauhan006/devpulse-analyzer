import React from 'react'

export default function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: '#1a1a24', border: '1px solid #2a2a3a',
      borderRadius: 8, padding: '8px 12px',
      fontSize: 12, fontFamily: 'Space Mono, monospace'
    }}>
      <div style={{ color: '#6b6b80', marginBottom: 4 }}>{label}</div>
      <div style={{ color: '#7c6dfa', fontWeight: 700 }}>{payload[0].value} commits</div>
    </div>
  )
}
