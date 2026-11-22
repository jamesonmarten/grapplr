import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ExternalLink, MapPin, Radio, Ticket, Trophy } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import Spinner from './Spinner.jsx'
import { eventDate, fetchLiveEvents, formatPrice } from '../lib/liveEvents.js'

const RADII = [50, 150, 300]

function ago(iso) {
  const m = Math.round((Date.now() - new Date(iso)) / 60000)
  return m < 60 ? `${Math.max(m, 1)}m ago` : `${Math.round(m / 60)}h ago`
}

export function LiveEventCard({ e, compact = false }) {
  const d = eventDate(e)
  const price = formatPrice(e.price)
  const tickets = e.source === 'Ticketmaster'
  return (
    <a
      href={e.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`card group flex overflow-hidden transition hover:border-blue-500 ${compact ? '' : 'flex-col sm:flex-row'}`}
    >
      {!compact && (
        <div className="relative h-36 shrink-0 overflow-hidden bg-linear-to-br from-blue-600 to-blue-950 sm:h-auto sm:w-48">
          {e.image && <img src={e.image} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
          <span className="absolute left-2 top-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">{e.source}</span>
        </div>
      )}
      <div className="flex min-w-0 flex-1 gap-3 p-4">
        {d && (
          <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-blue-600 text-white">
            <span className="text-[10px] font-bold uppercase">{d.toLocaleString([], { month: 'short' })}</span>
            <span className="font-display text-2xl leading-none">{d.getDate()}</span>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-blue-500">
            {tickets ? <Ticket className="h-3 w-3" /> : <Trophy className="h-3 w-3" />} {e.kind}
            {e.status && e.status !== 'On sale' && e.status !== 'Registration open' && <span className="text-red-400"> · {e.status}</span>}
          </p>
          <h3 className="truncate font-semibold text-slate-900 group-hover:text-blue-500">{e.title}</h3>
          <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" /> {[e.venue, e.city].filter(Boolean).join(' · ')}
            {e.miles != null && ` · ${e.miles} mi`}
          </p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-slate-900">{price ?? (tickets ? 'See prices' : 'Fees on registration page')}</span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-500">
              {tickets ? 'Tickets' : 'Register'} <ExternalLink className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </div>
    </a>
  )
}

export default function LiveEvents() {
  const { profile } = useAuth()
  const [radius, setRadius] = useState(150)
  const [state, setState] = useState({ loading: true })
  const here = profile.lat != null ? { lat: profile.lat, lng: profile.lng } : {}

  useEffect(() => {
    let alive = true
    setState((s) => ({ ...s, loading: true }))
    fetchLiveEvents({ ...here, radius })
      .then((data) => alive && setState({ loading: false, ...data }))
      .catch((err) => alive && setState({ loading: false, error: err.message }))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [radius, profile.lat, profile.lng])

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="kicker flex items-center gap-1.5"><Radio className="h-3.5 w-3.5 animate-pulse" /> Live calendar</p>
          <h2 className="display text-4xl">Tournaments & fight nights</h2>
          <p className="text-sm text-slate-500">
            {profile.lat != null ? `Within ${radius} miles of ${profile.city || 'you'}` : 'Across the US — add your city on your profile to see what’s near you'}
            {state.updated && ` · updated ${ago(state.updated)}`}
          </p>
        </div>
        {profile.lat != null && (
          <div className="flex gap-1">
            {RADII.map((r) => (
              <button key={r} onClick={() => setRadius(r)} className={`rounded-full px-3 py-1 text-xs font-bold ${radius === r ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>{r} mi</button>
            ))}
          </div>
        )}
      </div>

      {state.loading ? (
        <Spinner />
      ) : state.error ? (
        <p className="card p-6 text-center text-sm text-slate-500">{state.error}</p>
      ) : state.events.length === 0 ? (
        <p className="card p-6 text-center text-sm text-slate-500">No tournaments listed nearby yet. Try a wider radius.</p>
      ) : (
        <motion.ul className="grid gap-3" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.03 } } }}>
          {state.events.slice(0, 30).map((e) => (
            <motion.li key={e.id} variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}>
              <LiveEventCard e={e} />
            </motion.li>
          ))}
        </motion.ul>
      )}
      <p className="text-xs text-slate-400">
        Tournament listings from <a className="underline" href="https://smoothcomp.com" target="_blank" rel="noopener noreferrer">Smoothcomp</a>
        {state.sources?.ticketmaster && <> · tickets & prices from <a className="underline" href="https://www.ticketmaster.com" target="_blank" rel="noopener noreferrer">Ticketmaster</a></>}
        . Dates and fees can change — always confirm on the organizer’s page.
      </p>
    </section>
  )
}
