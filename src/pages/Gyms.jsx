import { useEffect, useMemo, useState } from 'react'
import { CalendarClock, MapPin, Plus, Search, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Spinner from '../components/Spinner.jsx'
import { initials } from '../components/Avatar.jsx'
import api from '../lib/api.js'
import { distanceMiles, formatMiles } from '../lib/geo.js'
import CityInput, { resolveCity } from '../components/CityInput.jsx'

const EMPTY_GYM = { name: '', city: '', openMats: '', website: '', description: '', lat: null, lng: null }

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

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    return (gyms ?? [])
      .filter((g) => !term || `${g.name} ${g.city}`.toLowerCase().includes(term))
      .map((g) => ({ ...g, miles: distanceMiles(profile, g) }))
      .sort((a, b) => (a.miles ?? 1e9) - (b.miles ?? 1e9))
  }, [gyms, q, profile])

  if (!gyms) return <Spinner />

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Gyms</h1>
          <p className="text-sm text-slate-500">Find your home base, or drop in somewhere new.</p>
        </div>
        {!adding && (
          <button className="btn btn-primary" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" /> Add your gym
          </button>
        )}
      </div>

      {adding && (
        <GymForm
          onCancel={() => setAdding(false)}
          onCreated={(gym) => {
            setGyms((g) => [...g, gym])
            setAdding(false)
          }}
        />
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input className="input pl-10" placeholder="Search by name or city" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {list.length === 0 ? (
        <p className="card p-8 text-center text-sm text-slate-500">No gyms yet. Be the first to add yours.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((g) => (
            <Link key={g.id} to={`/gyms/${g.id}`} className="card group flex gap-4 p-5 transition hover:border-blue-200 hover:shadow-md">
              <span className="grid h-14 w-14 shrink-0 -skew-x-6 place-items-center rounded-2xl bg-linear-to-br from-blue-500 to-blue-950 font-display text-2xl text-white">
                {initials(g.name)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold text-slate-900 group-hover:text-blue-700">{g.name}</h2>
                  {profile.gymId === g.id && (
                    <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">Home</span>
                  )}
                </div>
                <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500">
                  <MapPin className="h-3.5 w-3.5" /> {g.city}
                  {g.miles != null && ` · ${formatMiles(g.miles)}`}
                </p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {memberCounts[g.id] ?? 0} on Grapplr</span>
                  {g.openMats && <span className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" /> Open mat {g.openMats}</span>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
