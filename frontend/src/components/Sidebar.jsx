import React from 'react'
import { GitPullRequest, HeartPulse, LayoutDashboard, LogOut, Zap } from 'lucide-react'
import { PAGES } from '../lib/format'

const ICONS = { dashboard: LayoutDashboard, health: HeartPulse, prs: GitPullRequest }

export default function Sidebar({ activePage, onNavigate, user, onLogout, open, onClose }) {
  return (
    <>
      {open && <div className="overlay" style={{ zIndex: 25, padding: 0 }} onClick={onClose} aria-hidden="true" />}
      <aside className="sidebar" data-open={open} aria-label="Main navigation">
        <div className="brand">
          <span className="brand-mark"><Zap size={18} aria-hidden="true" /></span>
          DevPulse
        </div>
        <nav className="nav">
          {PAGES.map(page => {
            const Icon = ICONS[page.id]
            return (
              <button
                key={page.id}
                className="nav-item"
                aria-current={activePage === page.id ? 'page' : undefined}
                onClick={() => {
                  onNavigate(page.id)
                  onClose()
                }}
              >
                <Icon size={17} aria-hidden="true" />
                {page.label}
              </button>
            )
          })}
        </nav>
        {user && (
          <div className="user-box">
            <img src={user.avatar_url} alt="" />
            <div className="who">
              <b>{user.name || user.login}</b>
              <span>@{user.login}</span>
            </div>
            <button className="btn btn-icon" onClick={onLogout} aria-label="Log out" title="Log out">
              <LogOut size={16} />
            </button>
          </div>
        )}
      </aside>
    </>
  )
}
