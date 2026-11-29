import { useEffect, useMemo, useState } from 'react'
import { Check, MapPin, Plus, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import Chip from '../components/Chip.jsx'
import GymPicker from '../components/GymPicker.jsx'
import LiveEvents from '../components/LiveEvents.jsx'
import Spinner from '../components/Spinner.jsx'
import api from '../lib/api.js'
import { EVENT_TYPES } from '../lib/constants.js'

const EMPTY_EVENT = { title: '', type: 'Open Mat', start: '', gymId: '', location: '', description: '' }

function EventForm({ gyms, defaultGymId, onCreated, onCancel }) {
  const { user, profile } = useAuth()
  const [form, setForm] = useState({ ...EMPTY_EVENT, gymId: defaultGymId ?? '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  async function submit(e) {
    e.preventDefault()
    if (!form.title.trim() || !form.start) return setError('Add a title and a date.')
    if (!form.gymId && !form.location.trim()) return setError('Pick a gym or enter a location.')
    setSaving(true)
    try {
      onCreated(await api.createEvent(user.uid, { ...form, title: form.title.trim(), start: new Date(form.start).toISOString() }))
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-5">
      <h2 className="font-semibold">Host an event</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <input className="input sm:col-span-2" placeholder="Title (e.g. Friday Night Open Mat)" value={form.title} onChange={(e) => set('title', e.target.value)} />
        <select className="input" value={form.type} onChange={(e) => set('type', e.target.value)}>
          {EVENT_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <input className="input" type="datetime-local" value={form.start} onChange={(e) => set('start', e.target.value)} />
        <div className="min-w-0 sm:col-span-2">
          <p className="label">Where</p>
          <GymPicker gyms={gyms} value={form.gymId} onChange={(id) => set('gymId', id)} city={profile?.city} lat={profile?.lat} lng={profile?.lng} emptyLabel="Not at a gym" />
        </div>
        {!form.gymId && <input className="input sm:col-span-2" placeholder="Location (park, garage, address…)" value={form.location} onChange={(e) => set('location', e.target.value)} />}
      </div>
      <textarea className="input resize-none" rows={2} maxLength={400} placeholder="Details — cost, gear, who it’s for" value={form.description} onChange={(e) => set('description', e.target.value)} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Posting…' : 'Post event'}</button>
      </div>
    </form>
  )
}

export default function Events() {
  const { user, profile } = useAuth()
  const [events, setEvents] = useState(null)
  const [gyms, setGyms] = useState([])
  const [type, setType] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    Promise.all([api.listEvents(), api.listGyms()])
      .then(([ev, g]) => {
        setEvents(ev)
        setGyms(g)
      })
      .catch((err) => {
        console.error(err)
        setEvents([])
      })
  }, [])

  const gymById = useMemo(() => Object.fromEntries(gyms.map((g) => [g.id, g])), [gyms])
  const upcoming = useMemo(
    () =>
      (events ?? [])
        .filter((e) => new Date(e.start).getTime() > Date.now() - 3 * 3600e3 && (!type || e.type === type))
        .sort((a, b) => new Date(a.start) - new Date(b.start)),
    [events, type],
  )

  async function rsvp(event) {
    const going = !event.rsvps?.includes(user.uid)
    setEvents((list) =>
      list.map((e) =>
        e.id === event.id
          ? { ...e, rsvps: going ? [...(e.rsvps ?? []), user.uid] : (e.rsvps ?? []).filter((id) => id !== user.uid) }
          : e,
      ),
    )
    try {
      await api.toggleRsvp(event.id, user.uid, going)
    } catch (err) {
      console.error(err)
    }
  }

  if (!events) return <Spinner />

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <LiveEvents />

      <div className="flex items-end justify-between gap-3 pt-6">
        <div>
          <p className="kicker">From the community</p>
          <h1 className="display text-4xl">Open mats & meetups</h1>
          <p className="text-sm text-slate-500">Hosted by members and gyms on Grapplr.</p>
        </div>
        {!creating && (
          <button className="btn btn-primary" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> Host
          </button>
        )}
      </div>

      {creating && (
        <EventForm
          gyms={gyms}
          defaultGymId={profile.gymId}
          onCancel={() => setCreating(false)}
          onCreated={(ev) => {
            setEvents((list) => [...list, ev])
            setCreating(false)
          }}
        />
      )}

      <div className="flex flex-wrap gap-2">
        <Chip active={!type} onClick={() => setType('')}>All</Chip>
        {EVENT_TYPES.map((t) => (
          <Chip key={t} active={type === t} onClick={() => setType(t)}>{t}</Chip>
        ))}
      </div>

      {upcoming.length === 0 ? (
        <p className="card p-8 text-center text-sm text-slate-500">Nothing on the calendar yet. Host the first one!</p>
      ) : (
        <ul className="space-y-3">
          {upcoming.map((e) => {
            const date = new Date(e.start)
            const going = e.rsvps?.includes(user.uid)
            const gym = gymById[e.gymId]
            return (
              <li key={e.id} className="card flex gap-4 p-4 sm:p-5">
                <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                  <span className="text-xs font-semibold uppercase">{date.toLocaleString([], { month: 'short' })}</span>
                  <span className="text-2xl font-bold leading-none">{date.getDate()}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">{e.type}</p>
                  <h2 className="font-semibold text-slate-900">{e.title}</h2>
                  <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {gym?.name ?? e.location} · {date.toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}
                    </span>
                  </p>
                  {e.description && <p className="mt-2 text-sm text-slate-600">{e.description}</p>}
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Users className="h-3.5 w-3.5" /> {e.rsvps?.length ?? 0} going
                    </span>
                    <button className={`btn px-3 py-2 ${going ? 'bg-blue-50 text-blue-700' : 'btn-primary'}`} onClick={() => rsvp(e)}>
                      {going ? <><Check className="h-4 w-4" /> Going</> : 'I’m in'}
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
