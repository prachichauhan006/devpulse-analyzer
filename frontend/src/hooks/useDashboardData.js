import { useEffect, useState } from 'react'
import { apiGet } from '../api/client'

const enc = encodeURIComponent

export default function useDashboardData(selectedRepo, setSelectedRepo, reloadKey = 0, weights = null) {
  const [account, setAccount] = useState(null)
  const [repoState, setRepoState] = useState(null)
  const [customState, setCustomState] = useState(null)
  const key = selectedRepo ? selectedRepo.full_name : null

  // 1) who is logged in + repository list
  useEffect(() => {
    let active = true
    Promise.all([apiGet('/auth/me'), apiGet('/repos')])
      .then(([user, repos]) => {
        if (!active) return
        setAccount({ user, repos, error: '', status: 200 })
        setSelectedRepo(current => current || repos[0] || null)
      })
      .catch(error => {
        if (active) setAccount({ user: null, repos: [], error: error.message, status: error.status || 0 })
      })
    return () => {
      active = false
    }
  }, [setSelectedRepo, reloadKey])

  // 2) stats -> insights -> history, in that order (insights updates the newest history point)
  useEffect(() => {
    if (!key) return undefined
    let active = true
    const [owner, repo] = key.split('/')
    const base = `/repo/${enc(owner)}/${enc(repo)}`
    const merge = patch => active && setRepoState(prev => ({ ...(prev?.key === key ? prev : { key }), ...patch }))

    async function load() {
      try {
        const stats = await apiGet(`${base}/stats`)
        merge({ stats, error: '' })
      } catch (error) {
        merge({ stats: null, error: error.message })
        return
      }
      try {
        const insights = await apiGet(`${base}/insights`)
        merge({ insights, insightsError: '' })
      } catch (error) {
        merge({ insights: null, insightsError: error.message })
      }
      try {
        const history = await apiGet(`/repos/${enc(owner)}/${enc(repo)}/history`)
        merge({ history: history.snapshots })
      } catch {
        merge({ history: [] })
      }
    }

    load()
    return () => {
      active = false
    }
  }, [key, reloadKey])

  // 3) what-if health score with custom weights (never written to history)
  useEffect(() => {
    if (!key || !weights) return undefined
    let active = true
    const [owner, repo] = key.split('/')
    apiGet(`/repo/${enc(owner)}/${enc(repo)}/insights`, { weights })
      .then(insights => active && setCustomState({ key, weights, insights, error: '' }))
      .catch(error => active && setCustomState({ key, weights, insights: null, error: error.message }))
    return () => {
      active = false
    }
  }, [key, weights])

  const current = repoState?.key === key ? repoState : null
  const custom = customState?.key === key && customState?.weights === weights ? customState : null

  return {
    user: account?.user || null,
    repos: account?.repos || [],
    loadingAccount: !account,
    accountError: account?.error || '',
    accountStatus: account?.status || 0,
    stats: current?.stats || null,
    statsError: current?.error || '',
    loadingStats: Boolean(key) && (!current || (!current.stats && !current.error)),
    insights: (weights && custom?.insights) || current?.insights || null,
    insightsError: current?.insightsError || custom?.error || '',
    loadingInsights: Boolean(current?.stats) && current.insights === undefined && !current.insightsError,
    loadingWeights: Boolean(weights) && !custom,
    history: current?.history || [],
  }
}
