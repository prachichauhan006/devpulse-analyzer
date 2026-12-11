export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
export const isApiConfigured = Boolean(API_BASE_URL)

export async function apiGet(path, params = {}) {
  if (!isApiConfigured) {
    throw new Error('VITE_API_URL is not configured. Set it in frontend/.env and restart the Vite server.')
  }

  const query = new URLSearchParams(params)
  const url = `${API_BASE_URL}${path}${query.size ? `?${query}` : ''}`

  return request(url)
}

export async function apiPost(path, body) {
  if (!isApiConfigured) {
    throw new Error('VITE_API_URL is not configured. Set it in frontend/.env and restart the Vite server.')
  }
  return request(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
}

async function request(url, options = {}) {
  let response
  try {
    response = await fetch(url, { ...options, credentials: 'include' })
  } catch (error) {
    throw new Error('Unable to reach the DevPulse API. Check your connection and try again.', { cause: error })
  }

  if (!response.ok) {
    const error = new Error(
      response.status === 401
        ? 'Your session has expired. Please log in again.'
        : response.status === 429
          ? 'Too many requests. Please wait a moment and try again.'
          : `DevPulse API request failed (${response.status}).`,
    )
    error.status = response.status
    throw error
  }

  if (response.status === 204) return null
  return response.json()
}

export function getLoginUrl(includePrivate = false) {
  if (!isApiConfigured) return '#'
  return `${API_BASE_URL}/auth/login${includePrivate ? '?include_private=true' : ''}`
}
