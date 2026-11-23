import { useEffect, useMemo, useState } from 'react'
import { CalendarClock, Crown, MapPin, Phone, Plus, Search, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Chip from '../components/Chip.jsx'
import Spinner from '../components/Spinner.jsx'
import { initials } from '../components/Avatar.jsx'
import api from '../lib/api.js'
import { DISCIPLINES } from '../lib/constants.js'
import { distanceMiles, formatMiles } from '../lib/geo.js'
import CityInput, { resolveCity } from '../components/CityInput.jsx'

const PAGE = 40

const EMPTY_GYM = { name: '', city: '', openMats: '', website: '', phone: '', instagram: '', description: '', lat: null, lng: null }

function GymForm({ onCreated, onCancel }) {
  const { user } = useAuth()
  const [form, setForm] = useState(EMPTY_GYM)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  async function submit(e) {
    e.preventDefault()
    if (!form.name.trim() || !form.city.trim()) return setError('Gym name and city are required.')
    setSaving(true)
    setError('')
    const data = { ...form, name: form.name.trim(), city: form.city.trim() }
    if (data.lat == null) {
      const found = await resolveCity(data.city).catch(() => null)
      if (!found) {
        setSaving(false)
        return setError('We couldn’t find that city. Pick one from the suggestions.')
      }
      Object.assign(data, found)
    }
    try {
      onCreated(await api.createGym(user.uid, data))
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-5">
      <h2 className="font-semibold">Add your gym</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <input className="input sm:col-span-2" placeholder="Gym name" value={form.name} onChange={(e) => set('name', e.target.value)} />
        <input className="input" placeholder="Open mats (e.g. Sat 10am)" value={form.openMats} onChange={(e) => set('openMats', e.target.value)} />
        <input className="input" placeholder="Website" value={form.website} onChange={(e) => set('website', e.target.value)} />
        <input className="input" type="tel" placeholder="Phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
        <input className="input" placeholder="Instagram @handle" value={form.instagram} onChange={(e) => set('instagram', e.target.value)} />
      </div>
      <CityInput city={form.city} lat={form.lat} locateLabel="I’m at the gym" onChange={(loc) => setForm((f) => ({ ...f, ...loc }))} />
      <textarea className="input resize-none" rows={2} maxLength={300} placeholder="What makes your gym special?" value={form.description} onChange={(e) => set('description', e.target.value)} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Add gym'}</button>
      </div>
    </form>
  )
}

export default function Gyms() {
  const { profile } = useAuth()
  const [gyms, setGyms] = useState(null)
  const [memberCounts, setMemberCounts] = useState({})
  const [q, setQ] = useState('')
  const [metro, setMetro] = useState('')
  const [discipline, setDiscipline] = useState('')
  const [shown, setShown] = useState(PAGE)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    Promise.all([api.listGyms(), api.listProfiles()])
      .then(([gymList, people]) => {
        const counts = {}
        people.forEach((p) => {
          if (p.gymId) counts[p.gymId] = (counts[p.gymId] ?? 0) + 1
        })
        setMemberCounts(counts)
        setGyms(gymList)
      })
      .catch((err) => {
        console.error(err)
        setGyms([])
      })
  }, [])

  const metros = useMemo(() => [...new Set((gyms ?? []).map((g) => g.metro).filter(Boolean))].sort(), [gyms])

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    return (gyms ?? [])
      .filter((g) => !term || `${g.name} ${g.city} ${g.zip ?? ''}`.toLowerCase().includes(term))
      .filter((g) => !metro || g.metro === metro)
      .filter((g) => !discipline || g.disciplines?.includes(discipline))
      .map((g) => ({ ...g, miles: distanceMiles(profile, g) }))
      // Paid Featured gyms lead results within ~50 miles (or when filtering a metro / searching).
      .map((g) => ({ ...g, boosted: Boolean(g.featured && (term || metro || g.miles == null || g.miles <= 50)) }))
      .sort((a, b) => b.boosted - a.boosted || (a.miles ?? 1e9) - (b.miles ?? 1e9) || (memberCounts[b.id] ?? 0) - (memberCounts[a.id] ?? 0))
  }, [gyms, q, metro, discipline, profile, memberCounts])

  useEffect(() => setShown(PAGE), [q, metro, discipline])

  if (!gyms) return <Spinner />

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="kicker">{gyms.length.toLocaleString()} gyms · all 50 states</p>
          <h1 className="display text-5xl">Find a gym</h1>
          <p className="text-sm text-slate-500">Jiu-jitsu, MMA, Muay Thai, boxing, wrestling, and judo across the country.</p>
        </div>
        {!adding && (
          <button className="btn btn-primary shrink-0" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" /> Add gym
          </button>
        )}
      </div>

      {adding && (
        <GymForm
          onCancel={() => setAdding(false)}
          onCreated={(gym) => {
            setGyms((g) => [gym, ...g])
            setAdding(false)
          }}
        />
      )}

      <div className="grid gap-2 sm:grid-cols-[1fr_220px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder="Search by name, city, or ZIP" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input" value={metro} onChange={(e) => setMetro(e.target.value)} aria-label="Metro area">
          <option value="">Nearest to me</option>
          {metros.map((m) => <option key={m} value={m}>{m.length === 2 ? `${m} · other areas` : m}</option>)}
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        {['', ...DISCIPLINES, 'Martial Arts'].map((d) => (
          <Chip key={d || 'all'} active={discipline === d} onClick={() => setDiscipline(d)}>{d || 'All styles'}</Chip>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="card p-8 text-center text-sm text-slate-500">No gyms match. Know one? Add it above.</p>
      ) : (
        <>
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">{list.length.toLocaleString()} results</p>
          <div className="grid gap-4 md:grid-cols-2">
            {list.slice(0, shown).map((g) => (
              <Link key={g.id} to={`/gyms/${g.id}`} className={`card group flex gap-4 p-5 transition hover:border-blue-500 ${g.featured ? 'border-amber-400/60 bg-amber-400/5' : ''}`}>
                <span className="grid h-14 w-14 shrink-0 -skew-x-6 place-items-center rounded-2xl bg-linear-to-br from-blue-500 to-blue-950 font-display text-2xl text-white">
                  {initials(g.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold text-slate-900 group-hover:text-blue-500">{g.name}</h2>
                    {g.featured && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-black"><Crown className="h-3 w-3" /> Featured</span>
                    )}
                    {profile.gymId === g.id && (
                      <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">Home</span>
                    )}
                  </div>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-slate-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0" /> {g.address ? `${g.address}, ` : ''}{g.city}
                    {g.miles != null && ` · ${formatMiles(g.miles)}`}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {g.disciplines?.map((d) => (
                      <span key={d} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">{d}</span>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    {(memberCounts[g.id] ?? 0) > 0 && <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {memberCounts[g.id]} on Grapplr</span>}
                    {g.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {g.phone}</span>}
                    {g.openMats && <span className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" /> Open mat {g.openMats}</span>}
                  </div>
                </div>
              </Link>
            ))}
          </div>
          {shown < list.length && (
            <div className="flex justify-center">
              <button className="btn btn-outline px-6" onClick={() => setShown((n) => n + PAGE)}>Show more gyms</button>
            </div>
          )}
        </>
      )}
      <p className="text-center text-xs text-slate-400">
        Gym listings include data © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a> and <a className="underline" href="https://overturemaps.org" target="_blank" rel="noopener noreferrer">Overture Maps Foundation</a> (CDLA-Permissive-2.0).
      </p>
    </div>
  )
}
