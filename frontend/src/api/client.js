export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
export const isApiConfigured = Boolean(API_BASE_URL)

export async function apiGet(path, params = {}) {
  if (!isApiConfigured) {
    throw new Error('VITE_API_URL is not configured. Set it in frontend/.env and restart the Vite server.')
  }

  const query = new URLSearchParams(params)
  const url = `${API_BASE_URL}${path}${query.size ? `?${query}` : ''}`

  let response
  try {
    response = await fetch(url)
  } catch (error) {
    throw new Error('Unable to reach the DevPulse API. Check your connection and try again.', { cause: error })
  }

  if (!response.ok) {
    throw new Error(`DevPulse API request failed (${response.status}).`)
  }

  return response.json()
}

export function getLoginUrl() {
  return isApiConfigured ? `${API_BASE_URL}/auth/login` : '#'
}
