import { useCallback, useEffect, useState } from 'react'

// Learned techniques are kept on-device so the library works without an account.
const KEY = 'grapplr.learned'
const EVENT = 'grapplr:learned'

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}
  } catch {
    return {}
  }
}

export const progressKey = (disc, id) => `${disc}/${id}`

export function useLearnProgress() {
  const [learned, setLearned] = useState(read)

  useEffect(() => {
    const sync = () => setLearned(read())
    window.addEventListener(EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const toggle = useCallback((key) => {
    const next = { ...read() }
    if (next[key]) delete next[key]
    else next[key] = Date.now()
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      // storage unavailable; progress lasts for this page view only
    }
    setLearned(next)
    window.dispatchEvent(new Event(EVENT))
  }, [])

  return { learned, toggle }
}
