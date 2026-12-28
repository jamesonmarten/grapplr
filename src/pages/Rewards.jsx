import { useEffect, useMemo, useState } from 'react'
import { Award, Check, Coins, Dumbbell, Gift, Plus, ShieldCheck, Star, Ticket, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Spinner from '../components/Spinner.jsx'
import api from '../lib/api.js'
import { isRewardsOff, NOTE_LABEL, RULES, STATUS_LABEL } from '../lib/rewards.js'

const dateLabel = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })
const shortDate = (ms) => new Date(ms).toLocaleDateString([], { month: 'short', day: 'numeric' })
const KIND_ICON = { badge: Award, featured: Star, perk: Gift }

function Section({ icon: Icon, title, children, right }) {
  return (
    <section className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold"><Icon className="h-4 w-4 text-blue-500" /> {title}</h2>
        {right}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  )
}

function PerkForm({ onSave }) {
  const [form, setForm] = useState({ title: '', description: '', cost: 100, stock: '' })
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  return (
    <form
      className="grid gap-2 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        await onSave(form).then(() => setForm({ title: '', description: '', cost: 100, stock: '' })).finally(() => setBusy(false))
      }}
    >
      <input className="input sm:col-span-2" required minLength={2} maxLength={60} placeholder="Perk, e.g. Free drop-in for a friend" value={form.title} onChange={(e) => set('title', e.target.value)} />
      <input className="input sm:col-span-2" maxLength={280} placeholder="Details members should know (optional)" value={form.description} onChange={(e) => set('description', e.target.value)} />
      <label className="text-xs text-slate-500">Cost in points<input type="number" min={10} max={100000} required className="input mt-1" value={form.cost} onChange={(e) => set('cost', e.target.value)} /></label>
      <label className="text-xs text-slate-500">How many (blank = no limit)<input type="number" min={0} className="input mt-1" value={form.stock} onChange={(e) => set('stock', e.target.value)} /></label>
      <button className="btn btn-primary sm:col-span-2" disabled={busy}><Plus className="h-4 w-4" /> Add perk</button>
    </form>
  )
}

export default function Rewards() {
  const { user, profile } = useAuth()
  const [state, setState] = useState(null)
  const [items, setItems] = useState(null)
  const [people, setPeople] = useState({})
  const [gyms, setGyms] = useState({})
  const [staff, setStaff] = useState(false)
  const [off, setOff] = useState(false)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [code, setCode] = useState('')

  const fail = (err) => {
    if (isRewardsOff(err)) setOff(true)
    else setError(err.message ?? String(err))
  }

  useEffect(() => {
    let unsub = () => {}
    try {
      unsub = api.subscribeRewards(user.uid, (s) => {
        setOff(false)
        setState(s)
      })
    } catch (err) {
      fail(err)
    }
    api.listRewardItems().then(setItems).catch((err) => {
      fail(err)
      setItems([])
    })
    api.listProfiles().then((all) => setPeople(Object.fromEntries(all.map((p) => [p.uid, p])))).catch(() => {})
    api.isRewardsStaff(user.uid, profile.gymId).then(setStaff).catch(() => setStaff(false))
    return unsub
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.uid, profile.gymId])

  // Live mode before the migration runs: subscribeRewards logs the error instead of calling back.
  useEffect(() => {
    if (state || off) return
    const t = setTimeout(() => api.listRewardItems().then(() => {}).catch(fail), 4000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, off])

  const gymIds = useMemo(() => [...new Set([...(items ?? []).map((i) => i.gymId), ...(state?.toConfirm ?? []).map((c) => c.gymId)].filter(Boolean))], [items, state])
  useEffect(() => {
    for (const id of gymIds) if (!gyms[id]) api.getGym(id).then((g) => g && setGyms((m) => ({ ...m, [id]: g }))).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gymIds])

  const run = async (fn, done) => {
    setError('')
    setFlash('')
    try {
      const out = await fn()
      if (done) setFlash(typeof done === 'function' ? done(out) : done)
      return out
    } catch (err) {
      fail(err)
    }
  }

  if (off) {
    return (
      <div className="card mx-auto max-w-xl p-8 text-center">
        <Coins className="mx-auto h-10 w-10 text-blue-500" />
        <h1 className="display mt-3 text-4xl">Grapplr Rewards</h1>
        <p className="mt-2 text-sm text-slate-500">Points for confirmed training are almost ready. Keep logging sessions in the meantime.</p>
        <Link to="/train" className="btn btn-primary mt-5"><Dumbbell className="h-4 w-4" /> Go to your training log</Link>
      </div>
    )
  }
  if (!state || !items) return <Spinner />

  const { points, mine, toConfirm, redemptions } = state
  const pending = toConfirm.filter((c) => c.status === 'pending')
  const myRedemptions = redemptions.filter((r) => r.uid === user.uid)
  const gymRedemptions = redemptions.filter((r) => r.uid !== user.uid && r.gymId === profile.gymId)
  const ownedBadges = new Set(myRedemptions.filter((r) => r.kind === 'badge').map((r) => r.itemId))
  const featuredUntil = Math.max(0, ...myRedemptions.filter((r) => r.kind === 'featured' && r.expiresAt > Date.now()).map((r) => r.expiresAt))
  const perks = items.filter((i) => i.kind === 'perk').sort((a, b) => (b.gymId === profile.gymId) - (a.gymId === profile.gymId) || a.cost - b.cost)
  const platform = items.filter((i) => i.kind !== 'perk')
  const nameOf = (uid) => people[uid]?.name ?? 'A teammate'
  const confirmerOf = (c) => (c.confirmerUid ? nameOf(c.confirmerUid) : gyms[c.gymId]?.name ?? 'your gym')

  const redeem = (item) => {
    if (!window.confirm(`Spend ${item.cost} points on ${item.title}?`)) return
    run(() => api.redeemReward(user.uid, item.id), (r) => (r.code ? `Your code is ${r.code}. Show it at the front desk.` : `${item.title} is yours.`))
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="kicker">Grapplr Rewards</p>
          <h1 className="display text-5xl">{points.balance} points</h1>
          <p className="text-sm text-slate-500">{points.earned} earned · {points.spent} spent · today {Math.min(points.todaySessions, RULES.dailySessions)} of {RULES.dailySessions} sessions earned</p>
        </div>
        <Link to="/train" className="btn btn-primary"><Dumbbell className="h-4 w-4" /> Log a session</Link>
      </div>

      {flash && <p className="rounded-xl bg-blue-600/10 px-4 py-3 text-sm font-semibold text-blue-600">{flash}</p>}
      {error && <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-500">{error}</p>}

      <div className="card p-5 text-sm text-slate-600">
        <p className="font-semibold text-slate-900">How you earn</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Log a session of {RULES.minMinutes}+ minutes, then ask a training partner or your gym to confirm it. Each confirmed session earns {RULES.pointsPerSession} points.</li>
          <li>Up to {RULES.dailySessions} sessions a day earn points. The same partner can earn you points once a day and {RULES.pairPerWeek} times a week.</li>
          <li>Send sessions from the last {RULES.windowDays} days. Points have no cash value and can’t be sent to other members.</li>
        </ul>
      </div>

      <Section icon={ShieldCheck} title="Confirm for your partners" right={pending.length ? <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs font-bold text-white">{pending.length}</span> : null}>
        {pending.length === 0 ? (
          <p className="text-sm text-slate-500">Nothing to confirm right now. When a partner asks you to confirm a session, it shows up here.</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {pending.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="text-sm">
                  <p className="font-semibold">{nameOf(c.uid)}{c.gymId && <span className="font-normal text-slate-500"> · at {gyms[c.gymId]?.name ?? 'your gym'}</span>}</p>
                  <p className="text-slate-500">{dateLabel(c.day)} · {c.summary.type ?? 'Training'} · {c.summary.duration ?? '?'} min</p>
                  <p className="text-xs text-slate-400">Only confirm if you trained with them.</p>
                </div>
                <div className="flex gap-2">
                  <button className="btn btn-primary px-3 py-1.5 text-sm" onClick={() => run(() => api.decideSessionPoints(user.uid, c.id, true), `Thanks. ${nameOf(c.uid)}’s session is confirmed.`)}><Check className="h-4 w-4" /> Confirm</button>
                  <button className="btn btn-ghost px-3 py-1.5 text-sm" onClick={() => run(() => api.decideSessionPoints(user.uid, c.id, false), 'Got it. That session won’t earn points.')}><X className="h-4 w-4" /> Not me</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section icon={Coins} title="Your sessions">
        {mine.length === 0 ? (
          <p className="text-sm text-slate-500">No sessions sent for points yet. Log one on <Link to="/train" className="font-semibold text-blue-500">Train</Link> and pick who confirms it.</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {[...mine].sort((a, b) => b.requestedAt - a.requestedAt).slice(0, 20).map((c) => (
              <li key={c.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                <div>
                  <p className="font-semibold">{dateLabel(c.day)} · {c.summary.type ?? 'Training'} · {c.summary.duration ?? '?'} min</p>
                  <p className="text-slate-500">{STATUS_LABEL[c.status]} · {confirmerOf(c)}</p>
                  {c.note && <p className="text-xs text-slate-400">{NOTE_LABEL[c.note] ?? c.note}</p>}
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${c.points ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>+{c.points}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section icon={Gift} title="Spend your points">
        <div className="grid gap-3 sm:grid-cols-2">
          {[...platform, ...perks].map((item) => {
            const Icon = KIND_ICON[item.kind]
            const owned = item.kind === 'badge' && ownedBadges.has(item.id)
            const soldOut = item.kind === 'perk' && item.stock != null && item.stock <= 0
            const short = points.balance < item.cost
            return (
              <div key={item.id} className="flex flex-col rounded-2xl border border-slate-200 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-blue-500">
                  <Icon className="mr-1 inline h-3 w-3" />
                  {item.kind === 'perk' ? (gyms[item.gymId]?.name ?? 'Gym perk') : item.kind === 'badge' ? 'Profile badge' : 'Discover boost'}
                </p>
                <p className="mt-1 font-semibold">{item.icon} {item.title}</p>
                {item.description && <p className="text-sm text-slate-500">{item.description}</p>}
                {item.kind === 'perk' && item.stock != null && <p className="text-xs text-slate-400">{item.stock} left</p>}
                {item.kind === 'featured' && featuredUntil > 0 && <p className="text-xs text-slate-400">You’re featured until {shortDate(featuredUntil)}. More days add on.</p>}
                <button className="btn btn-outline mt-3 self-start px-3 py-1.5 text-sm" disabled={owned || soldOut || short} onClick={() => redeem(item)}>
                  {owned ? 'Owned' : soldOut ? 'Sold out' : `${item.cost} points`}
                </button>
              </div>
            )
          })}
        </div>
        {!perks.length && <p className="mt-3 text-sm text-slate-500">No gym perks yet. Gyms that claim their Grapplr listing can offer things like a free drop-in.</p>}
        <p className="mt-3 text-xs text-slate-400">Gym perks are offered by each gym, not by Grapplr. Codes last {RULES.codeDays} days.</p>
      </Section>

      {!!myRedemptions.length && (
        <Section icon={Ticket} title="Your rewards">
          <ul className="divide-y divide-slate-200">
            {myRedemptions.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div>
                  <p className="font-semibold">{r.title}</p>
                  <p className="text-slate-500">
                    {r.kind === 'perk' ? `${gyms[r.gymId]?.name ?? 'Gym perk'} · ${r.status === 'issued' ? `use by ${shortDate(r.expiresAt)}` : r.status}` : r.kind === 'featured' ? `${shortDate(r.startsAt)} to ${shortDate(r.expiresAt)}` : 'On your profile'}
                  </p>
                </div>
                {r.code && <span className={`rounded-lg px-2.5 py-1 font-mono text-base font-bold tracking-widest ${r.status === 'issued' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400 line-through'}`}>{r.code}</span>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {staff && (
        <Section icon={Gift} title={`Perks at ${gyms[profile.gymId]?.name ?? 'your gym'}`}>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              run(() => api.useRedemption(user.uid, code), (r) => `Marked ${r.code} as used: ${r.title}.`).then((r) => r && setCode(''))
            }}
          >
            <input className="input font-mono uppercase" maxLength={8} placeholder="Member’s code" value={code} onChange={(e) => setCode(e.target.value)} />
            <button className="btn btn-primary" disabled={!code.trim()}>Mark used</button>
          </form>
          <ul className="mt-4 divide-y divide-slate-200">
            {perks.filter((p) => p.gymId === profile.gymId).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>{p.title} · {p.cost} points{p.stock != null && ` · ${p.stock} left`}</span>
                <button className="btn btn-ghost px-2 py-1 text-xs" onClick={() => run(() => api.updatePerk(user.uid, p.id, { active: false }).then(() => api.listRewardItems().then(setItems)), 'Perk hidden from members.')}>Hide</button>
              </li>
            ))}
          </ul>
          <div className="mt-4"><PerkForm onSave={(form) => run(() => api.createPerk(user.uid, profile.gymId, form).then(() => api.listRewardItems().then(setItems)), 'Perk added. Members can see it now.')} /></div>
          {!!gymRedemptions.length && (
            <>
              <p className="mt-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Recent codes</p>
              <ul className="mt-1 divide-y divide-slate-200 text-sm">
                {gymRedemptions.slice(0, 15).map((r) => (
                  <li key={r.id} className="flex justify-between py-1.5"><span>{nameOf(r.uid)} · {r.title}</span><span className="font-mono text-slate-500">{r.code} · {r.status}</span></li>
                ))}
              </ul>
            </>
          )}
        </Section>
      )}
    </div>
  )
}
