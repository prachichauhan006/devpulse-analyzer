import React from 'react'

export default function RepositorySelector({ repos, selectedRepo, onSelect, loading }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 32 }}>
      <span style={{ fontSize: 13, color: '#6b6b80', fontFamily: 'Space Mono, monospace' }}>Repository</span>
      <select value={selectedRepo?.full_name || ''} onChange={event => onSelect(repos.find(repo => repo.full_name === event.target.value) || null)}
        disabled={!repos.length}
        style={{
          background: '#111118', border: '1px solid #2a2a3a', color: '#e8e8f0',
          borderRadius: 10, padding: '10px 16px', fontSize: 14,
          fontFamily: 'Syne, sans-serif', minWidth: 280, outline: 'none'
        }}>
        {repos.length ? repos.map(repo => <option key={repo.full_name} value={repo.full_name}>{repo.full_name}</option>) : <option value="">No repositories</option>}
      </select>
      {selectedRepo?.language && (
        <span style={{
          background: 'rgba(124,109,250,0.1)', border: '1px solid rgba(124,109,250,0.25)',
          color: '#7c6dfa', borderRadius: 8, padding: '4px 12px',
          fontSize: 12, fontFamily: 'Space Mono, monospace'
        }}>{selectedRepo.language}</span>
      )}
      {loading && <span role="status" style={{ color: '#6b6b80', fontSize: 12, fontFamily: 'Space Mono, monospace' }}>Loading...</span>}
    </div>
  )
}
