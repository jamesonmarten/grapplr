import { Capacitor } from '@capacitor/core'

const PROD = 'https://grapplr.org'
// Paid featured listings are sold on the web only; native builds never show them (App Store 3.1.1).
export const isNative = Capacitor.isNativePlatform()
export const appUrl = (path) => `${Capacitor.isNativePlatform() ? PROD : window.location.origin}${path}`
export const claimUrl = (gymId) => appUrl(`/claim/${encodeURIComponent(gymId)}`)

export const webUrl = (url) => (!url ? null : /^https?:\/\//i.test(url) ? url : `https://${url}`)

export const instagramUrl = (handle) =>
  handle ? `https://instagram.com/${encodeURIComponent(handle.trim().replace(/^@/, ''))}` : null

export const gymShareUrl = (gymId, uid) => appUrl(`/gym/${encodeURIComponent(gymId)}${uid ? `?ref=${uid}` : ''}`)

export async function share(data) {
  if (navigator.share) {
    try {
      await navigator.share(data)
    } catch {
      // user cancelled the share sheet
    }
    return
  }
  await navigator.clipboard?.writeText(data.url)
  alert('Link copied to your clipboard!')
}

export async function invite(uid) {
  const data = {
    title: 'Grapplr MMA Connect',
    text: 'Come find training partners with me on Grapplr MMA Connect. Oss!',
    url: appUrl(typeof uid === 'string' ? `/?ref=${uid}` : '/'),
  }
  return share(data)
}
