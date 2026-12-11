import React from 'react'
import { Menu, Moon, RefreshCw, Search, Sun } from 'lucide-react'
import RepoCombobox from './RepoCombobox'

export default function Topbar({ repos, selectedRepo, onSelectRepo, busy, theme, onToggleTheme, onRefresh, onOpenPalette, onOpenMenu }) {
  return (
    <header className="topbar">
      <button className="btn btn-icon menu-btn" onClick={onOpenMenu} aria-label="Open menu"><Menu size={18} /></button>
      {repos.length > 0 && <RepoCombobox repos={repos} selected={selectedRepo} onSelect={onSelectRepo} busy={busy} />}
      <span className="spacer" />
      <button className="btn" onClick={onOpenPalette} aria-label="Open command palette">
        <Search size={15} aria-hidden="true" />
        <span className="kbd-hint">Search</span>
        <span className="kbd kbd-hint">Ctrl K</span>
      </button>
      <button className="btn btn-icon" onClick={onRefresh} aria-label="Re-analyze repository" title="Re-analyze">
        <RefreshCw size={16} className={busy ? 'muted' : ''} />
      </button>
      <button className="btn btn-icon" onClick={onToggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
        {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    </header>
  )
}
