// First-touch attribution: how did this person find Grapplr? Saved on their profile at signup.
const KEY = 'grapplr.ref'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const clip = (s) => String(s ?? '').slice(0, 80)

export function captureReferral() {
  try {
    if (localStorage.getItem(KEY)) return
    const params = new URLSearchParams(window.location.search)
    const ref = params.get('ref')
    const utm = params.get('utm_source')
    const host = document.referrer ? new URL(document.referrer).hostname : ''
    const referrer = host && host !== window.location.hostname ? host : ''
    if (!ref && !utm && !referrer) return
    localStorage.setItem(KEY, JSON.stringify({ ref, utm, referrer, landing: window.location.pathname, at: Date.now() }))
  } catch {
    // storage unavailable (private mode); attribution is best effort
  }
}

export function joinedVia() {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (!r) return null
    return {
      source: clip(UUID.test(r.ref ?? '') ? 'invite' : r.utm || r.ref || r.referrer),
      referrer: clip(r.referrer),
      landing: clip(r.landing),
      ...(UUID.test(r.ref ?? '') && { referredBy: r.ref }),
    }
  } catch {
    return null
  }
}
