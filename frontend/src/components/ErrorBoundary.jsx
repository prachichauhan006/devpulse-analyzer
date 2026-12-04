import React from 'react'

export default class ErrorBoundary extends React.Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <main style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 32,
          background: '#0a0a0f',
          color: '#e8e8f0',
          textAlign: 'center',
          fontFamily: 'Syne, sans-serif',
        }}>
          <div>
            <h1 style={{ color: '#fa6d8f' }}>DevPulse ran into a problem</h1>
            <p style={{ color: '#6b6b80', marginBottom: 24 }}>
              The page could not be displayed. Reload to try again.
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{
                padding: '12px 20px',
                border: 0,
                borderRadius: 10,
                background: '#7c6dfa',
                color: '#fff',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Reload page
            </button>
          </div>
        </main>
      )
    }

    return this.props.children
  }
}
