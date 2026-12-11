import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiPost } from '../api/client'
import DashboardSidebar from '../components/DashboardSidebar'
import RepositorySelector from '../components/RepositorySelector'
import {
  CodeHealthView,
  DashboardOverview,
  PullRequestsView,
} from '../components/DashboardViews'
import useDashboardData from '../hooks/useDashboardData'

const pageDetails = {
  dashboard: { eyebrow: 'Overview', title: 'Dashboard' },
  health: { eyebrow: 'Analysis', title: 'Code Health' },
  prs: { eyebrow: 'Review', title: 'Pull Requests' },
}

function StatusMessage({ children, error = false }) {
  return (
    <div role={error ? 'alert' : 'status'} style={{
      color: error ? '#fa6d8f' : '#6b6b80',
      padding: '24px 0',
      fontFamily: 'Space Mono, monospace',
      fontSize: 13,
    }}>
      {children}
    </div>
  )
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const [selectedRepo, setSelectedRepo] = useState(null)
  const [activePage, setActivePage] = useState('dashboard')
  const [logoutError, setLogoutError] = useState('')
  const {
    user,
    repos,
    loadingAccount,
    accountError,
    stats,
    loadingStats,
    statsError,
    history,
    historyError,
  } = useDashboardData(selectedRepo, setSelectedRepo)

  const handleLogout = async () => {
    try {
      await apiPost('/auth/logout')
      navigate('/')
    } catch (error) {
      setLogoutError(error.message)
    }
  }

  const page = pageDetails[activePage]

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <DashboardSidebar
        activePage={activePage}
        onNavigate={setActivePage}
        user={user}
        onLogout={handleLogout}
      />

      <main style={{ marginLeft: 220, flex: 1, padding: '32px 36px', background: '#0a0a0f' }}>
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '3px', textTransform: 'uppercase', color: '#7c6dfa', marginBottom: 8, fontFamily: 'Space Mono, monospace' }}>
            {page.eyebrow}
          </div>
          <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-1px' }}>
            {page.title}
          </h1>
        </div>

        {loadingAccount && <StatusMessage>Loading your GitHub account and repositories...</StatusMessage>}
        {accountError && <StatusMessage error>{accountError}</StatusMessage>}
        {logoutError && <StatusMessage error>{logoutError}</StatusMessage>}
        {!loadingAccount && !accountError && repos.length === 0 && (
          <StatusMessage>No repositories were found for this GitHub account.</StatusMessage>
        )}

        {repos.length > 0 && (
          <RepositorySelector
            repos={repos}
            selectedRepo={selectedRepo}
            onSelect={setSelectedRepo}
            loading={loadingStats}
          />
        )}

        {statsError && <StatusMessage error>{statsError}</StatusMessage>}
        {historyError && <StatusMessage error>{historyError}</StatusMessage>}
        {loadingStats && !stats && <StatusMessage>Loading repository analysis...</StatusMessage>}

        {stats && !loadingStats && !statsError && (
          <>
            {activePage === 'dashboard' && <DashboardOverview stats={stats} history={history} />}
            {activePage === 'health' && <CodeHealthView stats={stats} />}
            {activePage === 'prs' && <PullRequestsView stats={stats} />}
          </>
        )}
      </main>
    </div>
  )
}
