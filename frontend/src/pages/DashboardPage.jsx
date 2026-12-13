import React, { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiPost } from '../api/client'
import CommandPalette from '../components/CommandPalette'
import Sidebar from '../components/Sidebar'
import Topbar from '../components/Topbar'
import { Banner, EmptyState, Skeleton } from '../components/ui'
import useDashboardData from '../hooks/useDashboardData'
import useTheme from '../hooks/useTheme'
import { PAGES } from '../lib/format'
import HealthView from '../views/HealthView'
import OverviewView from '../views/OverviewView'
import PullRequestsView from '../views/PullRequestsView'

function LoadingGrid() {
  return (
    <>
      <div className="grid g4">{[0, 1, 2, 3].map(index => <Skeleton key={index} height={116} />)}</div>
      <div className="grid g2"><Skeleton height={290} /><Skeleton height={290} /></div>
    </>
  )
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const [theme, toggleTheme] = useTheme()
  const [selectedRepo, setSelectedRepo] = useState(null)
  const [activePage, setActivePage] = useState('dashboard')
  const [menuOpen, setMenuOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [weights, setWeights] = useState(null)
  const [logoutError, setLogoutError] = useState('')

  const data = useDashboardData(selectedRepo, setSelectedRepo, reloadKey, weights)
  const { user, repos, loadingAccount, accountError, accountStatus, stats, statsError, loadingStats } = data

  // Ctrl/Cmd + K opens the command palette
  useEffect(() => {
    const onKey = event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen(open => !open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const handleLogout = async () => {
    try {
      await apiPost('/auth/logout')
      navigate('/')
    } catch (error) {
      setLogoutError(error.message)
    }
  }

  const selectRepo = useCallback(repo => {
    setWeights(null)
    setSelectedRepo(repo)
  }, [])

  const page = PAGES.find(item => item.id === activePage)
  const sessionExpired = accountStatus === 401
  const retry = <button className="btn" onClick={() => setReloadKey(value => value + 1)}>Retry</button>

  return (
    <div className="app">
      <Sidebar activePage={activePage} onNavigate={setActivePage} user={user} onLogout={handleLogout} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="main">
        <Topbar
          repos={repos}
          selectedRepo={selectedRepo}
          onSelectRepo={selectRepo}
          busy={loadingStats}
          theme={theme}
          onToggleTheme={toggleTheme}
          onRefresh={() => setReloadKey(value => value + 1)}
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenMenu={() => setMenuOpen(true)}
        />
        <main className="content">
          <div className="page-head">
            <div className="eyebrow">{page.eyebrow}</div>
            <h1>{page.title ?? page.label}</h1>
          </div>

          {loadingAccount && <LoadingGrid />}
          {sessionExpired && (
            <Banner kind="error" action={<button className="btn btn-primary" onClick={() => navigate('/')}>Log in</button>}>
              {accountError}
            </Banner>
          )}
          {accountError && !sessionExpired && <Banner kind="error" action={retry}>{accountError}</Banner>}
          {logoutError && <Banner kind="error">{logoutError}</Banner>}
          {!loadingAccount && !accountError && repos.length === 0 && (
            <EmptyState title="No repositories found">This GitHub account has no repositories DevPulse can read yet.</EmptyState>
          )}

          {statsError && <Banner kind="error" action={retry}>{statsError}</Banner>}
          {loadingStats && !stats && !statsError && repos.length > 0 && <LoadingGrid />}

          {stats && !statsError && (
            <>
              {activePage === 'dashboard' && (
                <OverviewView stats={stats} insights={data.insights} loadingInsights={data.loadingInsights} insightsError={data.insightsError} history={data.history} />
              )}
              {activePage === 'health' && (
                <HealthView
                  stats={stats}
                  insights={data.insights}
                  loadingInsights={data.loadingInsights}
                  weightsApplied={Boolean(weights)}
                  loadingWeights={data.loadingWeights}
                  onApplyWeights={setWeights}
                  onResetWeights={() => setWeights(null)}
                />
              )}
              {activePage === 'prs' && <PullRequestsView stats={stats} insights={data.insights} />}
            </>
          )}
        </main>
      </div>
      {paletteOpen && (
        <CommandPalette
          repos={repos}
          onClose={() => setPaletteOpen(false)}
          onNavigate={setActivePage}
          onSelectRepo={selectRepo}
          onToggleTheme={toggleTheme}
        />
      )}
    </div>
  )
}
