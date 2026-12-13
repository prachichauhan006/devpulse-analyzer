import React from 'react'
import { Inbox, TriangleAlert, Info } from 'lucide-react'

export function Skeleton({ height = 20, width = '100%', style }) {
  return <div className="skeleton" style={{ height, width, ...style }} aria-hidden="true" />
}

export function EmptyState({ title, children, icon = Inbox }) {
  const Icon = icon
  return (
    <div className="empty">
      <Icon size={30} aria-hidden="true" />
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  )
}

export function Banner({ kind = 'info', children, action }) {
  const Icon = kind === 'error' ? TriangleAlert : Info
  return (
    <div className={`banner ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden="true" />
      <div style={{ flex: 1 }}>{children}</div>
      {action}
    </div>
  )
}

export function Card({ title, aside, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {title && (
        <h2>
          <span>{title}</span>
          {aside}
        </h2>
      )}
      {children}
    </section>
  )
}
