import { useCallback, useEffect, useState } from 'react'

function readStoredTheme() {
  try {
    return localStorage.getItem('devpulse-theme') || 'dark'
  } catch {
    return 'dark'
  }
}

export default function useTheme() {
  const [theme, setTheme] = useState(readStoredTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('devpulse-theme', theme)
    } catch {
      // storage can be unavailable (private mode); the theme still works for this visit
    }
  }, [theme])

  const toggle = useCallback(() => setTheme(current => (current === 'dark' ? 'light' : 'dark')), [])
  return [theme, toggle]
}
