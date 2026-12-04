import { useEffect, useState } from 'react'
import { apiGet } from '../api/client'

export default function useDashboardData(token, selectedRepo, setSelectedRepo) {
  const [accountResult, setAccountResult] = useState(null)
  const [statsResult, setStatsResult] = useState(null)
  const account = accountResult?.token === token ? accountResult : null
  const statsKey = token && selectedRepo ? `${token}:${selectedRepo.full_name}` : null
  const repositoryStats = statsResult?.key === statsKey ? statsResult : null

  useEffect(() => {
    if (!token) return undefined

    let active = true

    Promise.all([
      apiGet('/user', { token }),
      apiGet('/repos', { token }),
    ])
      .then(([account, repositories]) => {
        if (!active) return
        setAccountResult({
          token,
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
            token,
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
  }, [token, setSelectedRepo])

  useEffect(() => {
    if (!token || !selectedRepo) return undefined

    let active = true
    const [owner, repository] = selectedRepo.full_name.split('/')
    const key = `${token}:${selectedRepo.full_name}`

    apiGet(`/repo/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/stats`, { token })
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
  }, [selectedRepo, token])

  return {
    user: account?.user || null,
    repos: account?.repos || [],
    loadingAccount: Boolean(token) && (!account || account.loading),
    accountError: account?.error || '',
    stats: repositoryStats?.stats || null,
    loadingStats: Boolean(statsKey) && (!repositoryStats || repositoryStats.loading),
    statsError: repositoryStats?.error || '',
  }
}
