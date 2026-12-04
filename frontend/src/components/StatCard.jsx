import React from 'react'

export default function StatCard({ label, value, sub, accent, icon }) {
  return (
    <div style={{
      background: '#111118', border: '1px solid #1e1e2e',
      borderRadius: 16, padding: 24, flex: 1, minWidth: 160,
      position: 'relative', overflow: 'hidden'
    }}>
      <div style={{ position: 'absolute', top: 16, right: 16, fontSize: 22, opacity: 0.12 }}>{icon}</div>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase', color: '#6b6b80', marginBottom: 12, fontFamily: 'Space Mono, monospace' }}>{label}</div>
      <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: '-2px', color: accent, lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ marginTop: 8, fontSize: 12, color: '#4a4a5a', fontFamily: 'Space Mono, monospace' }}>{sub}</div>}
    </div>
  )
}
