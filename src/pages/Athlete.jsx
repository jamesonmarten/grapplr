import { useEffect, useState } from 'react'
import { ArrowLeft, Ban, Flag, MessageCircle } from 'lucide-react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar from '../components/Avatar.jsx'
import ContactLinks from '../components/ContactLinks.jsx'
import PersonCard from '../components/PersonCard.jsx'
import Spinner from '../components/Spinner.jsx'
import Stars, { average } from '../components/Stars.jsx'
import api from '../lib/api.js'
import { REPORT_REASONS } from '../lib/constants.js'
import { distanceMiles } from '../lib/geo.js'

function RateForm({ person, existing, onSaved }) {
  const { user } = useAuth()
  const [stars, setStars] = useState(existing?.stars ?? 0)
  const [note, setNote] = useState(existing?.note ?? '')
  const [saving, setSaving] = useState(false)
  const coach = person.role === 'instructor'

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      await api.rate(user.uid, person.uid, stars, note.trim())
      onSaved({ from: user.uid, to: person.uid, stars, note: note.trim(), at: Date.now() })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="card p-5">
      <h2 className="font-semibold">{coach ? 'Rate their coaching' : 'Rate them as a training partner'}</h2>
      <p className="mt-0.5 text-sm text-slate-500">
        {coach ? 'Clear teaching? Welcoming room? Help others find a great coach.' : 'Safe, technical, good vibes? Vouch for your teammate.'}
      </p>
      <div className="mt-3">
        <Stars value={stars} onChange={setStars} size="h-7 w-7" />
      </div>
      <textarea className="input mt-3 resize-none" rows={2} maxLength={280} placeholder="Add a short note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      <button type="submit" className="btn btn-primary mt-3" disabled={!stars || saving}>
        {existing ? 'Update rating' : 'Post rating'}
      </button>
    </form>
  )
}

function SafetyPanel({ person }) {
  const { user, block } = useAuth()
  const navigate = useNavigate()
  const [reporting, setReporting] = useState(false)
  const [reason, setReason] = useState(REPORT_REASONS[0])
  const [details, setDetails] = useState('')
  const [sent, setSent] = useState(false)
  const first = person.name.split(' ')[0]

  async function sendReport(e) {
    e.preventDefault()
    await api.report(user.uid, person.uid, reason, details.trim())
    setSent(true)
    setReporting(false)
  }

  async function doBlock() {
    if (!window.confirm(`Block ${first}? You won’t see each other anywhere on Grapplr.`)) return
    await block(person.uid)
    navigate('/crew', { replace: true })
  }

  return (
    <div className="card p-5">
      <h2 className="font-semibold">Safety</h2>
      {sent && <p className="mt-2 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-800">Thanks — our team reviews every report within 24 hours.</p>}
      {reporting ? (
        <form onSubmit={sendReport} className="mt-3 space-y-3">
          <select className="input" value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Reason">
            {REPORT_REASONS.map((r) => <option key={r}>{r}</option>)}
          </select>
          <textarea className="input resize-none" rows={3} maxLength={1000} placeholder="What happened?" value={details} onChange={(e) => setDetails(e.target.value)} />
          <div className="flex gap-2">
            <button type="submit" className="btn bg-red-600 text-white hover:bg-red-700">Send report</button>
            <button type="button" className="btn btn-ghost" onClick={() => setReporting(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {!sent && (
            <button className="btn btn-outline" onClick={() => setReporting(true)}>
              <Flag className="h-4 w-4" /> Report
            </button>
          )}
          <button className="btn btn-outline hover:border-red-300 hover:text-red-700" onClick={doBlock}>
            <Ban className="h-4 w-4" /> Block {first}
          </button>
        </div>
      )}
    </div>
  )
}

export default function Athlete() {
  const { uid } = useParams()
  const { user, profile, blocked } = useAuth()
  const [data, setData] = useState(null)

  useEffect(() => {
    if (uid === user.uid) return
    Promise.all([api.getProfile(uid), api.listRatings(uid), api.getMatches(user.uid), api.listProfiles(), api.listBadges(uid).catch(() => [])])
      .then(async ([person, ratings, matches, all, badges]) => {
        const gym = person?.gymId ? await api.getGym(person.gymId) : null
        const names = Object.fromEntries(all.map((p) => [p.uid, p]))
        setData({ person, gym, ratings, names, badges, matched: matches.some((m) => m.uid === uid) })
      })
      .catch((err) => {
        console.error(err)
        setData({ person: null })
      })
  }, [uid, user.uid])

  if (uid === user.uid) return <Navigate to="/me" />
  if (!data) return <Spinner />
  if (!data.person || blocked.has(uid)) return <p className="py-20 text-center text-slate-500">This athlete isn’t available.</p>

  const { person, gym, ratings, names, matched, badges } = data
  const teammate = !!profile.gymId && person.gymId === profile.gymId
  const connected = matched || teammate
  const mine = ratings.find((r) => r.from === user.uid)
  const avg = average(ratings)
  const sorted = [...ratings].sort((a, b) => b.at - a.at)

  return (
    <div className="space-y-4">
      <button onClick={() => window.history.back()} className="btn btn-ghost -ml-3">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>
      <div className="grid gap-6 md:grid-cols-[minmax(0,380px)_1fr]">
        <div className="h-[560px]">
          <PersonCard person={person} gym={gym} miles={distanceMiles(profile, person)} teammate={teammate} rating={{ avg, count: ratings.length }} badges={badges ?? []} />
        </div>

        <div className="space-y-4">
          <div className="card flex flex-wrap items-center gap-2 p-4">
            {connected ? (
              <Link to={`/crew/${uid}`} className="btn btn-primary">
                <MessageCircle className="h-4 w-4" /> Message
              </Link>
            ) : (
              <p className="flex-1 text-sm text-slate-500">Match on Discover or train at the same gym to message and rate.</p>
            )}
            <ContactLinks person={person} />
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold">{person.role === 'instructor' ? 'Coaching reviews' : 'Partner reviews'}</h2>
              {avg != null && (
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <Stars value={avg} /> {avg.toFixed(1)} <span className="font-normal text-slate-400">({ratings.length})</span>
                </span>
              )}
            </div>
            {sorted.length ? (
              <ul className="mt-4 space-y-4">
                {sorted.map((r) => (
                  <li key={r.from} className="flex gap-3">
                    <Avatar name={names[r.from]?.name} photo={names[r.from]?.photo} size="sm" />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-sm font-semibold">
                        {r.from === user.uid ? 'You' : names[r.from]?.name ?? 'Former member'} <Stars value={r.stars} size="h-3.5 w-3.5" />
                      </p>
                      {r.note && <p className="mt-0.5 text-sm text-slate-600">{r.note}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-500">No reviews yet.</p>
            )}
          </div>

          {connected && (
            <RateForm
              key={mine?.at}
              person={person}
              existing={mine}
              onSaved={(r) => setData((d) => ({ ...d, ratings: [...d.ratings.filter((x) => x.from !== r.from), r] }))}
            />
          )}

          <SafetyPanel person={person} />
        </div>
      </div>
    </div>
  )
}
