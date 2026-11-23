import { Capacitor } from '@capacitor/core'

const PROD = 'https://grapplr-bice.vercel.app'
export const appUrl = (path) => `${Capacitor.isNativePlatform() ? PROD : window.location.origin}${path}`
export const claimUrl = (gymId) => appUrl(`/claim/${encodeURIComponent(gymId)}`)

export const webUrl = (url) => (!url ? null : /^https?:\/\//i.test(url) ? url : `https://${url}`)

export const instagramUrl = (handle) =>
  handle ? `https://instagram.com/${encodeURIComponent(handle.trim().replace(/^@/, ''))}` : null

export async function invite() {
  const data = {
    title: 'Grapplr MMA Connect',
    text: 'Come find training partners with me on Grapplr MMA Connect. Oss!',
    url: window.location.origin,
  }
  if (navigator.share) {
    try {
      await navigator.share(data)
    } catch {
      // user cancelled the share sheet
    }
    return
  }
  await navigator.clipboard?.writeText(data.url)
  alert('Invite link copied to your clipboard!')
}
