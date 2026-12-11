import React from 'react'

export default class ErrorBoundary extends React.Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 32, textAlign: 'center' }}>
        <div>
          <h1 style={{ color: 'var(--bad)', marginBottom: 8 }}>DevPulse ran into a problem</h1>
          <p className="muted" style={{ marginBottom: 20 }}>The page could not be displayed. Reload to try again.</p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>Reload page</button>
        </div>
      </main>
    )
  }
}
