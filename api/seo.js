// Public, crawlable gym directory pages (rewritten from /martial-arts/* and /gym/* in vercel.json).
// Rendered on demand and cached at Vercel's edge, so 40k+ pages cost nothing to build.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { SITE, buildDirectory, cityUrl, gymUrl, stateUrl } from './_lib/directory.js'
import { cityPage, gymPage, hubPage, notFoundPage, statePage } from './_lib/render.js'

let dir
async function directory() {
  if (dir) return dir
  let json
  try {
    json = JSON.parse(readFileSync(join(process.cwd(), 'public/data/gyms.json'), 'utf8'))
  } catch {
    json = await (await fetch(`${SITE}/data/gyms.json`)).json()
  }
  return (dir = buildDirectory(json))
}

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY

// Community data (claims, schedules, member-reported prices) makes each gym page unique. Best effort only.
async function community(id) {
  if (!SB_URL || !SB_KEY) return {}
  const get = (q) =>
    fetch(`${SB_URL}/rest/v1/${q}`, { headers: { apikey: SB_KEY, authorization: `Bearer ${SB_KEY}` }, signal: AbortSignal.timeout(1500) })
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => [])
  const eq = encodeURIComponent(id)
  const [gyms, schedules, prices] = await Promise.all([
    get(`gyms?id=eq.${eq}&select=owner_uid,data`),
    get(`schedules?gym_id=eq.${eq}&select=classes`),
    get(`gym_prices?gym_id=eq.${eq}&select=drop_in,monthly,open_mat&limit=200`),
  ])
  return { claimed: Boolean(gyms[0]?.owner_uid), perk: String(gyms[0]?.data?.memberPerk ?? '').slice(0, 120), classes: schedules[0]?.classes ?? [], prices }
}

// Featured gyms (paid or in a free founding period) are listed first on city pages and badged. Cached per instance for 5 minutes.
let featuredCache = { at: 0, ids: new Set() }
async function featuredIds() {
  if (!SB_URL || !SB_KEY || Date.now() - featuredCache.at < 300000) return featuredCache.ids
  const ids = await fetch(`${SB_URL}/rest/v1/featured_gyms?select=gym_id&status=in.(active,trialing,past_due)&current_period_end=gt.${Date.now()}`, {
    headers: { apikey: SB_KEY, authorization: `Bearer ${SB_KEY}` },
    signal: AbortSignal.timeout(1500),
  })
    .then((r) => (r.ok ? r.json() : null))
    .then((rows) => (rows ? new Set(rows.map((r) => r.gym_id)) : null))
    .catch(() => null)
  if (ids) featuredCache = { at: Date.now(), ids }
  return featuredCache.ids
}

function send(res, status, html, maxAge) {
  res.setHeader('content-type', 'text/html; charset=utf-8')
  res.setHeader('cache-control', `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=604800`)
  res.status(status).send(html)
}

const ROUTE_PARAMS = new Set(['gym', 'slug', 'st', 'city', 'disc', 'id'])
function redirect(req, res, to) {
  const keep = new URLSearchParams(Object.entries(req.query ?? {}).filter(([k]) => !ROUTE_PARAMS.has(k)).map(([k, v]) => [k, String(v)]))
  res.setHeader('cache-control', 'public, s-maxage=86400')
  res.redirect(301, keep.size ? `${to}?${keep}` : to)
}

export default async function handler(req, res) {
  const q = req.query ?? {}
  const d = await directory()
  const featured = await featuredIds()

  if (q.gym) {
    const g = d.byId.get(String(q.gym))
    if (!g) return send(res, 404, notFoundPage(), 3600)
    if (q.slug !== g.slug) return redirect(req, res, gymUrl(g))
    return send(res, 200, gymPage(d, g, { ...(await community(g.id)), featured: featured.has(g.id) }, featured), 3600)
  }

  if (!q.st) return send(res, 200, hubPage(d), 86400)
  const st = String(q.st).toUpperCase()
  if (q.st !== st.toLowerCase() || (q.city && q.city !== String(q.city).toLowerCase()) || (q.disc && q.disc !== String(q.disc).toLowerCase())) {
    return redirect(req, res, q.city ? cityUrl(st, String(q.city).toLowerCase(), q.disc && String(q.disc).toLowerCase()) : stateUrl(st))
  }
  const out = q.city ? cityPage(d, st, q.city, q.disc, featured) : statePage(d, st, featured)
  if (!out) return send(res, 404, notFoundPage(), 3600)
  if (out.redirect) return redirect(req, res, out.redirect)
  return send(res, 200, out, 86400)
}
