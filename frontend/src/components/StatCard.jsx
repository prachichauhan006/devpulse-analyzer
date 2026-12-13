import React from 'react'
import { Area, AreaChart, ResponsiveContainer } from 'recharts'

export default function StatCard({ label, value, hint, icon: Icon, color = 'var(--accent)', spark }) {
  return (
    <div className="card stat">
      <div className="label">
        {Icon && <Icon size={15} aria-hidden="true" />}
        {label}
      </div>
      <div className="value" style={{ color }}>{value}</div>
      {hint && <div className="hint">{hint}</div>}
      {spark && spark.length > 1 && (
        <div className="spark" style={{ width: 120, height: 46 }} aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={spark}>
              <Area type="monotone" dataKey="v" stroke={color} fill={color} fillOpacity={0.18} strokeWidth={2} dot={false} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
