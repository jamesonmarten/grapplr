import { useEffect, useState } from 'react'
import { ArrowLeft, AtSign, BadgeCheck, CalendarClock, Check, Clock, Crown, ExternalLink, Globe, Mail, MapPin, Navigation, Phone, Send, Share2 } from 'lucide-react'
import { AnimatePresence } from 'framer-motion'
import RequestTrainModal from '../components/RequestTrainModal.jsx'
import GymPricing from '../components/GymPricing.jsx'
import GymSchedule from '../components/GymSchedule.jsx'
import MemberOffer from '../components/MemberOffer.jsx'
import GymStats from '../components/GymStats.jsx'
import { trackGym, withUtm } from '../lib/track.js'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar, { initials } from '../components/Avatar.jsx'
import BeltBadge from '../components/BeltBadge.jsx'
import CoachBadge from '../components/CoachBadge.jsx'
import Spinner from '../components/Spinner.jsx'
import api from '../lib/api.js'
import { SUPPORT_EMAIL } from '../lib/constants.js'
import { gymShareUrl, instagramUrl, isNative, share, webUrl } from '../lib/links.js'
import { isGymDemo } from '../lib/gymDemo.js'

const BELT_ORDER = ['black', 'brown', 'purple', 'blue', 'white']
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i

function ContactCard({ gym }) {
  const place = [gym.address, gym.city, gym.zip].filter(Boolean).join(', ')
  const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(gym.address ? `${gym.name} ${place}` : `${gym.lat},${gym.lng}`)}`
  const ig = gym.instagram?.startsWith('http') ? gym.instagram : instagramUrl(gym.instagram)
  const rows = [
    place && { icon: MapPin, label: place, href: directions, external: true, kind: 'directions' },
    gym.phone && { icon: Phone, label: gym.phone, href: `tel:${gym.phone.replace(/[^\d+]/g, '')}`, kind: 'phone' },
    EMAIL_RE.test(gym.email ?? '') && { icon: Mail, label: gym.email, href: `mailto:${gym.email}` },
    webUrl(gym.website) && { icon: ExternalLink, label: gym.website.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''), href: withUtm(webUrl(gym.website)), external: true, kind: 'website' },
    ig && { icon: AtSign, label: 'Instagram', href: ig, external: true },
    gym.facebook?.startsWith('http') && { icon: Globe, label: 'Facebook', href: gym.facebook, external: true },
    gym.hours && { icon: Clock, label: gym.hours },
  ].filter(Boolean)

  return (
    <section className="card p-5">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">Contact</h2>
      <ul className="space-y-2.5">
        {rows.map(({ icon: Icon, label, href, external, kind }) => (
          <li key={label} className="flex items-start gap-2.5 text-sm">
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />
            {href ? (
              <a href={href} onClick={kind ? () => trackGym(gym.id, kind) : undefined} {...(external && { target: '_blank', rel: 'noopener noreferrer' })} className="break-all text-slate-700 hover:text-blue-500">{label}</a>
            ) : (
              <span className="text-slate-600">{label}</span>
            )}
          </li>
        ))}
        {rows.length === 0 && <li className="text-sm text-slate-500">No contact info listed yet.</li>}
      </ul>
      {gym.lat != null && (
        <a href={directions} onClick={() => trackGym(gym.id, 'directions')} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-4 w-full">
          <Navigation className="h-4 w-4" /> Directions
        </a>
      )}
      {(gym.source === 'osm' || gym.source === 'overture') && (
        <div className="mt-4 border-t border-slate-200 pt-3 text-xs text-slate-400">
          <p>
            Unclaimed public listing · data ©{' '}
            {gym.source === 'osm' ? (
              <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>
            ) : (
              <a className="underline" href="https://overturemaps.org" target="_blank" rel="noopener noreferrer">Overture Maps Foundation</a>
            )}
          </p>
          <p className="mt-1">
            <Link className="font-semibold text-blue-500" to={`/claim/${gym.id}`}>Own this gym? Claim it free</Link>
            {' · '}
            <a className="hover:text-slate-600" href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Correction for ${gym.name} (${gym.id})`)}`}>Report a correction</a>
          </p>
        </div>
      )}
    </section>
  )
}

export default function GymDetail() {
  const { id } = useParams()
  const { user, profile, saveProfile, blocked } = useAuth()
  const [data, setData] = useState(null)
  const [saving, setSaving] = useState(false)
  const [requesting, setRequesting] = useState(false)

  useEffect(() => {
    Promise.all([api.getGym(id), api.listProfiles(), api.listEvents()])
      .then(([gym, people, events]) => {
        setData({
          gym,
          people: Object.fromEntries(people.map((p) => [p.uid, p])),
          members: people.filter((p) => p.gymId === id && p.uid !== user.uid && !blocked.has(p.uid)),
          events: events
            .filter((e) => e.gymId === id && new Date(e.start) > Date.now())
            .sort((a, b) => new Date(a.start) - new Date(b.start)),
        })
      })
      .catch((err) => {
        console.error(err)
        setData({ gym: null, members: [], events: [] })
      })
  }, [id, user.uid, blocked])

  // One view per visit, not counting the owner looking at their own page.
  const ownerUid = data?.gym?.ownerUid
  const loaded = Boolean(data?.gym)
  useEffect(() => {
    if (loaded && ownerUid !== user.uid) trackGym(id, 'view')
  }, [id, loaded, ownerUid, user.uid])

  if (!data) return <Spinner />
  if (!data.gym) return <p className="py-20 text-center text-slate-500">Gym not found.</p>

  const { gym, events } = data
  const isHome = profile.gymId === id
  const members = [...(isHome ? [profile] : []), ...data.members].sort(
    (a, b) =>
      (b.role === 'instructor') - (a.role === 'instructor') || BELT_ORDER.indexOf(a.belt) - BELT_ORDER.indexOf(b.belt),
  )
  const site = withUtm(webUrl(gym.website))
  const owner = gym.ownerUid && gym.ownerUid === user.uid
  const directoryOnly = gym.source === 'osm' || gym.source === 'overture'

  async function makeHome() {
    setSaving(true)
    try {
      await saveProfile({ gymId: id })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <Link to="/gyms" className="btn btn-ghost -ml-3">
        <ArrowLeft className="h-4 w-4" /> All gyms
      </Link>

      <div className="card overflow-hidden">
        <div className="slash-bg h-28 bg-linear-to-br from-blue-600 via-blue-900 to-black" />
        <div className="px-6 pb-6">
          <span className="-mt-10 grid h-20 w-20 place-items-center rounded-2xl border-4 border-surface bg-blue-600 font-display text-3xl text-white shadow">
            {initials(gym.name)}
          </span>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="display text-5xl">{gym.name}</h1>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" /> {gym.city}</span>
                {gym.openMats && <span className="inline-flex items-center gap-1"><CalendarClock className="h-4 w-4" /> Open mat {gym.openMats}</span>}
                {site && (
                  <a href={site} onClick={() => trackGym(gym.id, 'website')} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:underline">
                    <ExternalLink className="h-4 w-4" /> Website
                  </a>
                )}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {isHome ? (
                <span className="btn bg-blue-50 text-blue-700"><Check className="h-4 w-4" /> Your home gym</span>
              ) : (
                <>
                  <button className="btn btn-primary" onClick={() => setRequesting(true)}><Send className="h-4 w-4" /> Request to train</button>
                  <button className="btn btn-outline" onClick={makeHome} disabled={saving}>Make home gym</button>
                </>
              )}
              {/^(osm|ov)-/.test(gym.id) && (
                <button
                  className="btn btn-outline"
                  aria-label="Share gym"
                  onClick={() => share({ title: gym.name, text: `${gym.name} on Grapplr: schedule, drop-ins, and training partners.`, url: gymShareUrl(gym.id, user.uid) })}
                >
                  <Share2 className="h-4 w-4" /> Share
                </button>
              )}
            </div>
          </div>
          {gym.description && <p className="mt-4 max-w-2xl text-slate-600">{gym.description}</p>}
          {!!gym.disciplines?.length && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {gym.disciplines.map((d) => (
                <span key={d} className="rounded-md bg-blue-600 px-2 py-1 text-xs font-bold uppercase tracking-wide text-white">{d}</span>
              ))}
              {directoryOnly && <Link to={`/claim/${gym.id}`} className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-500 hover:border-blue-500 hover:text-blue-500">Unclaimed listing · Claim it</Link>}
              {gym.source === 'claimed' && <span className="inline-flex items-center gap-1 rounded-md bg-blue-600/15 px-2 py-1 text-xs font-bold uppercase tracking-wide text-blue-500"><BadgeCheck className="h-3.5 w-3.5" /> Verified gym</span>}
              {gym.featured ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-1 text-xs font-bold uppercase tracking-wide text-black"><Crown className="h-3.5 w-3.5" /> Featured</span>
              ) : null}
              {gym.featured && gym.featuredFreeUntil && !isNative && !isGymDemo && (directoryOnly || gym.ownerUid === user.uid) && (
                <Link to={`/feature/${gym.id}`} className="rounded-md border border-amber-400/50 px-2 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-400/10">
                  Own this gym? Featured free until {new Date(gym.featuredFreeUntil).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} · Keep it
                </Link>
              )}
              {gym.featured ? null : (
                !isNative && !isGymDemo && (directoryOnly || gym.ownerUid === user.uid) && <Link to={`/feature/${gym.id}`} className="rounded-md border border-amber-400/50 px-2 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-400/10">Own this gym? Get Featured</Link>
              )}
            </div>
          )}
        </div>
      </div>

      {owner && !isGymDemo && <GymStats gymId={gym.id} />}

      <MemberOffer gym={gym} uid={user.uid} onSaved={(memberPerk) => setData((d) => ({ ...d, gym: { ...d.gym, memberPerk } }))} />

      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">The team · {members.length}</h2>
          {members.length ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {members.map((m) => (
                <li key={m.uid}>
                  <Link to={m.uid === user.uid ? '/me' : `/athletes/${m.uid}`} className="card flex items-center gap-3 p-3 transition hover:border-blue-200">
                    <Avatar name={m.name} photo={m.photo} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{m.name}{m.uid === user.uid && ' (you)'}</p>
                      <div className="mt-0.5 flex flex-wrap gap-1.5">
                        {m.role === 'instructor' && <CoachBadge />}
                        <BeltBadge belt={m.belt} stripes={m.stripes} />
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="card p-6 text-center text-sm text-slate-500">No members yet — make it your home gym and invite the team.</p>
          )}
        </section>

        <section className="space-y-6">
          <GymSchedule gym={gym} people={data.people ?? {}} />
          <ContactCard gym={gym} />
          <GymPricing gymId={gym.id} website={site} />
          <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">Upcoming</h2>
          {events.length ? (
            <ul className="space-y-3">
              {events.map((e) => (
                <li key={e.id} className="card p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">{e.type}</p>
                  <p className="mt-0.5 font-semibold">{e.title}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {new Date(e.start).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="card p-6 text-center text-sm text-slate-500">
              Nothing scheduled. <Link to="/events" className="font-semibold text-blue-600 hover:underline">Host an open mat</Link>
            </p>
          )}
          </div>
        </section>
      </div>
      <AnimatePresence>{requesting && <RequestTrainModal place={{ ...gym, kind: 'gym' }} onClose={() => setRequesting(false)} />}</AnimatePresence>
    </div>
  )
}
