import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Building2, Clock, ExternalLink, List, LocateFixed, MapPin, Navigation, Phone, Plus, Radar, Search, Send, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Chip from '../components/Chip.jsx'
import MapView from '../components/MapView.jsx'
import RequestTrainModal from '../components/RequestTrainModal.jsx'
import api from '../lib/api.js'
import { DISCIPLINES, SPOT_TYPES } from '../lib/constants.js'
import { distanceMiles, formatMiles, getPosition, reverseCity, searchCities } from '../lib/geo.js'
import { webUrl } from '../lib/links.js'
import { searchArea } from '../lib/osm.js'
import { fetchLiveEvents } from '../lib/liveEvents.js'
import { LiveEventCard } from '../components/LiveEvents.jsx'

const ORLANDO = [28.5384, -81.3789]

function SpotForm({ point, onClose, onSaved }) {
  const { user } = useAuth()
  const [form, setForm] = useState({ name: '', type: SPOT_TYPES[0], schedule: '', description: '', disciplines: ['BJJ'], approximate: false })
  const [city, setCity] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  useEffect(() => {
    reverseCity(point).then(setCity).catch(() => {})
  }, [point])

  async function submit(e) {
    e.preventDefault()
    if (!form.name.trim()) return setError('Give the spot a name.')
    setBusy(true)
    const private_ = form.approximate || form.type === 'Garage / home mats'
    const round = (v) => +v.toFixed(private_ ? 2 : 5)
    try {
      onSaved(
        await api.createSpot(user.uid, {
          ...form,
          name: form.name.trim(),
          description: form.description.trim(),
          approximate: private_,
          city,
          lat: round(point.lat),
          lng: round(point.lng),
        }),
      )
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <motion.form
      onSubmit={submit}
      className="absolute inset-x-0 bottom-0 z-[600] max-h-[85%] overflow-y-auto rounded-t-3xl border border-slate-200 bg-surface p-5 shadow-2xl sm:inset-x-auto sm:bottom-4 sm:left-4 sm:w-[400px] sm:rounded-3xl"
      initial={{ y: 60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="kicker">Add a training spot</p>
          <p className="mt-1 text-sm text-slate-500">{city || 'Locating…'}</p>
        </div>
        <button type="button" className="btn btn-ghost px-2" onClick={onClose} aria-label="Cancel"><X className="h-5 w-5" /></button>
      </div>
      <div className="mt-3 space-y-3">
        <input className="input" maxLength={80} placeholder="Name (e.g. Riverside Park Sunday Rolls)" value={form.name} onChange={(e) => set('name', e.target.value)} />
        <select className="input" value={form.type} onChange={(e) => set('type', e.target.value)} aria-label="Type">
          {SPOT_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <input className="input" maxLength={60} placeholder="When (e.g. Sat 10am, weekdays 6pm)" value={form.schedule} onChange={(e) => set('schedule', e.target.value)} />
        <textarea className="input resize-none" rows={2} maxLength={400} placeholder="What to bring, cost, who’s welcome" value={form.description} onChange={(e) => set('description', e.target.value)} />
        <div className="flex flex-wrap gap-1.5">
          {DISCIPLINES.map((d) => (
            <Chip key={d} active={form.disciplines.includes(d)} onClick={() => set('disciplines', form.disciplines.includes(d) ? form.disciplines.filter((x) => x !== d) : [...form.disciplines, d])}>{d}</Chip>
          ))}
        </div>
        {form.type === 'Garage / home mats' ? (
          <p className="rounded-xl bg-blue-50 px-3 py-2 text-xs text-blue-800">Home spots only show an approximate area (~1 km). Visitors must send a request and you share the address after approving them.</p>
        ) : (
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={form.approximate} onChange={(e) => set('approximate', e.target.checked)} />
            Only show approximate location
          </label>
        )}
        {error && <p className="text-sm text-red-500">{error}</p>}
        <button type="submit" className="btn btn-primary w-full py-3" disabled={busy}>{busy ? 'Submitting…' : 'Submit for review'}</button>
        <p className="text-center text-xs text-slate-400">New spots are reviewed for safety before they appear to everyone.</p>
      </div>
    </motion.form>
  )
}

function PlaceSheet({ place, me, onClose, onRequest }) {
  const miles = distanceMiles(me, place)
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`
  const spot = place.kind === 'spot'
  return (
    <motion.div
      className="absolute inset-x-0 bottom-0 z-[600] rounded-t-3xl border border-slate-200 bg-surface p-5 shadow-2xl sm:inset-x-auto sm:bottom-4 sm:left-4 sm:w-[380px] sm:rounded-3xl"
      initial={{ y: 60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 60, opacity: 0 }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-[10px] font-bold uppercase tracking-widest ${spot ? 'text-amber-500' : 'text-blue-500'}`}>
            {spot ? (place.status === 'pending' ? 'Pending review · ' : '') + place.type : place.featured ? 'Featured gym' : place.source === 'osm' || place.source === 'overture' ? 'Gym · public listing' : 'Gym on Grapplr'}
          </p>
          <h2 className="display mt-1 text-3xl leading-none">{place.name}</h2>
          <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{[place.address, place.city].filter(Boolean).join(', ') || 'Location on map'}{place.approximate && ' (approx.)'}</span>
            {miles != null && <span className="shrink-0">· {formatMiles(miles)}</span>}
          </p>
        </div>
        <button onClick={onClose} className="btn btn-ghost px-2" aria-label="Close"><X className="h-5 w-5" /></button>
      </div>
      <div className="mt-3 flex flex-wrap gap-1">
        {place.disciplines?.map((d) => <span key={d} className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">{d}</span>)}
      </div>
      {(place.schedule || place.hours) && (
        <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600"><Clock className="h-4 w-4 text-blue-500" /> {place.schedule || place.hours}</p>
      )}
      {place.description && <p className="mt-2 line-clamp-3 text-sm text-slate-500">{place.description}</p>}
      <div className="mt-4 grid grid-cols-2 gap-2">
        {!(spot && place.status === 'pending') && (
          <button className="btn btn-primary col-span-2" onClick={onRequest}><Send className="h-4 w-4" /> Request to train here</button>
        )}
        {!place.approximate && (
          <a className="btn btn-outline" href={directions} target="_blank" rel="noopener noreferrer"><Navigation className="h-4 w-4" /> Directions</a>
        )}
        {place.phone ? (
          <a className="btn btn-outline" href={`tel:${place.phone.replace(/[^\d+]/g, '')}`}><Phone className="h-4 w-4" /> Call</a>
        ) : webUrl(place.website) ? (
          <a className="btn btn-outline" href={webUrl(place.website)} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" /> Website</a>
        ) : null}
        {!spot && (
          <Link className="btn btn-ghost col-span-2" to={`/gyms/${place.id}`}><Building2 className="h-4 w-4" /> Gym page, team & contact</Link>
        )}
      </div>
    </motion.div>
  )
}

export default function MapPage() {
  const { user, profile } = useAuth()
  const mapRef = useRef(null)
  const [gyms, setGyms] = useState([])
  const [live, setLive] = useState([])
  const [spots, setSpots] = useState([])
  const [view, setView] = useState(null)
  const [discipline, setDiscipline] = useState('')
  const [layers, setLayers] = useState({ gyms: true, spots: true, events: true })
  const [liveEvents, setLiveEvents] = useState([])
  const [selected, setSelected] = useState(null)
  const [requesting, setRequesting] = useState(null)
  const [placing, setPlacing] = useState(false)
  const [point, setPoint] = useState(null)
  const [me, setMe] = useState(profile.lat != null ? { lat: profile.lat, lng: profile.lng } : null)
  const [scan, setScan] = useState({ busy: false, msg: '' })
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])

  useEffect(() => {
    api.listGyms().then(setGyms).catch(console.error)
  }, [])

  useEffect(() => api.subscribeSpots(user.uid, setSpots), [user.uid])

  useEffect(() => {
    fetchLiveEvents()
      .then((d) => setLiveEvents(d.events.filter((e) => e.lat != null)))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (q.trim().length < 2) return setResults([])
    const t = setTimeout(() => searchCities(q).then(setResults).catch(() => setResults([])), 250)
    return () => clearTimeout(t)
  }, [q])

  const places = useMemo(() => {
    const byId = new Map()
    if (layers.gyms) {
      for (const g of [...gyms, ...live]) {
        if (g.lat != null && !byId.has(g.id)) byId.set(g.id, { ...g, kind: 'gym', pin: g.featured ? 'featured' : g.source === 'osm' || g.source === 'overture' ? 'gym' : 'claimed' })
      }
    }
    if (layers.spots) {
      for (const s of spots) byId.set(s.id, { ...s, kind: 'spot', pin: s.status === 'pending' ? 'pending' : 'spot' })
    }
    const list = [...byId.values()].filter((p) => !discipline || p.disciplines?.includes(discipline))
    if (layers.events) for (const e of liveEvents) list.push({ ...e, name: e.title, kind: 'event', pin: 'event' })
    return list
  }, [gyms, live, spots, layers, discipline, liveEvents])

  const inView = useMemo(() => {
    if (!view) return { gyms: 0, spots: 0 }
    const [s, w, n, e] = view.bounds
    const visible = places.filter((p) => p.lat >= s && p.lat <= n && p.lng >= w && p.lng <= e)
    return { gyms: visible.filter((p) => p.kind === 'gym').length, spots: visible.filter((p) => p.kind === 'spot').length }
  }, [places, view])

  const current = selected && (places.find((p) => p.id === selected.id) ?? selected)

  async function scanArea() {
    if (!view || view.zoom < 10) return setScan({ busy: false, msg: 'Zoom in a little to scan this area.' })
    setScan({ busy: true, msg: '' })
    try {
      const found = await searchArea(view.bounds)
      const known = new Set([...gyms, ...live].map((g) => g.id))
      const fresh = found.filter((g) => !known.has(g.id))
      setLive((l) => [...l, ...fresh])
      setScan({ busy: false, msg: fresh.length ? `Found ${fresh.length} more gym${fresh.length > 1 ? 's' : ''} here` : 'You’re seeing every listed gym in this area' })
    } catch (err) {
      setScan({ busy: false, msg: err.message })
    }
  }

  async function locate() {
    try {
      const pos = await getPosition()
      setMe(pos)
      mapRef.current?.flyTo([pos.lat, pos.lng], 12)
    } catch {
      setScan({ busy: false, msg: 'Location is off — search a city instead.' })
    }
  }

  return (
    <div className="relative -mx-4 -mt-6 h-[calc(100dvh-9rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-hidden md:mx-0 md:mt-0 md:h-[calc(100dvh-8rem)] md:rounded-3xl md:border md:border-slate-200">
      <MapView
        mapRef={mapRef}
        places={places}
        me={me}
        center={me ? [me.lat, me.lng] : ORLANDO}
        zoom={me ? 11 : 10}
        placing={placing}
        onSelect={(p) => !placing && setSelected(p)}
        onPlace={(pt) => {
          setPlacing(false)
          setPoint(pt)
        }}
        onMove={(v) => {
          setView(v)
          setScan((s) => (s.busy ? s : { busy: false, msg: '' }))
        }}
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-[500] space-y-2 p-3">
        <div className="pointer-events-auto flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className="input bg-surface/95 pl-10 shadow-lg backdrop-blur" placeholder="Search a city" value={q} onChange={(e) => setQ(e.target.value)} />
            {results.length > 0 && (
              <ul className="absolute inset-x-0 top-full mt-1 overflow-hidden rounded-xl border border-slate-200 bg-surface shadow-2xl">
                {results.map((r) => (
                  <li key={r.label}>
                    <button
                      className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm hover:bg-slate-100"
                      onClick={() => {
                        mapRef.current?.flyTo([r.lat, r.lng], 11)
                        setQ('')
                        setResults([])
                      }}
                    >
                      <MapPin className="h-4 w-4 text-blue-500" /> {r.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Link to="/gyms" className="btn btn-outline bg-surface/95 shadow-lg backdrop-blur" aria-label="List view"><List className="h-4 w-4" /><span className="hidden sm:inline">List</span></Link>
        </div>
        <div className="pointer-events-auto -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1">
          <button onClick={() => setLayers((l) => ({ ...l, gyms: !l.gyms }))} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${layers.gyms ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-surface text-slate-500'}`}>● Gyms</button>
          <button onClick={() => setLayers((l) => ({ ...l, spots: !l.spots }))} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${layers.spots ? 'border-amber-500 bg-amber-500 text-black' : 'border-slate-200 bg-surface text-slate-500'}`}>★ Training spots</button>
          <button onClick={() => setLayers((l) => ({ ...l, events: !l.events }))} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${layers.events ? 'border-fuchsia-500 bg-fuchsia-500 text-white' : 'border-slate-200 bg-surface text-slate-500'}`}>◆ Events</button>
          {['', ...DISCIPLINES].map((d) => (
            <button key={d || 'all'} onClick={() => setDiscipline(d)} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${discipline === d ? 'border-white bg-white text-black' : 'border-slate-200 bg-surface/90 text-slate-600'}`}>
              {d || 'All styles'}
            </button>
          ))}
        </div>
        <div className="flex justify-center">
          <AnimatePresence mode="wait">
            {placing ? (
              <motion.div key="placing" className="pointer-events-auto flex items-center gap-2 rounded-full bg-amber-500 px-4 py-2 text-sm font-bold text-black shadow-lg" initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                Tap the map where you train
                <button onClick={() => setPlacing(false)} aria-label="Cancel"><X className="h-4 w-4" /></button>
              </motion.div>
            ) : (
              <motion.button
                key="scan"
                onClick={scanArea}
                disabled={scan.busy}
                className="pointer-events-auto flex items-center gap-2 rounded-full border border-blue-500/50 bg-surface/95 px-4 py-2 text-sm font-semibold text-white shadow-lg backdrop-blur"
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
              >
                <Radar className={`h-4 w-4 text-blue-400 ${scan.busy ? 'animate-spin' : ''}`} />
                {scan.busy ? 'Scanning OpenStreetMap…' : scan.msg || `Scan this area · ${inView.gyms} gyms · ${inView.spots} spots`}
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="absolute bottom-4 right-14 z-[500] flex flex-col items-end gap-2">
        {!selected && !point && (
          <button onClick={() => setPlacing(true)} className="btn bg-amber-500 px-4 py-3 font-bold text-black shadow-xl shadow-amber-500/30 hover:bg-amber-400">
            <Plus className="h-5 w-5" /> Add a spot
          </button>
        )}
      </div>
      <button onClick={locate} className="absolute bottom-24 right-3 z-[500] grid h-10 w-10 place-items-center rounded-lg border border-slate-200 bg-surface text-white shadow-lg" aria-label="Find me">
        <LocateFixed className="h-5 w-5" />
      </button>

      <AnimatePresence>
        {current && !point && (
          current.kind === 'event' ? (
            <motion.div key={current.id} className="absolute inset-x-0 bottom-0 z-[600] p-3 sm:inset-x-auto sm:bottom-4 sm:left-4 sm:w-[420px] sm:p-0" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}>
              <button onClick={() => setSelected(null)} className="absolute right-5 top-5 z-10 grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white sm:right-2 sm:top-2" aria-label="Close"><X className="h-4 w-4" /></button>
              <LiveEventCard e={{ ...current, miles: me ? Math.round(distanceMiles(me, current)) : null }} />
            </motion.div>
          ) : (
            <PlaceSheet key={current.id} place={current} me={me} onClose={() => setSelected(null)} onRequest={() => setRequesting(current)} />
          )
        )}
      </AnimatePresence>
      {point && (
        <SpotForm
          point={point}
          onClose={() => setPoint(null)}
          onSaved={(spot) => {
            setPoint(null)
            setSelected({ ...spot, kind: 'spot', pin: 'pending' })
          }}
        />
      )}
      <AnimatePresence>{requesting && <RequestTrainModal place={requesting} onClose={() => setRequesting(null)} />}</AnimatePresence>
    </div>
  )
}
