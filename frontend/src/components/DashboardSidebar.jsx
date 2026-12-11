import React from 'react'

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: '◈' },
  { id: 'health', label: 'Code Health', icon: '◉' },
  { id: 'prs', label: 'Pull Requests', icon: '⊞' },
]

export default function DashboardSidebar({ activePage, onNavigate, user, onLogout }) {
  return (
    <aside style={{
      width: 220, minHeight: '100vh', background: '#0d0d14',
      borderRight: '1px solid #1e1e2e', display: 'flex',
      flexDirection: 'column', position: 'fixed', left: 0, top: 0, bottom: 0
    }}>
      <div style={{ padding: '28px 20px 24px', borderBottom: '1px solid #1e1e2e', display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 34, height: 34, borderRadius: 8,
          background: 'linear-gradient(135deg, #7c6dfa, #fa6d8f)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16
        }}>⚡</div>
        <span style={{ fontSize: 17, fontWeight: 800 }}>DevPulse</span>
      </div>

      <nav style={{ flex: 1, padding: '16px 12px' }}>
        {navItems.map(item => (
          <button key={item.id} onClick={() => onNavigate(item.id)}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 12,
              padding: '10px 12px', borderRadius: 10, marginBottom: 4,
              background: activePage === item.id ? 'rgba(124,109,250,0.15)' : 'transparent',
              color: activePage === item.id ? '#7c6dfa' : '#6b6b80',
              fontSize: 14, fontWeight: activePage === item.id ? 700 : 500,
              border: activePage === item.id ? '1px solid rgba(124,109,250,0.3)' : '1px solid transparent',
              fontFamily: 'Syne, sans-serif', textAlign: 'left'
            }}>
            <span>{item.icon}</span> {item.label}
          </button>
        ))}
      </nav>

      {user && (
        <div style={{ padding: '16px 20px', borderTop: '1px solid #1e1e2e' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <img src={user.avatar_url} alt="" style={{ width: 32, height: 32, borderRadius: '50%', border: '2px solid #2a2a3a' }} />
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{user.name || user.login}</div>
              <div style={{ fontSize: 11, color: '#6b6b80', fontFamily: 'Space Mono, monospace' }}>@{user.login}</div>
            </div>
          </div>
          <button onClick={onLogout} style={{ color: '#6b6b80', fontSize: 12, padding: 0 }}>Log out</button>
        </div>
      )}
    </aside>
  )
}
