import { useEffect, useState } from 'react'
import { apiGet } from '../api/client'

export default function useDashboardData(selectedRepo, setSelectedRepo) {
  const [accountResult, setAccountResult] = useState(null)
  const [statsResult, setStatsResult] = useState(null)
  const account = accountResult
  const statsKey = selectedRepo ? selectedRepo.full_name : null
  const repositoryStats = statsResult?.key === statsKey ? statsResult : null

  useEffect(() => {
    let active = true

    Promise.all([
      apiGet('/auth/me'),
      apiGet('/repos'),
    ])
      .then(([account, repositories]) => {
        if (!active) return
        setAccountResult({
          user: account,
          repos: repositories,
          error: '',
          loading: false,
        })
        setSelectedRepo(repositories[0] || null)
      })
      .catch(error => {
        if (active) {
          setAccountResult({
            user: null,
            repos: [],
            error: error.message,
            loading: false,
          })
        }
      })

    return () => {
      active = false
    }
  }, [setSelectedRepo])

  useEffect(() => {
    if (!selectedRepo) return undefined

    let active = true
    const [owner, repository] = selectedRepo.full_name.split('/')
    const key = selectedRepo.full_name

    apiGet(`/repo/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/stats`)
      .then(data => {
        if (active) setStatsResult({ key, stats: data, error: '', loading: false })
      })
      .catch(error => {
        if (active) {
          setStatsResult({ key, stats: null, error: error.message, loading: false })
        }
      })

    return () => {
      active = false
    }
  }, [selectedRepo])

  return {
    user: account?.user || null,
    repos: account?.repos || [],
    loadingAccount: !account,
    accountError: account?.error || '',
    stats: repositoryStats?.stats || null,
    loadingStats: Boolean(statsKey) && (!repositoryStats || repositoryStats.loading),
    statsError: repositoryStats?.error || '',
  }
}
