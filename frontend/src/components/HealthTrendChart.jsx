import React from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState } from './ui'
import { TrendingUp } from 'lucide-react'

export default function HealthTrendChart({ snapshots }) {
  const points = snapshots.map(snapshot => ({
    date: new Date(snapshot.analyzed_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    score: snapshot.health_score,
  }))

  if (points.length < 2) {
    return (
      <EmptyState title="Score history builds over time" icon={TrendingUp}>
        Every analysis is saved. Come back later and this chart will show how the health score moves.
      </EmptyState>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={190}>
      <LineChart data={points} margin={{ top: 6, right: 8, bottom: 0, left: -22 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 6" vertical={false} />
        <XAxis dataKey="date" tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis domain={[0, 100]} tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12 }} />
        <Line type="monotone" dataKey="score" name="Health score" stroke="#8b7cff" strokeWidth={2.5} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  )
}
