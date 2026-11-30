import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, CalendarDays, Flame, Star, UserPlus, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar, { initials } from '../components/Avatar.jsx'
import BeltBadge from '../components/BeltBadge.jsx'
import { CountUp, JournalGrid, QuoteMarquee } from '../components/Media.jsx'
import Spinner from '../components/Spinner.jsx'
import Posts from '../components/Posts.jsx'
import ProfilePhoto from '../components/ProfilePhoto.jsx'
import Stars, { average } from '../components/Stars.jsx'
import api from '../lib/api.js'
import { quoteOfTheDay } from '../lib/content.js'

const WEEK = 7 * 86400e3

function ago(t) {
  const m = Math.round((Date.now() - t) / 60000)
  if (m < 60) return `${Math.max(m, 1)}m ago`
  if (m < 1440) return `${Math.round(m / 60)}h ago`
  return `${Math.round(m / 1440)}d ago`
}

function Section({ kicker, title, action, children }) {
  return (
    <section>
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="kicker">{kicker}</p>
          <h2 className="display text-4xl">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

export default function Feed() {
  const { user, profile, blocked } = useAuth()
  const [data, setData] = useState(null)

  useEffect(() => {
    Promise.all([api.listProfiles(), api.listGyms(), api.listEvents(), api.listRecentRatings()])
      .then(([people, gyms, events, ratings]) => setData({ people, gyms, events, ratings }))
      .catch((err) => {
        console.error(err)
        setData({ people: [], gyms: [], events: [], ratings: [] })
      })
  }, [])

  const view = useMemo(() => {
    if (!data) return null
    const people = data.people.filter((p) => p.name && !blocked.has(p.uid))
    const byId = Object.fromEntries(people.map((p) => [p.uid, p]))
    const gymById = Object.fromEntries(data.gyms.map((g) => [g.id, g]))
    const upcoming = data.events.filter((e) => new Date(e.start) > Date.now()).sort((a, b) => new Date(a.start) - new Date(b.start))
    const ratingsFor = (uid) => data.ratings.filter((r) => r.to === uid)
    const coaches = people
      .filter((p) => p.role === 'instructor')
      .map((p) => ({ ...p, avg: average(ratingsFor(p.uid)), count: ratingsFor(p.uid).length }))
      .sort((a, b) => b.count - a.count || (b.avg ?? 0) - (a.avg ?? 0))
    const fresh = people.filter((p) => p.uid !== user.uid && p.joinedAt).sort((a, b) => b.joinedAt - a.joinedAt)
    const activity = [
      ...fresh.slice(0, 8).map((p) => ({ at: p.joinedAt, who: p, icon: UserPlus, text: <>joined {gymById[p.gymId]?.name ?? 'Grapplr'}</> })),
      ...data.ratings
        .filter((r) => byId[r.from] && byId[r.to])
        .slice(0, 10)
        .map((r) => ({ at: r.at, who: byId[r.from], icon: Star, text: <>gave <Link className="font-semibold text-blue-500" to={`/athletes/${r.to}`}>{byId[r.to].name}</Link> {r.stars} stars{r.note && <> — “{r.note}”</>}</> })),
    ]
      .sort((a, b) => b.at - a.at)
      .slice(0, 12)
    return {
      people, byId, gymById, upcoming, coaches, fresh, activity,
      newThisWeek: people.filter((p) => p.joinedAt > Date.now() - WEEK).length,
      rsvps: upcoming.reduce((n, e) => n + (e.rsvps?.length ?? 0), 0),
    }
  }, [data, blocked, user.uid])

  if (!view) return <Spinner />
  const first = profile.name.split(' ')[0]
  const stats = [
    { label: 'Athletes', value: view.people.length, icon: Users },
    { label: 'Gyms', value: data.gyms.length, icon: Flame },
    { label: 'New this week', value: view.newThisWeek, icon: UserPlus },
    { label: 'Mat RSVPs', value: view.rsvps, icon: CalendarDays },
  ]

  return (
    <div className="space-y-12">
      <motion.div
        className="slash-bg relative -mx-4 overflow-hidden border-y border-slate-200 bg-linear-to-br from-blue-600/30 via-slate-50 to-slate-50 px-6 py-10 sm:mx-0 sm:rounded-3xl sm:border"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-blue-600/30 blur-3xl" />
        <p className="kicker">Today’s mindset</p>
        <h1 className="display mt-2 max-w-3xl text-5xl md:text-7xl">
          “{quoteOfTheDay()}”
        </h1>
        <p className="mt-4 text-slate-500">Let’s work, {first}. Your crew is already on the mats.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link to="/train" className="btn btn-primary px-5 py-3">Log today’s training <ArrowRight className="h-4 w-4" /></Link>
          <Link to="/discover" className="btn btn-outline px-5 py-3">Find a partner</Link>
          <Link to="/events" className="btn btn-outline px-5 py-3">Tournaments & open mats</Link>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="card relative overflow-hidden p-5">
            <Icon className="absolute -right-2 -top-2 h-16 w-16 text-blue-600/15" />
            <p className="display text-5xl text-blue-500"><CountUp to={value} /></p>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="-mx-4 sm:mx-0 sm:overflow-hidden sm:rounded-2xl"><QuoteMarquee /></div>

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <Section kicker="The locker room" title="Community">
          <Posts people={view.byId} />
        </Section>

        <div className="space-y-8">
        <Section kicker="Live on the mats" title="Activity">
          <ul className="card divide-y divide-slate-200">
            {view.activity.slice(0, 8).map((a, i) => (
              <motion.li
                key={i}
                className="flex gap-3 p-4"
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.04 }}
              >
                <Link to={`/athletes/${a.who.uid}`} className="relative shrink-0">
                  <Avatar name={a.who.name} photo={a.who.photo} />
                  <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-blue-600 text-white ring-2 ring-surface">
                    <a.icon className="h-3 w-3" />
                  </span>
                </Link>
                <p className="min-w-0 flex-1 text-sm text-slate-600">
                  <Link to={`/athletes/${a.who.uid}`} className="font-semibold text-slate-900">{a.who.name}</Link> {a.text}
                  <span className="mt-0.5 block text-xs text-slate-400">{ago(a.at)}</span>
                </p>
              </motion.li>
            ))}
          </ul>
        </Section>

        <Section kicker="This week" title="Get on the mats" action={<Link to="/events" className="text-sm font-semibold text-blue-500">All</Link>}>
          <ul className="space-y-3">
            {view.upcoming.slice(0, 4).map((e) => {
              const d = new Date(e.start)
              return (
                <li key={e.id} className="card flex gap-3 p-3">
                  <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-blue-600 text-white">
                    <span className="text-[10px] font-bold uppercase">{d.toLocaleString([], { weekday: 'short' })}</span>
                    <span className="font-display text-2xl leading-none">{d.getDate()}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-blue-500">{e.type}</p>
                    <p className="truncate font-semibold">{e.title}</p>
                    <p className="text-xs text-slate-500">{e.rsvps?.length ?? 0} going · {view.gymById[e.gymId]?.city ?? e.location}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        </Section>
        </div>
      </div>

      <Section kicker="Top rated" title="Coaches in your corner" action={<Link to="/gyms" className="text-sm font-semibold text-blue-500">Gyms</Link>}>
        <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2">
          {view.coaches.slice(0, 12).map((c) => (
            <Link key={c.uid} to={`/athletes/${c.uid}`} className="group relative h-72 w-52 shrink-0 snap-start overflow-hidden rounded-2xl border border-slate-200">
              <ProfilePhoto
                src={c.photo}
                alt={c.name}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-110"
                fallback={<span className="absolute inset-0 grid place-items-center bg-linear-to-br from-blue-600 to-blue-950 font-display text-6xl text-white/90">{initials(c.name)}</span>}
              />
              <div className="absolute inset-0 bg-linear-to-t from-black via-black/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                {c.avg != null && <p className="flex items-center gap-1 text-xs text-white/80"><Stars value={c.avg} size="h-3 w-3" /> {c.avg.toFixed(1)} ({c.count})</p>}
                <p className="display mt-1 text-2xl text-white">{c.name}</p>
                <p className="truncate text-xs text-white/70">{view.gymById[c.gymId]?.name}</p>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      <Section kicker="Fresh blood" title="New to the network" action={<Link to="/discover" className="text-sm font-semibold text-blue-500">Swipe</Link>}>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {view.fresh.slice(0, 12).map((p, i) => (
            <motion.div key={p.uid} initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.03 }}>
              <Link to={`/athletes/${p.uid}`} className="group block text-center">
                <Avatar name={p.name} photo={p.photo} size="xl" className="mx-auto h-24! w-24! ring-2 ring-slate-200 transition group-hover:ring-blue-500" />
                <p className="mt-2 truncate text-sm font-semibold">{p.name.split(' ')[0]}</p>
                <div className="mt-1 flex justify-center"><BeltBadge belt={p.belt} stripes={p.stripes} /></div>
              </Link>
            </motion.div>
          ))}
        </div>
      </Section>

      <Section kicker="Fight journal" title="Level up off the mats">
        <JournalGrid />
      </Section>
    </div>
  )
}
