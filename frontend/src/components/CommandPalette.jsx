import React, { useMemo, useState } from 'react'
import { PAGES } from '../lib/format'

export default function CommandPalette({ repos, onClose, onNavigate, onSelectRepo, onToggleTheme }) {
  const [query, setQuery] = useState('')

  const items = useMemo(() => {
    const all = [
      ...PAGES.map(page => ({ id: `page-${page.id}`, group: 'Go to', label: page.label, run: () => onNavigate(page.id) })),
      { id: 'theme', group: 'Actions', label: 'Toggle light / dark theme', run: onToggleTheme },
      ...repos.map(repo => ({ id: `repo-${repo.id}`, group: 'Repositories', label: repo.full_name, run: () => onSelectRepo(repo) })),
    ]
    const needle = query.trim().toLowerCase()
    return all.filter(item => item.label.toLowerCase().includes(needle)).slice(0, 30)
  }, [query, repos, onNavigate, onSelectRepo, onToggleTheme])

  const choose = item => {
    item.run()
    onClose()
  }

  return (
    <div className="overlay" onMouseDown={event => event.target === event.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette" onKeyDown={event => event.key === 'Escape' && onClose()}>
        <input
          autoFocus
          className="input"
          placeholder="Type a page, action or repository..."
          aria-label="Command search"
          value={query}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={event => event.key === 'Enter' && items[0] && choose(items[0])}
        />
        <div style={{ maxHeight: 340, overflowY: 'auto' }}>
          {items.length === 0 && <p className="muted" style={{ padding: 12 }}>Nothing found.</p>}
          {items.map((item, index) => (
            <React.Fragment key={item.id}>
              {(index === 0 || items[index - 1].group !== item.group) && <div className="group-title">{item.group}</div>}
              <button className="opt" onClick={() => choose(item)}>{item.label}</button>
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  )
}
