import React from 'react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export default function HealthTrendChart({ snapshots }) {
  const points = snapshots.map(snapshot => ({
    date: new Date(snapshot.analyzed_at).toLocaleDateString(),
    score: snapshot.health_score,
  }))

  return (
    <div style={{
      background: '#111118',
      border: '1px solid #1e1e2e',
      borderRadius: 16,
      padding: 24,
      marginBottom: 24,
    }}>
      <div style={{
        fontSize: 13,
        fontWeight: 700,
        letterSpacing: '2px',
        textTransform: 'uppercase',
        color: '#6b6b80',
        fontFamily: 'Space Mono, monospace',
        marginBottom: 16,
      }}>Health Score Trend</div>
      {points.length < 2 ? (
        <div style={{ color: '#6b6b80', fontSize: 12, fontFamily: 'Space Mono, monospace' }}>
          Analyze this repository again later to see its score history.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={170}>
          <LineChart data={points}>
            <XAxis dataKey="date" tick={{ fill: '#6b6b80', fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 100]} tick={{ fill: '#6b6b80', fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: '#1a1a24', border: '1px solid #2a2a3a', borderRadius: 8 }}
              labelStyle={{ color: '#6b6b80' }}
            />
            <Line type="monotone" dataKey="score" name="Health score" stroke="#7c6dfa" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
