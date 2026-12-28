import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarDays, Handshake, MapPin, Share2, SlidersHorizontal, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar from '../components/Avatar.jsx'
import Spinner from '../components/Spinner.jsx'
import SwipeCard from '../components/SwipeCard.jsx'
import api from '../lib/api.js'
import { BELTS, FOCUS } from '../lib/constants.js'
import { distanceMiles } from '../lib/geo.js'
import { invite } from '../lib/links.js'

const DISTANCES = [
  { value: 10, label: '10 mi' },
  { value: 25, label: '25 mi' },
  { value: 50, label: '50 mi' },
  { value: 0, label: 'Anywhere' },
]

function MatchModal({ me, partner, onMessage, onClose }) {
  return (
    <motion.div
      className="slash-bg fixed inset-0 z-50 grid place-items-center overflow-hidden bg-black/90 p-6 backdrop-blur"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onClick={onClose}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgb(37_99_235/0.35),transparent_60%)]" />
      <motion.div className="relative w-full max-w-md text-center" onClick={(e) => e.stopPropagation()}>
        <motion.p
          className="display text-shine text-7xl md:text-8xl"
          initial={{ scale: 3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.5 }}
        >
          It’s on!
        </motion.p>
        <div className="mt-6 flex items-center justify-center">
          {[me, partner].map((p, i) => (
            <motion.div
              key={p.uid ?? i}
              initial={{ x: i ? 300 : -300, rotate: i ? 20 : -20 }}
              animate={{ x: 0, rotate: i ? 4 : -4 }}
              transition={{ type: 'spring', stiffness: 400, damping: 18 }}
              className="relative"
            >
              <Avatar name={p.name} photo={p.photo} size="xl" className="h-36! w-36! rounded-2xl! ring-4 ring-blue-500" />
              <p className="display mt-2 text-2xl text-white">{p.name.split(' ')[0]}</p>
            </motion.div>
          ))}
        </div>
        <motion.span
          className="display absolute left-1/2 top-[58%] -translate-x-1/2 text-6xl text-blue-500 drop-shadow-[0_0_20px_rgb(59_130_246)]"
          initial={{ scale: 0 }}
          animate={{ scale: [0, 1.6, 1] }}
          transition={{ delay: 0.35, duration: 0.4 }}
        >
          VS
        </motion.span>
        <p className="mt-4 text-slate-500">You both want to train. Set up rounds or meet at the next open mat.</p>
        <div className="mt-6 grid gap-2">
          <button className="btn btn-primary py-3 text-base" onClick={onMessage}>Send a message</button>
          <button className="btn btn-ghost py-3" onClick={onClose}>Keep swiping</button>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function Discover() {
  const { user, profile, blocked } = useAuth()
  const navigate = useNavigate()
  const [people, setPeople] = useState(null)
  const [gyms, setGyms] = useState({})
  const [filters, setFilters] = useState({ belt: '', focus: '', miles: 50, role: '' })
  const [showFilters, setShowFilters] = useState(false)
  const [dir, setDir] = useState(1)
  const [match, setMatch] = useState(null)

  useEffect(() => {
    let alive = true
    Promise.all([api.listProfiles(), api.getSwipedIds(user.uid), api.listGyms(), api.listFeaturedMembers?.().catch(() => []) ?? []])
      .then(([all, swiped, gymList, featured]) => {
        if (!alive) return
        const seen = new Set(swiped)
        setGyms(Object.fromEntries(gymList.map((g) => [g.id, g])))
        const boosted = new Set(featured)
        setPeople(all.filter((p) => p.uid !== user.uid && p.name && !seen.has(p.uid) && !blocked.has(p.uid)).map((p) => (boosted.has(p.uid) ? { ...p, featured: true } : p)))
      })
      .catch((err) => {
        console.error(err)
        if (alive) setPeople([])
      })
    return () => {
      alive = false
    }
  }, [user.uid, blocked])

  const deck = useMemo(() => {
    if (!people) return []
    return people
      .map((p) => ({ ...p, miles: distanceMiles(profile, p), teammate: !!profile.gymId && p.gymId === profile.gymId }))
      .filter(
        (p) =>
          (!filters.belt || p.belt === filters.belt) &&
          (!filters.role || (p.role ?? 'member') === filters.role) &&
          (!filters.focus || p.focus?.includes(filters.focus)) &&
          (!filters.miles || p.miles == null || p.miles <= filters.miles),
      )
      .sort((a, b) => !!b.featured - !!a.featured || b.teammate - a.teammate || (a.miles ?? 1e9) - (b.miles ?? 1e9))
  }, [people, filters, profile])

  async function handleSwipe(person, liked) {
    setDir(liked ? 1 : -1)
    setPeople((list) => list.filter((p) => p.uid !== person.uid))
    try {
      const res = await api.swipe(user.uid, person.uid, liked)
      if (res.match) setMatch(person)
    } catch (err) {
      console.error(err)
    }
  }

  if (!people) return <Spinner />
  const top = deck[0]

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="kicker">{deck.length} fighters near you</p>
          <h1 className="display text-4xl sm:text-5xl">Find your partner</h1>
          <p className="hidden text-sm text-slate-500 sm:block">Swipe right to roll, left to pass.</p>
        </div>
        <button className={`btn btn-outline ${showFilters ? 'border-blue-300 text-blue-700' : ''}`} onClick={() => setShowFilters((s) => !s)}>
          <SlidersHorizontal className="h-4 w-4" /> Filters
        </button>
      </div>

      {showFilters && (
        <div className="card mb-4 grid grid-cols-2 gap-2 p-3">
          <select className="input px-2" value={filters.role} onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value }))} aria-label="Role">
            <option value="">Partners & coaches</option>
            <option value="member">Training partners</option>
            <option value="instructor">Coaches only</option>
          </select>
          <select className="input px-2" value={filters.belt} onChange={(e) => setFilters((f) => ({ ...f, belt: e.target.value }))} aria-label="Belt">
            <option value="">Any belt</option>
            {BELTS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
          </select>
          <select className="input px-2" value={filters.focus} onChange={(e) => setFilters((f) => ({ ...f, focus: e.target.value }))} aria-label="Focus">
            <option value="">Any style</option>
            {FOCUS.map((f) => <option key={f}>{f}</option>)}
          </select>
          <select className="input px-2" value={filters.miles} onChange={(e) => setFilters((f) => ({ ...f, miles: +e.target.value }))} aria-label="Distance">
            {DISTANCES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </div>
      )}

      {profile.lat == null && (
        <Link to="/onboarding" className="mb-4 flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-800">
          <MapPin className="h-4 w-4 shrink-0" /> Add your location or home gym to see who’s nearby.
        </Link>
      )}

      <div className="relative h-[540px]">
        {deck.length === 0 && (
          <div className="card absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">
              <Handshake className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-xl font-bold">You’ve met everyone nearby</h2>
            <p className="mt-2 text-sm text-slate-500">
              Widen your filters, invite your training partners, or meet new people at an open mat.
            </p>
            <div className="mt-6 grid w-full gap-2">
              <Link to="/events" className="btn btn-primary"><CalendarDays className="h-4 w-4" /> Find an open mat</Link>
              <button className="btn btn-outline" onClick={invite}><Share2 className="h-4 w-4" /> Invite friends</button>
            </div>
          </div>
        )}
        <AnimatePresence custom={dir} initial={false}>
          {deck.slice(0, 3).map((p, i) => (
            <SwipeCard key={p.uid} person={p} gym={gyms[p.gymId]} index={i} onSwipe={(liked) => handleSwipe(p, liked)} />
          ))}
        </AnimatePresence>
      </div>

      {top && (
        <div className="mt-6 flex items-center justify-center gap-6">
          <button
            className="grid h-16 w-16 place-items-center rounded-full border border-slate-200 bg-surface text-slate-500 shadow-lg shadow-slate-900/5 transition hover:scale-105 hover:text-slate-800 active:scale-95"
            onClick={() => handleSwipe(top, false)}
            aria-label="Pass"
          >
            <X className="h-7 w-7" />
          </button>
          <button
            className="grid h-20 w-20 place-items-center rounded-full bg-blue-600 text-white shadow-xl shadow-blue-600/50 transition hover:scale-105 hover:bg-blue-500 active:scale-95"
            onClick={() => handleSwipe(top, true)}
            aria-label="Roll"
          >
            <Handshake className="h-9 w-9" />
          </button>
        </div>
      )}

      <AnimatePresence>
        {match && (
          <MatchModal
            me={profile}
            partner={match}
            onClose={() => setMatch(null)}
            onMessage={() => navigate(`/crew/${match.uid}`)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
