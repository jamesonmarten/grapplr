import { useEffect, useState } from 'react'
import { Handshake, MessageCircle, Share2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar from '../components/Avatar.jsx'
import BeltBadge from '../components/BeltBadge.jsx'
import CoachBadge from '../components/CoachBadge.jsx'
import ContactLinks from '../components/ContactLinks.jsx'
import Spinner from '../components/Spinner.jsx'
import api from '../lib/api.js'
import { invite } from '../lib/links.js'

function PersonRow({ person, subtitle, children }) {
  return (
    <li className="flex items-center gap-3 p-4">
      <Link to={`/athletes/${person.uid}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar name={person.name} photo={person.photo} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-semibold text-slate-900">{person.name}</p>
            {person.role === 'instructor' && <CoachBadge />}
            <BeltBadge belt={person.belt} stripes={person.stripes} />
          </div>
          <p className="mt-0.5 truncate text-sm text-slate-500">{subtitle}</p>
        </div>
      </Link>
      <div className="flex shrink-0 items-center gap-1">{children}</div>
    </li>
  )
}

export default function Crew() {
  const { user, profile, blocked } = useAuth()
  const [data, setData] = useState(null)

  useEffect(() => {
    Promise.all([api.getMatches(user.uid), api.listProfiles(), api.listGyms()])
      .then(([matches, all, gyms]) => {
        const gymById = Object.fromEntries(gyms.map((g) => [g.id, g]))
        const ok = (p) => p.uid !== user.uid && !blocked.has(p.uid)
        const teammates = profile.gymId ? all.filter((p) => ok(p) && p.gymId === profile.gymId) : []
        setData({ matches: matches.filter(ok), teammates, gymById })
      })
      .catch((err) => {
        console.error(err)
        setData({ matches: [], teammates: [], gymById: {} })
      })
  }, [user.uid, profile.gymId, blocked])

  if (!data) return <Spinner />
  const { matches, teammates, gymById } = data
  const homeGym = gymById[profile.gymId]

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Your crew</h1>
          <p className="text-sm text-slate-500">The people who make you better.</p>
        </div>
        <button className="btn btn-outline" onClick={() => invite(user.uid)}>
          <Share2 className="h-4 w-4" /> Invite
        </button>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">
          Training partners · {matches.length}
        </h2>
        {matches.length ? (
          <ul className="card divide-y divide-slate-100">
            {matches.map((p) => (
              <PersonRow key={p.uid} person={p} subtitle={gymById[p.gymId]?.name ?? p.city}>
                <ContactLinks person={p} />
                <Link to={`/crew/${p.uid}`} className="btn btn-primary px-3" aria-label={`Message ${p.name}`}>
                  <MessageCircle className="h-4 w-4" />
                  <span className="hidden sm:inline">Message</span>
                </Link>
              </PersonRow>
            ))}
          </ul>
        ) : (
          <div className="card flex flex-col items-center p-8 text-center">
            <Handshake className="h-8 w-8 text-blue-600" />
            <p className="mt-3 font-semibold">No partners yet</p>
            <p className="mt-1 text-sm text-slate-500">When you and someone both swipe right, they show up here.</p>
            <Link to="/discover" className="btn btn-primary mt-5">Start swiping</Link>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">
          {homeGym ? `Teammates at ${homeGym.name} · ${teammates.length}` : 'Teammates'}
        </h2>
        {!homeGym ? (
          <div className="card p-6 text-center text-sm text-slate-500">
            Pick a home gym to see your teammates.{' '}
            <Link to="/gyms" className="font-semibold text-blue-600 hover:underline">Browse gyms</Link>
          </div>
        ) : teammates.length ? (
          <ul className="card divide-y divide-slate-100">
            {teammates.map((p) => (
              <PersonRow key={p.uid} person={p} subtitle={p.focus?.slice(0, 3).join(' · ')}>
                <ContactLinks person={p} />
                <Link to={`/crew/${p.uid}`} className="btn btn-ghost px-2.5" aria-label={`Message ${p.name}`}>
                  <MessageCircle className="h-4 w-4" />
                </Link>
              </PersonRow>
            ))}
          </ul>
        ) : (
          <div className="card p-6 text-center text-sm text-slate-500">
            You’re the first from {homeGym.name}. Invite your teammates!
          </div>
        )}
      </section>
    </div>
  )
}
