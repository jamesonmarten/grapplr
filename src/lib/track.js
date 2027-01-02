import { appUrl } from './links.js'
import { isGymDemo } from './gymDemo.js'

// Fire-and-forget count for the gym owner's stats dashboard (page views and contact clicks).
export function trackGym(gym, kind) {
  if (!gym || isGymDemo) return
  try {
    const body = JSON.stringify({ gym, kind, src: 'app' })
    const url = appUrl('/api/track')
    if (!navigator.sendBeacon?.(url, new Blob([body], { type: 'application/json' }))) {
      fetch(url, { method: 'POST', body, headers: { 'content-type': 'application/json' }, keepalive: true }).catch(() => {})
    }
  } catch {
    // Stats are best effort.
  }
}

// Tags links to a gym's own site so the gym sees Grapplr visits in its own analytics.
export function withUtm(url) {
  if (!url) return url
  try {
    const u = new URL(url)
    if (!u.searchParams.has('utm_source')) {
      u.searchParams.set('utm_source', 'grapplr')
      u.searchParams.set('utm_medium', 'referral')
      u.searchParams.set('utm_campaign', 'gym_listing')
    }
    return u.toString()
  } catch {
    return url
  }
}
