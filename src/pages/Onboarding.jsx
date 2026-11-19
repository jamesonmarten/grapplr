import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { ArrowLeft, Camera, LocateFixed } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Chip from '../components/Chip.jsx'
import Logo from '../components/Logo.jsx'
import api from '../lib/api.js'
import { AVAILABILITY, BELTS, DISCIPLINES, FOCUS, ROLES, WEIGHTS } from '../lib/constants.js'
import { getPosition } from '../lib/geo.js'
import { toHeadshot } from '../lib/photo.js'
import Avatar from '../components/Avatar.jsx'

const newTab = Capacitor.isNativePlatform() ? undefined : '_blank'

function Section({ title, hint, children }) {
  return (
    <section className="card p-5 md:p-6">
      <h2 className="font-semibold text-slate-900">{title}</h2>
      {hint && <p className="mt-0.5 text-sm text-slate-500">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

export default function Onboarding() {
  const { user, profile, saveProfile } = useAuth()
  const navigate = useNavigate()
  const editing = !!profile?.name
  const [gyms, setGyms] = useState([])
  const [form, setForm] = useState(() => ({
    name: user.name || '',
    nickname: '',
    photo: '',
    disciplines: ['BJJ'],
    years: 0,
    record: '',
    role: 'member',
    belt: 'white',
    stripes: 0,
    weight: WEIGHTS[1],
    gymId: '',
    city: '',
    lat: null,
    lng: null,
    focus: [],
    availability: [],
    bio: '',
    instagram: '',
    contactEmail: '',
    ...profile,
  }))
  const [locating, setLocating] = useState(false)
  const [agreed, setAgreed] = useState(editing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.listGyms().then(setGyms).catch(console.error)
  }, [])

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))
  const toggle = (key, value) =>
    setForm((f) => ({ ...f, [key]: f[key].includes(value) ? f[key].filter((x) => x !== value) : [...f[key], value] }))

  async function pickPhoto(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      set('photo', await toHeadshot(file))
    } catch {
      setError('That image couldn’t be read. Try a JPG or PNG.')
    }
  }

  async function locate() {
    setLocating(true)
    setError('')
    try {
      const pos = await getPosition()
      setForm((f) => ({ ...f, ...pos }))
    } catch {
      setError('Couldn’t get your location — your gym’s area will be used instead.')
    } finally {
      setLocating(false)
    }
  }

  async function submit(e) {
    e.preventDefault()
    if (!form.name.trim()) return setError('Add your name so partners know who they’re rolling with.')
    if (!form.focus.length) return setError('Pick at least one training focus.')
    if (!agreed) return setError('Please confirm you’re 18+ and agree to the Terms.')
    setSaving(true)
    setError('')
    const { uid, seed, likesYou, reply, ...data } = form
    if (!editing) data.acceptedTermsAt = Date.now()
    const gym = gyms.find((g) => g.id === data.gymId)
    if (data.lat == null && gym?.lat != null) Object.assign(data, { lat: gym.lat, lng: gym.lng })
    if (!data.city && gym?.city) data.city = gym.city
    try {
      await saveProfile({ ...data, name: data.name.trim() })
      navigate(editing ? '/me' : '/feed')
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <div className="min-h-dvh bg-slate-50">
      <header className="border-b border-slate-200/70 bg-surface pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4">
          {editing ? (
            <Link to="/me" className="btn btn-ghost -ml-3">
              <ArrowLeft className="h-4 w-4" /> Back
            </Link>
          ) : (
            <Logo />
          )}
        </div>
      </header>

      <form onSubmit={submit} className="mx-auto max-w-2xl space-y-4 px-4 py-8">
        <div className="mb-2">
          <h1 className="display text-5xl">{editing ? 'Edit your fighter card' : 'Build your fighter card'}</h1>
          <p className="mt-1 text-slate-500">This is what potential partners and teammates see.</p>
        </div>

        <Section title="The basics">
          <p className="label">I’m a…</p>
          <div className="mb-5 grid grid-cols-2 gap-2">
            {ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => set('role', r.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  form.role === r.id ? 'border-blue-600 bg-blue-50 ring-4 ring-blue-500/10' : 'border-slate-200 hover:border-blue-300'
                }`}
              >
                <span className="block font-semibold">{r.label}</span>
                <span className="text-xs text-slate-500">{r.hint}</span>
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-4 sm:col-span-2">
              <Avatar name={form.name} photo={form.photo} size="xl" className="ring-4 ring-blue-600" />
              <label className="btn btn-outline cursor-pointer">
                <Camera className="h-4 w-4" /> {form.photo ? 'Change headshot' : 'Add a headshot'}
                <input type="file" accept="image/*" className="hidden" onChange={pickPhoto} />
              </label>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="name">Name</label>
              <input id="name" className="input" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="First and last name" />
            </div>
            <div>
              <label className="label" htmlFor="nickname">Fight name (optional)</label>
              <input id="nickname" className="input" maxLength={24} value={form.nickname} onChange={(e) => set('nickname', e.target.value)} placeholder="e.g. The Hammer" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="years">Years training</label>
                <input id="years" type="number" min={0} max={60} className="input" value={form.years} onChange={(e) => set('years', Math.max(0, +e.target.value))} />
              </div>
              <div>
                <label className="label" htmlFor="record">Am. record</label>
                <input id="record" className="input" maxLength={9} pattern="\d{1,3}-\d{1,3}(-\d{1,3})?" value={form.record} onChange={(e) => set('record', e.target.value)} placeholder="W-L" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="weight">Weight class</label>
              <select id="weight" className="input" value={form.weight} onChange={(e) => set('weight', e.target.value)}>
                {WEIGHTS.map((w) => <option key={w}>{w}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="gym">Home gym</label>
              <select id="gym" className="input" value={form.gymId} onChange={(e) => set('gymId', e.target.value)}>
                <option value="">Looking for a gym</option>
                {gyms.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>
          </div>
        </Section>

        <Section title="Belt">
          <div className="flex flex-wrap gap-2">
            {BELTS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => set('belt', b.id)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition ${
                  form.belt === b.id ? 'border-blue-600 ring-4 ring-blue-500/10' : 'border-slate-200 hover:border-blue-300'
                }`}
              >
                <span className="h-3 w-6 rounded-sm border" style={{ background: b.color, borderColor: b.border ?? b.color }} />
                {b.label}
              </button>
            ))}
          </div>
          <p className="label mt-4">Stripes</p>
          <div className="flex gap-2">
            {[0, 1, 2, 3, 4].map((n) => (
              <Chip key={n} active={form.stripes === n} onClick={() => set('stripes', n)}>{n}</Chip>
            ))}
          </div>
        </Section>

        <Section title="How you train" hint="Pick everything that fits.">
          <p className="label">Disciplines</p>
          <div className="mb-5 flex flex-wrap gap-2">
            {DISCIPLINES.map((d) => (
              <Chip key={d} active={form.disciplines.includes(d)} onClick={() => toggle('disciplines', d)}>{d}</Chip>
            ))}
          </div>
          <p className="label">Focus</p>
          <div className="flex flex-wrap gap-2">
            {FOCUS.map((f) => (
              <Chip key={f} active={form.focus.includes(f)} onClick={() => toggle('focus', f)}>{f}</Chip>
            ))}
          </div>
          <p className="label mt-5">When you can train</p>
          <div className="flex flex-wrap gap-2">
            {AVAILABILITY.map((a) => (
              <Chip key={a} active={form.availability.includes(a)} onClick={() => toggle('availability', a)}>{a}</Chip>
            ))}
          </div>
          <label className="label mt-5" htmlFor="bio">About you</label>
          <textarea
            id="bio"
            rows={3}
            maxLength={280}
            className="input resize-none"
            value={form.bio}
            onChange={(e) => set('bio', e.target.value)}
            placeholder="What are you working on? What kind of partner are you looking for?"
          />
        </Section>

        <Section title="Location" hint="Used to show distance. We round it so your exact address is never stored.">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input className="input" value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="City, State" />
            <button type="button" className="btn btn-outline shrink-0" onClick={locate} disabled={locating}>
              <LocateFixed className="h-4 w-4" />
              {form.lat != null ? 'Location set ✓' : locating ? 'Locating…' : 'Use my location'}
            </button>
          </div>
        </Section>

        <Section title="Contact (optional)" hint="Shown to your crew so you can link up off the app.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="ig">Instagram</label>
              <input id="ig" className="input" value={form.instagram} onChange={(e) => set('instagram', e.target.value)} placeholder="@handle" />
            </div>
            <div>
              <label className="label" htmlFor="contactEmail">Public email</label>
              <input id="contactEmail" type="email" className="input" value={form.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} />
            </div>
          </div>
        </Section>

        {!editing && (
          <label className="flex items-start gap-3 rounded-xl px-1 text-sm text-slate-600">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-blue-600" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>
              I’m 18 or older and agree to the{' '}
              <Link to="/terms" target={newTab} className="font-semibold text-blue-600">Terms & Community Guidelines</Link> and{' '}
              <Link to="/privacy" target={newTab} className="font-semibold text-blue-600">Privacy Policy</Link>. No tolerance for harassment or abusive behavior.
            </span>
          </label>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" className="btn btn-primary w-full py-3 text-base" disabled={saving}>
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Start finding partners'}
        </button>
      </form>
    </div>
  )
}
