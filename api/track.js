// Counts gym page views and contact clicks for the owner stats dashboard. Daily counters only, nothing personal.
import { createClient } from '@supabase/supabase-js'

const KINDS = new Set(['view', 'website', 'phone', 'directions'])
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|python|curl|wget/i

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return res.status(204).end()
  if (BOT.test(req.headers['user-agent'] ?? '')) return res.status(204).end()
  let body = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      return res.status(400).end()
    }
  }
  const gym = String(body?.gym ?? '').slice(0, 64)
  const kind = String(body?.kind ?? '')
  const src = body?.src === 'web' ? 'web' : 'app'
  if (!gym || !KINDS.has(kind)) return res.status(400).end()
  const db = createClient(url, key, { auth: { persistSession: false } })
  await db.rpc('track_gym_event', { gid: gym, k: kind, s: src }).then(() => null, () => null)
  res.status(204).end()
}
