import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, BadgeCheck, CalendarClock, Camera, Check, DollarSign, Inbox, MapPin, Megaphone, Phone, Search, ShieldCheck, Users, Gift } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import Logo from '../components/Logo.jsx'
import Spinner from '../components/Spinner.jsx'
import Avatar, { initials } from '../components/Avatar.jsx'
import api, { loadDirectory } from '../lib/api.js'
import { BELTS, FOUNDING_LABEL, PROFILE_REWARD_LABEL, SUPPORT_EMAIL, claimProfileReady } from '../lib/constants.js'
import { toHeadshot } from '../lib/photo.js'
import { appUrl, isNative, webUrl } from '../lib/links.js'
import { isGymDemo } from '../lib/gymDemo.js'

const PERKS = [
  { icon: Inbox, title: 'Get every drop-in request', text: 'Visiting athletes request to train with you. Accept or decline in one tap.' },
  { icon: CalendarClock, title: 'Post your schedule', text: 'Classes and open mats show on your page, the map, and athletes’ feeds.' },
  { icon: Users, title: 'Grow your team', text: 'Members list you as their home gym and find partners inside your walls first.' },
  { icon: Megaphone, title: 'Host events', text: 'Seminars, open mats, and in-house tournaments reach local grapplers.' },
  { icon: DollarSign, title: 'Control your pricing', text: 'Show official drop-in and membership prices instead of guesses.' },
  { icon: BadgeCheck, title: 'Verified badge', text: 'Stand out from unclaimed listings. Free — no contract, no card.' },
  { icon: Gift, title: 'Member offer', text: 'Post a free first class or open mat for Grapplr members and turn drop-ins into students.' },
]
const ROLES = ['Owner', 'Head instructor', 'Manager / front desk']
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i
const domainOf = (url) => webUrl(url)?.replace(/^https?:\/\/(www\.)?/i, '').split(/[/?#]/)[0].toLowerCase() ?? ''

export function Shell({ children }) {
  return (
    <div className="min-h-dvh bg-surface pt-[env(safe-area-inset-top)]">
      <header className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5">
        <Link to="/"><Logo /></Link>
        <span className="kicker">For gyms</span>
      </header>
      <main className="mx-auto max-w-4xl px-5 pb-20 pt-4">{children}</main>
    </div>
  )
}

function FindGym() {
  const { hash } = useLocation()
  const [gyms, setGyms] = useState(null)
  const [q, setQ] = useState('')
  useEffect(() => {
    loadDirectory().then(setGyms).catch(() => setGyms([]))
  }, [])
  useEffect(() => {
    if (hash === '#invite-members') document.getElementById('invite-members')?.scrollIntoView()
  }, [hash])
  const results = useMemo(() => {
    const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (!gyms || !terms.length) return []
    return gyms.filter((g) => terms.every((t) => `${g.name} ${g.city} ${g.zip} ${g.address}`.toLowerCase().includes(t))).slice(0, 12)
  }, [gyms, q])

  return (
    <>
      <p className="kicker">Free for every gym</p>
      <h1 className="display mt-1 text-5xl sm:text-6xl">Get your gym in front of local athletes.</h1>
      <p className="mt-3 max-w-2xl text-slate-500">
        Search {gyms ? gyms.length.toLocaleString() : 'thousands of'} martial arts gym listings to find yours. Claim it for free so athletes can see your schedule and you can respond to drop-in requests.
      </p>
      <div className="relative mt-6">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input autoFocus={!hash} className="input py-3 pl-10 text-lg" placeholder="Gym name and city, e.g. Elevate Longwood" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {!gyms && q && <Spinner />}
      <ul className="mt-4 space-y-2">
        {results.map((g) => (
          <li key={g.id}>
            <Link to={`/claim/${g.id}`} className="card flex items-center gap-3 p-4 transition hover:border-blue-500">
              <span className="grid h-11 w-11 shrink-0 -skew-x-6 place-items-center rounded-xl bg-blue-600 font-display text-xl text-white">{initials(g.name)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{g.name}</span>
                <span className="block truncate text-sm text-slate-500">{[g.address, g.city].filter(Boolean).join(', ')}</span>
              </span>
              <span className="btn btn-primary shrink-0 px-3 py-1.5 text-sm">Claim</span>
            </Link>
          </li>
        ))}
      </ul>
      {gyms && q.trim().length > 2 && !results.length && (
        <p className="card mt-4 p-5 text-sm text-slate-500">
          Not listed? <Link className="font-semibold text-blue-500" to="/gyms">Add your gym</Link> after signing in — it’s free.
        </p>
      )}
      <section className="mt-8" aria-labelledby="gym-plans">
        <h2 id="gym-plans" className="display text-3xl">What’s free, and what’s Featured?</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="card p-5">
            <h3 className="font-semibold">Free gym page</h3>
            <p className="mt-2 text-sm text-slate-500">Stay listed in the directory and on the map. Once your claim is approved, manage your listing, post classes and open mats, and respond to drop-in requests. No card required.</p>
          </div>
          <div className="card border-amber-400/50 p-5">
            <h3 className="font-semibold">Featured Gym · $4.99/month</h3>
            <p className="mt-2 text-sm text-slate-500">Get priority in nearby gym results, a gold map pin, and a Featured badge. The optional upgrade buys visibility, not guaranteed drop-ins or memberships. Cancel anytime and keep your free listing.</p>
          </div>
        </div>
        <FoundingOffer />
      </section>
      <GymMemberInvite />
      <Perks />
    </>
  )
}

function FoundingOffer() {
  return (
    <div className="mt-4 rounded-2xl border border-amber-400/50 bg-amber-400/10 p-4 text-sm">
      <p className="font-bold text-amber-300">Founding Gym offer</p>
      <p className="mt-1 text-slate-600">Get <strong>90 days of Featured placement free</strong> if your claim is approved before {FOUNDING_LABEL}. No card or automatic charge. Your gym page stays free when the offer ends.</p>
    </div>
  )
}

function GymMemberInvite() {
  const [status, setStatus] = useState('')
  const message = `Team, come join me on Grapplr! It's free to sign up and find training partners, gyms, and open mats. Create your profile and select our gym as your home gym so teammates can find you. No app store needed: ${appUrl('/login?signup=1&utm_source=gym-invite')}`

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(message)
      setStatus('Invite copied. Paste it into your gym group chat.')
    } catch (error) {
      console.error('Could not copy gym member invite', error)
      setStatus('Could not copy automatically. Select and copy the message above.')
    }
  }

  return (
    <section id="invite-members" className="card mt-8 scroll-mt-6 space-y-3 p-5" aria-labelledby="gym-invite-title">
      <h2 id="gym-invite-title" className="display text-3xl">Invite your members</h2>
      <p className="text-sm text-slate-500">Share this in your gym’s group chat. Members choose whether to join and create their own profiles. Your gym does not need an approved claim to share it.</p>
      <label className="label" htmlFor="gym-invite-message">Ready-to-share message</label>
      <textarea id="gym-invite-message" className="input" rows={4} readOnly value={message} />
      <button type="button" className="btn btn-primary" onClick={copyInvite}>Copy member invite</button>
      <p role="status" className="text-sm text-slate-600">{status}</p>
    </section>
  )
}

function Perks() {
  return (
    <section className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {PERKS.map(({ icon: Icon, title, text }) => (
        <div key={title} className="card p-5">
          <Icon className="h-6 w-6 text-blue-500" />
          <p className="mt-3 font-semibold">{title}</p>
          <p className="mt-1 text-sm text-slate-500">{text}</p>
        </div>
      ))}
    </section>
  )
}

// Short member profile every claimant needs: name, headshot and belt. It puts them in Discover.
function QuickProfile({ gym, title, note, onDone }) {
  const { user, profile, saveProfile } = useAuth()
  const [form, setForm] = useState({ name: profile?.name ?? user?.name ?? '', photo: profile?.photo ?? '', belt: profile?.belt ?? '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  async function pickPhoto(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      set('photo', await toHeadshot(file))
    } catch {
      setError('That image couldn’t be read. Try a JPG or PNG.')
    }
  }

  async function submit(e) {
    e.preventDefault()
    if (!form.name.trim()) return setError('Add your name.')
    if (!form.photo) return setError('Add a headshot so athletes know who runs the gym.')
    if (!form.belt) return setError('Pick your belt.')
    setBusy(true)
    setError('')
    try {
      const patch = { name: form.name.trim(), photo: form.photo, belt: form.belt }
      if (!profile?.role) patch.role = 'instructor'
      if (!profile?.gymId) patch.gymId = gym.id
      await saveProfile(patch)
      await api.claimProfileReward().catch(() => 0)
      onDone?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-5">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{note}</p>
      </div>
      <div className="flex items-center gap-4">
        <Avatar name={form.name} photo={form.photo} size="xl" className="ring-4 ring-blue-600" />
        <label className="btn btn-outline cursor-pointer">
          <Camera className="h-4 w-4" /> {form.photo ? 'Change headshot' : 'Add a headshot'}
          <input type="file" accept="image/*" className="hidden" onChange={pickPhoto} />
        </label>
      </div>
      <div>
        <label className="label" htmlFor="qpname">Your name</label>
        <input id="qpname" className="input" maxLength={80} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="First and last name" />
      </div>
      <div>
        <p className="label">Your belt</p>
        <div className="flex flex-wrap gap-2">
          {BELTS.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => set('belt', b.id)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition ${form.belt === b.id ? 'border-blue-600 ring-4 ring-blue-500/10' : 'border-slate-200 hover:border-blue-300'}`}
            >
              <span className="h-3 w-6 rounded-sm border" style={{ background: b.color, borderColor: b.border ?? b.color }} />
              {b.label}
            </button>
          ))}
        </div>
      </div>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <button className="btn btn-primary w-full py-3" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
      <p className="text-xs text-slate-400">You can fill in the rest of your profile later from Me.</p>
    </form>
  )
}

function ProfileReward() {
  return (
    <p className="rounded-xl border border-amber-400/50 bg-amber-400/10 p-3 text-sm text-slate-600">
      Gym owners with a profile get <strong>Featured free through {PROFILE_REWARD_LABEL}</strong>. No card needed.
    </p>
  )
}

function ClaimForm({ gym, onClaimed }) {
  const { user, profile } = useAuth()
  const [form, setForm] = useState({ name: profile?.name ?? '', role: ROLES[0], email: user.email ?? '', phone: '', authorized: false })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const site = domainOf(gym.website)
  const domainMatch = Boolean(site) && form.email.toLowerCase().endsWith(`@${site}`)

  async function submit(e) {
    e.preventDefault()
    if (!EMAIL_RE.test(form.email)) return setError('Enter a valid email.')
    if (form.phone.replace(/\D/g, '').length < 10) return setError('Enter a phone number we can reach you at.')
    setBusy(true)
    setError('')
    try {
      const { authorized, ...details } = form
      onClaimed(await api.claimGym(user.uid, gym, { ...details, name: details.name.trim(), domainMatch, authorized }))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-3 p-5">
      <h2 className="text-lg font-semibold">Claim {gym.name}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="cname">Your name</label>
          <input id="cname" className="input" required maxLength={80} value={form.name} onChange={(e) => set('name', e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="crole">Your role</label>
          <select id="crole" className="input" value={form.role} onChange={(e) => set('role', e.target.value)}>
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="cemail">Work email</label>
          <input id="cemail" type="email" className="input" required maxLength={120} value={form.email} onChange={(e) => set('email', e.target.value)} placeholder={site ? `you@${site}` : 'you@yourgym.com'} />
        </div>
        <div>
          <label className="label" htmlFor="cphone">Phone</label>
          <input id="cphone" type="tel" className="input" required maxLength={30} value={form.phone} onChange={(e) => set('phone', e.target.value)} />
        </div>
      </div>
      {domainMatch && <p className="flex items-center gap-1.5 text-sm text-blue-500"><ShieldCheck className="h-4 w-4" /> Email matches {site} — fast-track verification.</p>}
      <label className="flex items-start gap-2 text-sm text-slate-600">
        <input type="checkbox" className="mt-1" required checked={form.authorized} onChange={(e) => set('authorized', e.target.checked)} />
        I’m authorized to manage this gym’s listing and agree to the <Link to="/terms" className="text-blue-500 underline">Terms</Link>.
      </label>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <button className="btn btn-primary w-full py-3" disabled={busy}>{busy ? 'Submitting…' : 'Claim this gym — free'}</button>
      <p className="text-xs text-slate-400">
        To keep listings safe, we confirm claims by calling or emailing the gym’s public contact{gym.phone ? ` (${gym.phone})` : ''}.
      </p>
    </form>
  )
}

function ClaimGymPage({ id }) {
  const { loading, user, profile, saveProfile } = useAuth()
  const navigate = useNavigate()
  const [gym, setGym] = useState()
  const [demand, setDemand] = useState(0)
  const [claim, setClaim] = useState()

  useEffect(() => {
    Promise.all([api.getGym(id), api.getGymDemand(id).catch(() => 0)])
      .then(([g, d]) => {
        setGym(g)
        setDemand(d)
      })
      .catch(() => setGym(null))
  }, [id])

  useEffect(() => {
    if (!user) return setClaim(null)
    api.getMyClaim(user.uid, id).then(setClaim).catch(() => setClaim(null))
  }, [user, id])

  async function onClaimed(c) {
    setClaim(c)
    if (c.status === 'approved') {
      await saveProfile({ role: 'instructor', gymId: id })
      setGym(await api.getGym(id))
    }
  }

  if (gym === undefined || loading) return <Spinner />
  if (!gym) return <p className="py-20 text-center text-slate-500">We couldn’t find that gym. <Link className="text-blue-500" to="/claim">Search again</Link></p>

  const mine = gym.ownerUid && gym.ownerUid === user?.uid
  const takenByOther = gym.ownerUid && !mine
  const ready = claimProfileReady(profile)
  const refresh = async () => setGym(await api.getGym(id))

  return (
    <>
      <Link to="/claim" className="btn btn-ghost -ml-3"><ArrowLeft className="h-4 w-4" /> Find a different gym</Link>
      <div className="mt-3 grid gap-6 md:grid-cols-[1fr_360px]">
        <div>
          <div className="card overflow-hidden">
            <div className="slash-bg h-20 bg-linear-to-br from-blue-600 via-blue-900 to-black" />
            <div className="px-5 pb-5">
              <span className="-mt-8 grid h-16 w-16 place-items-center rounded-2xl border-4 border-surface bg-blue-600 font-display text-2xl text-white">{initials(gym.name)}</span>
              <h1 className="display mt-2 text-4xl">{gym.name}</h1>
              <p className="mt-1 flex items-center gap-1 text-sm text-slate-500"><MapPin className="h-4 w-4" /> {[gym.address, gym.city, gym.zip].filter(Boolean).join(', ')}</p>
              {gym.phone && <p className="mt-1 flex items-center gap-1 text-sm text-slate-500"><Phone className="h-4 w-4" /> {gym.phone}</p>}
            </div>
          </div>
          {!mine && !takenByOther && <FoundingOffer />}
          <div className="mt-4 rounded-2xl border border-blue-500/40 bg-blue-600/10 p-5">
            <p className="display text-5xl text-blue-500">{demand}</p>
            <p className="font-semibold">{demand === 1 ? 'athlete has' : 'athletes have'} requested to train here</p>
            <p className="mt-1 text-sm text-slate-500">Claim your page to see who they are and reply. Requests stay waiting for you.</p>
          </div>
        </div>

        <div className="space-y-4">
          {mine && !ready ? (
            <>
              <QuickProfile
                gym={gym}
                title="Create your profile to keep this gym"
                note={`You manage ${gym.name}. Add your name, a headshot and your belt so athletes can find you in Discover. It takes a minute.`}
                onDone={refresh}
              />
              <ProfileReward />
            </>
          ) : mine ? (
            <div className="card space-y-3 p-5">
              <p className="flex items-center gap-2 font-semibold text-blue-500"><BadgeCheck className="h-5 w-5" /> You manage this gym</p>
              <p className="text-sm text-slate-500">Drop-in requests land in <strong>Me → Training requests</strong>. Post your class schedule from your gym page.</p>
              {profile?.name ? (
                <button className="btn btn-primary w-full" onClick={() => navigate(`/gyms/${id}`)}>Open your gym page</button>
              ) : (
                <button className="btn btn-primary w-full" onClick={() => navigate('/onboarding')}>Finish your coach profile</button>
              )}
              {!gym.featured && !isNative && !isGymDemo && <Link to={`/feature/${id}`} className="btn btn-outline w-full border-amber-400/50 text-amber-300">Get Featured · $4.99/mo</Link>}
            </div>
          ) : takenByOther ? (
            <div className="card p-5 text-sm text-slate-500">
              This gym has already been claimed. If that’s a mistake, email{' '}
              <a className="text-blue-500" href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Ownership dispute: ${gym.name} (${gym.id})`)}`}>{SUPPORT_EMAIL}</a>.
            </div>
          ) : claim?.status === 'pending' && !ready ? (
            <>
              <QuickProfile
                gym={gym}
                title="Create your profile to keep your claim"
                note={`Your claim for ${gym.name} is in. Add your name, a headshot and your belt so we can finish it and list you in Discover.`}
              />
              <ProfileReward />
            </>
          ) : claim?.status === 'pending' ? (
            <div className="card space-y-2 p-5">
              <p className="flex items-center gap-2 font-semibold"><Check className="h-5 w-5 text-blue-500" /> Claim received</p>
              <p className="text-sm text-slate-500">
                We’ll verify with {gym.name}’s public contact info{claim.domainMatch ? ' (your email domain already matches their website)' : ''}, usually within one business day. You’ll get access to every request waiting for you.
              </p>
            </div>
          ) : user && !ready ? (
            <>
              <QuickProfile
                gym={gym}
                title="Step 1 of 2: your profile"
                note="Every gym owner on Grapplr has a short profile. Athletes see who runs the gym, and you show up in Discover."
              />
              <ProfileReward />
            </>
          ) : user ? (
            <ClaimForm gym={gym} onClaimed={onClaimed} />
          ) : (
            <div className="card space-y-3 p-5">
              <p className="font-semibold">Own or run this gym?</p>
              <p className="text-sm text-slate-500">Create a free account to claim it. Takes about a minute.</p>
              <button className="btn btn-primary w-full py-3" onClick={() => navigate('/login', { state: { from: `/claim/${id}` } })}>Claim this gym — free</button>
            </div>
          )}
        </div>
      </div>
      <Perks />
    </>
  )
}

export default function ClaimGym() {
  const { id } = useParams()
  return <Shell>{id ? <ClaimGymPage id={id} /> : <FindGym />}</Shell>
}
