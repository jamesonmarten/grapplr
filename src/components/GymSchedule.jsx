import { useEffect, useState } from 'react'
import { CalendarClock, Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar from './Avatar.jsx'
import api from '../lib/api.js'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const todayName = () => DAYS[(new Date().getDay() + 6) % 7]
const todayKey = () => new Date().toISOString().slice(0, 10)

export default function GymSchedule({ gym, people }) {
  const { user, profile } = useAuth()
  const [classes, setClasses] = useState(null)
  const [checkins, setCheckins] = useState([])
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState([])
  const canEdit = gym.ownerUid === user.uid || (profile.role === 'instructor' && profile.gymId === gym.id)
  const checkedIn = checkins.some((c) => c.uid === user.uid)

  useEffect(() => {
    api.getSchedule(gym.id).then(setClasses).catch(() => setClasses([]))
    api.listCheckins(gym.id, todayKey()).then(setCheckins).catch(() => {})
  }, [gym.id])

  async function save() {
    const clean = draft.filter((c) => c.title.trim() && c.time.trim())
    await api.saveSchedule(gym.id, clean)
    setClasses(clean)
    setEditing(false)
  }

  async function checkIn() {
    await api.checkIn(user.uid, gym.id, todayKey())
    setCheckins((c) => [...c, { uid: user.uid, gymId: gym.id, day: todayKey() }])
  }

  if (classes == null) return null
  const byDay = DAYS.map((d) => [d, classes.filter((c) => c.day === d)]).filter(([, list]) => list.length)

  return (
    <section className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-slate-400"><CalendarClock className="h-4 w-4" /> Class schedule</h2>
        {canEdit && !editing && (
          <button className="inline-flex items-center gap-1 text-xs font-semibold text-blue-500" onClick={() => { setDraft(classes.map((c) => ({ ...c }))); setEditing(true) }}>
            <Pencil className="h-3.5 w-3.5" /> Edit
          </button>
        )}
      </div>

      {editing ? (
        <div className="space-y-2">
          {draft.map((c, i) => (
            <div key={i} className="grid grid-cols-[70px_80px_1fr_auto] gap-1.5">
              <select className="input px-2 py-1.5" value={c.day} onChange={(e) => setDraft((d) => d.map((x, k) => (k === i ? { ...x, day: e.target.value } : x)))} aria-label="Day">
                {DAYS.map((d) => <option key={d}>{d}</option>)}
              </select>
              <input className="input px-2 py-1.5" value={c.time} placeholder="6:30pm" onChange={(e) => setDraft((d) => d.map((x, k) => (k === i ? { ...x, time: e.target.value } : x)))} aria-label="Time" />
              <input className="input px-2 py-1.5" value={c.title} placeholder="Fundamentals" onChange={(e) => setDraft((d) => d.map((x, k) => (k === i ? { ...x, title: e.target.value } : x)))} aria-label="Class" />
              <button className="text-slate-400 hover:text-red-500" onClick={() => setDraft((d) => d.filter((_, k) => k !== i))} aria-label="Remove class"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
          <button className="btn btn-outline w-full py-2" onClick={() => setDraft((d) => [...d, { day: todayName(), time: '', title: '', level: 'All levels' }])}><Plus className="h-4 w-4" /> Add class</button>
          <div className="flex gap-2">
            <button className="btn btn-primary flex-1" onClick={save}>Save schedule</button>
            <button className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </div>
      ) : byDay.length ? (
        <ul className="space-y-2">
          {byDay.map(([day, list]) => (
            <li key={day} className={`rounded-xl px-3 py-2 ${day === todayName() ? 'border border-blue-500/50 bg-blue-600/10' : ''}`}>
              <p className="text-[10px] font-bold uppercase tracking-widest text-blue-500">{day}{day === todayName() && ' · today'}</p>
              {list.map((c, i) => (
                <p key={i} className="flex justify-between text-sm"><span className="text-slate-700">{c.title}</span><span className="text-slate-500">{c.time}</span></p>
              ))}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-500">{canEdit ? 'Add your weekly classes so members and visitors know when to show up.' : 'No schedule posted yet. Check the gym’s website or call ahead.'}</p>
      )}

      <div className="mt-4 border-t border-slate-200 pt-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex -space-x-2">
              {checkins.slice(0, 5).map((c) => <Avatar key={c.uid} name={people[c.uid]?.name ?? (c.uid === user.uid ? profile.name : '')} photo={people[c.uid]?.photo ?? (c.uid === user.uid ? profile.photo : '')} size="sm" className="ring-2 ring-surface" />)}
            </div>
            <p className="text-xs text-slate-500">{checkins.length ? `${checkins.length} training here today` : 'No check-ins yet today'}</p>
          </div>
          <button className={`btn shrink-0 px-3 py-2 ${checkedIn ? 'bg-blue-50 text-blue-700' : 'btn-primary'}`} onClick={checkIn} disabled={checkedIn}>
            {checkedIn ? <><Check className="h-4 w-4" /> Checked in</> : 'Check in'}
          </button>
        </div>
      </div>
    </section>
  )
}
