import { useEffect, useMemo, useState } from 'react'
import { BarChart3, ExternalLink, Eye, Navigation, Phone } from 'lucide-react'
import api from '../lib/api.js'

const DAY = 86400000
const METRICS = [
  { kind: 'view', label: 'Page views', icon: Eye },
  { kind: 'website', label: 'Website clicks', icon: ExternalLink },
  { kind: 'phone', label: 'Calls', icon: Phone },
  { kind: 'directions', label: 'Directions', icon: Navigation },
]

const dayMs = (d) => Date.parse(`${d}T00:00:00Z`)

// Owner-only dashboard: what Grapplr sent this gym in the last 30 days, and a 12-week trend.
export default function GymStats({ gymId }) {
  const [rows, setRows] = useState(null)
  useEffect(() => {
    api.getGymStats(gymId, 90).then(setRows).catch(() => setRows([]))
  }, [gymId])

  const { now, prev, weeks, since } = useMemo(() => {
    const today = Date.parse(new Date().toISOString().slice(0, 10))
    const now = {}
    const prev = {}
    const weeks = Array.from({ length: 12 }, () => ({ view: 0, website: 0 }))
    let first = null
    for (const r of rows ?? []) {
      const t = dayMs(r.day)
      const age = Math.floor((today - t) / DAY)
      first = first == null ? t : Math.min(first, t)
      if (age < 30) now[r.kind] = (now[r.kind] ?? 0) + r.n
      else if (age < 60) prev[r.kind] = (prev[r.kind] ?? 0) + r.n
      const w = 11 - Math.floor(age / 7)
      if (w >= 0 && weeks[w][r.kind] != null) weeks[w][r.kind] += r.n
    }
    return { now, prev, weeks, since: first }
  }, [rows])

  if (!rows) return null
  const max = Math.max(1, ...weeks.map((w) => w.view))
  const tracked = since ? Math.max(1, Math.round((Date.now() - since) / DAY)) : 0

  return (
    <section className="card p-5" aria-labelledby="gym-stats-title">
      <h2 id="gym-stats-title" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-400">
        <BarChart3 className="h-4 w-4" /> What Grapplr sent you · last 30 days
      </h2>
      {!rows.length ? (
        <p className="mt-3 text-sm text-slate-500">No visits counted yet. Views and clicks from your Grapplr page show up here within a day.</p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {METRICS.map(({ kind, label, icon: Icon }) => {
              const n = now[kind] ?? 0
              const p = prev[kind] ?? 0
              return (
                <div key={kind} className="rounded-xl border border-slate-200 p-3">
                  <p className="flex items-center gap-1.5 text-xs text-slate-500"><Icon className="h-3.5 w-3.5" /> {label}</p>
                  <p className="display mt-1 text-3xl">{n.toLocaleString()}</p>
                  {tracked > 45 && p > 0 && <p className="text-xs text-slate-400">{n >= p ? '+' : ''}{Math.round(((n - p) / p) * 100)}% vs the 30 days before</p>}
                </div>
              )
            })}
          </div>
          <p className="mt-5 text-xs font-semibold text-slate-500">Page views by week</p>
          <div className="mt-2 flex h-24 items-end gap-1" role="img" aria-label="Weekly page views for the last 12 weeks">
            {weeks.map((w, i) => (
              <div key={i} className="flex-1 rounded-t bg-blue-600/80" style={{ height: `${Math.max(2, (w.view / max) * 100)}%` }} title={`${w.view} views, ${w.website} website clicks`} />
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-400">
            Counts come from your Grapplr page only{tracked ? `, tracked for ${tracked} day${tracked === 1 ? '' : 's'}` : ''}. Website links carry utm_source=grapplr, so these visits also show in your own site analytics.
          </p>
        </>
      )}
    </section>
  )
}
