import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronsUpDown, Lock, Search, Star } from 'lucide-react'

export default function RepoCombobox({ repos, selected, onSelect, busy }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef(null)

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return repos.filter(repo => repo.full_name.toLowerCase().includes(needle))
  }, [repos, query])

  useEffect(() => {
    if (!open) return undefined
    const close = event => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  const choose = repo => {
    onSelect(repo)
    setOpen(false)
    setQuery('')
  }

  return (
    <div className="combo" ref={rootRef} onKeyDown={event => event.key === 'Escape' && setOpen(false)}>
      <button className="btn combo-btn" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(value => !value)}>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selected ? selected.full_name : 'Select repository'}
        </span>
        <ChevronsUpDown size={15} aria-hidden="true" className={busy ? 'muted' : ''} />
      </button>
      {open && (
        <div className="combo-menu">
          <div style={{ position: 'relative' }}>
            <Search size={14} aria-hidden="true" style={{ position: 'absolute', left: 10, top: 12 }} className="muted" />
            <input
              autoFocus
              className="input"
              style={{ width: '100%', paddingLeft: 32 }}
              placeholder="Search repositories..."
              aria-label="Search repositories"
              value={query}
              onChange={event => setQuery(event.target.value)}
              onKeyDown={event => event.key === 'Enter' && results[0] && choose(results[0])}
            />
          </div>
          <div className="combo-list" role="listbox" aria-label="Repositories">
            {results.length === 0 && <p className="muted" style={{ padding: 10 }}>No repository matches "{query}".</p>}
            {results.map(repo => (
              <button key={repo.id} role="option" aria-selected={repo.full_name === selected?.full_name} className="opt" onClick={() => choose(repo)}>
                <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {repo.private && <Lock size={12} aria-label="private" style={{ marginRight: 6 }} />}
                  {repo.name}
                </span>
                <small>
                  {repo.language || '—'} · <Star size={10} aria-hidden="true" /> {repo.stargazers_count}
                </small>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
