import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Activity, Bot, Brain, Clock, Coins, Flame, GraduationCap, Mic, Pencil, Plus, Send, Share2, Swords, Target, Trash2, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import BeltBadge from '../components/BeltBadge.jsx'
import SessionForm from '../components/SessionForm.jsx'
import EarnPoints from '../components/EarnPoints.jsx'
import { isRewardsOff, sessionProblem, STATUS_LABEL } from '../lib/rewards.js'
import Spinner from '../components/Spinner.jsx'
import api from '../lib/api.js'
import { BELTS, POSITIONS } from '../lib/constants.js'
import { shareRecap } from '../lib/recap.js'
import { coachReply, insights, summarize } from '../lib/training.js'
import { Capacitor } from '@capacitor/core'
import { isGymDemo } from '../lib/gymDemo.js'

const API_BASE = import.meta.env.VITE_API_BASE ?? (Capacitor.isNativePlatform() || import.meta.env.DEV ? 'https://grapplr.org' : '')

function StatTile({ icon: Icon, label, value, sub }) {
  return (
    <div className="card relative overflow-hidden p-4">
      <Icon className="absolute -right-2 -top-2 h-14 w-14 text-blue-600/15" />
      <p className="display text-4xl text-blue-500">{value}</p>
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
    </div>
  )
}

function Heatmap({ days }) {
  const weeks = 18
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - (weeks - 1) * 7)
  const cells = Array.from({ length: weeks * 7 }, (_, i) => {
    const d = new Date(start)
    d.setDate(d.getDate() + i)
    const key = d.toISOString().slice(0, 10)
    return { key, mins: days[key] ?? 0, future: d > new Date() }
  })
  const shade = (m) => (m === 0 ? 'bg-slate-100' : m < 60 ? 'bg-blue-600/35' : m < 90 ? 'bg-blue-600/60' : m < 120 ? 'bg-blue-600/85' : 'bg-blue-400')
  return (
    <div className="card p-4">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Mat time · last {weeks} weeks</p>
        <p className="text-[10px] text-slate-400">less <span className="inline-block h-2 w-2 rounded-sm bg-blue-600/35" /> <span className="inline-block h-2 w-2 rounded-sm bg-blue-600/85" /> <span className="inline-block h-2 w-2 rounded-sm bg-blue-400" /> more</p>
      </div>
      <div className="grid grid-flow-col grid-rows-7 gap-1">
        {cells.map((c) => (
          <span key={c.key} title={`${c.key}: ${c.mins} min`} className={`aspect-square rounded-sm ${c.future ? 'opacity-0' : shade(c.mins)}`} />
        ))}
      </div>
    </div>
  )
}

function Bar({ label, value, max, right, color = 'bg-blue-500' }) {
  return (
    <div>
      <div className="flex justify-between text-xs"><span className="text-slate-600">{label}</span><span className="font-semibold text-slate-900">{right}</span></div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
        <motion.div className={`h-full rounded-full ${color}`} initial={{ width: 0 }} animate={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} transition={{ duration: 0.8 }} />
      </div>
    </div>
  )
}

function Analytics({ s }) {
  const beltRows = BELTS.map((b) => [b, s.byBelt[b.id]]).filter(([, r]) => r)
  const partners = Object.values(s.byPartner).sort((a, b) => b.win + b.loss + b.draw - (a.win + a.loss + a.draw)).slice(0, 8)
  const maxSub = Math.max(1, ...s.topSubsFor.map(([, v]) => v), ...s.topSubsAgainst.map(([, v]) => v))
  if (!s.rounds) return <p className="card p-6 text-center text-sm text-slate-500">Log rounds with partners and results to unlock opponent analytics, submission breakdowns, and position scores.</p>
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="card p-5">
        <h3 className="flex items-center gap-2 font-semibold"><Target className="h-4 w-4 text-blue-500" /> Position scores</h3>
        <p className="text-xs text-slate-500">Share of rounds where you won vs. struggled in each position</p>
        <div className="mt-3 space-y-2.5">
          {POSITIONS.filter((p) => s.positions[p].score != null).map((p) => (
            <Bar key={p} label={p} value={s.positions[p].score} max={100} right={`${s.positions[p].score}%`} color={s.positions[p].score >= 60 ? 'bg-blue-500' : s.positions[p].score >= 40 ? 'bg-amber-500' : 'bg-red-500'} />
          ))}
          {POSITIONS.every((p) => s.positions[p].score == null) && <p className="text-sm text-slate-500">Tag positions on your rounds to see attack/defense scores.</p>}
        </div>
      </section>

      <section className="card p-5">
        <h3 className="flex items-center gap-2 font-semibold"><Swords className="h-4 w-4 text-blue-500" /> Submissions</h3>
        <p className="text-xs text-slate-500">Finish rate {s.subRate}% · {s.record.win}W {s.record.loss}L {s.record.draw}D</p>
        <p className="mt-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Your finishes</p>
        <div className="mt-1 space-y-2">{s.topSubsFor.map(([k, v]) => <Bar key={k} label={k} value={v} max={maxSub} right={v} />)}</div>
        <p className="mt-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Caught by</p>
        <div className="mt-1 space-y-2">{s.topSubsAgainst.map(([k, v]) => <Bar key={k} label={k} value={v} max={maxSub} right={v} color="bg-red-500" />)}</div>
      </section>

      <section className="card p-5">
        <h3 className="flex items-center gap-2 font-semibold"><Trophy className="h-4 w-4 text-blue-500" /> Vs. belt levels</h3>
        <div className="mt-3 space-y-3">
          {beltRows.map(([b, r]) => {
            const total = r.win + r.loss + r.draw
            return (
              <div key={b.id} className="flex items-center gap-3">
                <BeltBadge belt={b.id} />
                <div className="flex h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <span className="bg-blue-500" style={{ width: `${(r.win / total) * 100}%` }} />
                  <span className="bg-slate-400" style={{ width: `${(r.draw / total) * 100}%` }} />
                  <span className="bg-red-500" style={{ width: `${(r.loss / total) * 100}%` }} />
                </div>
                <span className="w-16 text-right text-xs font-semibold">{r.win}-{r.loss}-{r.draw}</span>
              </div>
            )
          })}
        </div>
      </section>

      <section className="card p-5">
        <h3 className="flex items-center gap-2 font-semibold"><Activity className="h-4 w-4 text-blue-500" /> Opponent by opponent</h3>
        <ul className="mt-2 divide-y divide-slate-200">
          {partners.map((p) => (
            <li key={p.uid || p.name} className="flex items-center justify-between py-2 text-sm">
              {p.uid ? <Link to={`/athletes/${p.uid}`} className="font-semibold hover:text-blue-500">{p.name}</Link> : <span className="font-semibold">{p.name}</span>}
              <span className="text-xs text-slate-500">{p.win + p.loss + p.draw} rounds · <span className="font-bold text-blue-500">{p.win}W</span> <span className="font-bold text-red-400">{p.loss}L</span> {p.draw}D</span>
            </li>
          ))}
          {!partners.length && <li className="py-2 text-sm text-slate-500">Add partner names to your rounds.</li>}
        </ul>
        <p className="mt-3 text-xs text-slate-400">Takedowns {s.takedowns} · Sweeps {s.sweeps} · Passes {s.passes}</p>
      </section>
    </div>
  )
}

const AI_CONSENT_KEY = 'grapplr.aiCoachConsent'

function Coach({ s, profile }) {
  const tips = useMemo(() => insights(s, profile), [s, profile])
  const [messages, setMessages] = useState([{ from: 'coach', text: `Oss ${profile.name.split(' ')[0]}! Ask me about escapes, comp prep, your submission leaks, cardio — anything. I use your logged rounds to answer.` }])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [aiConsent, setAiConsent] = useState(() => isGymDemo ? 'no' : localStorage.getItem(AI_CONSENT_KEY))
  const endRef = useRef(null)
  const decideAi = (value) => {
    localStorage.setItem(AI_CONSENT_KEY, value)
    setAiConsent(value)
  }
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages])

  async function ask(e) {
    e.preventDefault()
    const question = q.trim()
    if (!question) return
    setQ('')
    setMessages((m) => [...m, { from: 'me', text: question }])
    setBusy(true)
    let reply = ''
    if (!isGymDemo && aiConsent === 'yes') try {
      const { byPartner, days, intensity, ...compact } = s
      const r = await fetch(`${API_BASE}/api/coach`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question, summary: compact, profile: { belt: profile.belt, weight: profile.weight, disciplines: profile.disciplines, years: profile.years } }),
      })
      if (r.ok) reply = (await r.json()).reply
    } catch {
      // offline or not configured: use the built-in coach
    }
    setMessages((m) => [...m, { from: 'coach', text: reply || coachReply(question, s, profile) }])
    setBusy(false)
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
      <section className="space-y-3">
        {tips.map((t, i) => (
          <motion.div key={t.title} className="card p-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <p className="text-[10px] font-bold uppercase tracking-widest text-blue-500">{t.tag}</p>
            <p className="font-semibold">{t.title}</p>
            <p className="mt-1 text-sm text-slate-600">{t.body}</p>
          </motion.div>
        ))}
      </section>
      <section className="card flex h-[480px] flex-col overflow-hidden">
        <p className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 font-semibold"><Bot className="h-4 w-4 text-blue-500" /> Ask your coach</p>
        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {messages.map((m, i) => (
            <p key={i} className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${m.from === 'me' ? 'ml-auto rounded-br-md bg-blue-600 text-white' : 'rounded-bl-md bg-slate-100 text-slate-700'}`}>{m.text}</p>
          ))}
          {busy && <p className="w-16 animate-pulse rounded-2xl bg-slate-100 px-3 py-2 text-sm">…</p>}
          <div ref={endRef} />
        </div>
        {!aiConsent && (
          <div className="border-t border-slate-200 p-3 text-xs text-slate-600">
            <p>
              <strong>Use the AI coach?</strong> Your question plus your belt, weight class, disciplines, years training, and logged-session stats are sent to
              OpenAI to write a reply. Your name, email, and location are not shared, and OpenAI doesn’t use this data to train models.{' '}
              <Link to="/privacy" className="font-semibold text-blue-500">Privacy</Link>
            </p>
            <div className="mt-2 flex gap-2">
              <button type="button" className="btn btn-primary px-3 py-1.5 text-xs" onClick={() => decideAi('yes')}>Allow AI coach</button>
              <button type="button" className="btn btn-ghost px-3 py-1.5 text-xs" onClick={() => decideAi('no')}>Use offline coach</button>
            </div>
          </div>
        )}
        {isGymDemo && <p className="border-t border-slate-200 px-3 py-1 text-[11px] text-slate-500">Demo coach · replies generated on this device</p>}
        {!isGymDemo && aiConsent && (
          <button type="button" className="border-t border-slate-200 px-3 py-1 text-left text-[11px] text-slate-400" onClick={() => decideAi(aiConsent === 'yes' ? 'no' : 'yes')}>
            {aiConsent === 'yes' ? 'AI coach on (OpenAI) · turn off' : 'Offline coach · turn on AI coach'}
          </button>
        )}
        <form onSubmit={ask} className="flex gap-2 border-t border-slate-200 p-2">
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="How do I stop getting passed?" maxLength={500} />
          <button className="btn btn-primary px-3" disabled={busy || !q.trim() || !aiConsent} aria-label="Send"><Send className="h-4 w-4" /></button>
        </form>
      </section>
    </div>
  )
}

export default function Train() {
  const { user, profile } = useAuth()
  const [sessions, setSessions] = useState(null)
  const [partners, setPartners] = useState([])
  const [tab, setTab] = useState('log')
  const [editing, setEditing] = useState(null)
  const [earning, setEarning] = useState(null)
  const [rewards, setRewards] = useState(null)
  const [gymName, setGymName] = useState('')

  useEffect(() => {
    let unsub = () => {}
    api.listRewardItems()
      .then(() => {
        unsub = api.subscribeRewards(user.uid, setRewards)
      })
      .catch((err) => !isRewardsOff(err) && console.error(err))
    return () => unsub()
  }, [user.uid])

  useEffect(() => {
    if (profile.gymId) api.getGym(profile.gymId).then((g) => setGymName(g?.name ?? '')).catch(() => {})
  }, [profile.gymId])

  useEffect(() => {
    api.listSessions(user.uid).then(setSessions).catch(() => setSessions([]))
    Promise.all([api.getMatches(user.uid), api.listProfiles()])
      .then(([matches, all]) => setPartners([...matches, ...all.filter((p) => p.gymId && p.gymId === profile.gymId && p.uid !== user.uid)]))
      .catch(() => {})
  }, [user.uid, profile.gymId])

  const s = useMemo(() => summarize(sessions ?? []), [sessions])
  if (!sessions) return <Spinner />
  const sorted = [...sessions].sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at)
  const claimFor = new Map((rewards?.mine ?? []).filter((c) => c.sessionId).map((c) => [c.sessionId, c]))

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="kicker">Training log</p>
          <h1 className="display text-5xl">Your game, tracked</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {rewards && <Link to="/rewards" className="btn btn-outline"><Coins className="h-4 w-4" /> {rewards.points.balance} points</Link>}
          <Link to="/learn" className="btn btn-outline"><GraduationCap className="h-4 w-4" /> Technique library</Link>
          <button className="btn btn-outline" onClick={() => setEditing({ voice: true })}><Mic className="h-4 w-4" /> Voice</button>
          <button className="btn btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Log session</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile icon={Flame} label="Week streak" value={s.streakWeeks} sub={`${s.weekSessions} this week`} />
        <StatTile icon={Clock} label="Mat hours (30d)" value={(s.monthMinutes / 60).toFixed(1)} sub={`${Math.round(s.minutes / 60)} all-time`} />
        <StatTile icon={Swords} label="Rounds logged" value={s.rounds} sub={`${s.record.win}W ${s.record.loss}L ${s.record.draw}D`} />
        <StatTile icon={Target} label="Finish rate" value={`${s.subRate}%`} sub={s.topSubsFor[0] ? `Best: ${s.topSubsFor[0][0]}` : 'Log rounds'} />
      </div>

      <Heatmap days={s.days} />

      <div className="flex gap-1 rounded-2xl bg-slate-100 p-1">
        {[['log', 'Sessions', Clock], ['stats', 'Analytics', Activity], ['coach', 'AI Coach', Brain]].map(([id, label, Icon]) => (
          <button key={id} onClick={() => setTab(id)} className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-semibold transition ${tab === id ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'log' && (
        sorted.length === 0 ? (
          <div className="card flex flex-col items-center p-10 text-center">
            <Mic className="h-8 w-8 text-blue-500" />
            <p className="display mt-3 text-3xl">Log your first session</p>
            <p className="mt-1 max-w-sm text-sm text-slate-500">Type it or just say it: “Open mat, 90 minutes, 6 rounds, hit two armbars, got caught in a triangle.”</p>
            <button className="btn btn-primary mt-5" onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Log session</button>
          </div>
        ) : (
          <ul className="space-y-3">
            {sorted.map((x) => {
              const wins = x.rounds?.filter((r) => r.result === 'win').length ?? 0
              const losses = x.rounds?.filter((r) => r.result === 'loss').length ?? 0
              return (
                <li key={x.id} className="card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-blue-500">{new Date(`${x.date}T12:00:00`).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} · {x.gi}</p>
                      <p className="display text-2xl">{x.type} · {x.duration} min</p>
                      <p className="text-xs text-slate-500">Intensity {x.intensity}/10 · {x.rounds?.length ?? 0} rounds · {wins}W {losses}L</p>
                    </div>
                    <div className="flex gap-1">
                      <button className="btn btn-ghost px-2" onClick={() => shareRecap(x, profile)} aria-label="Share recap"><Share2 className="h-4 w-4" /></button>
                      <button className="btn btn-ghost px-2" onClick={() => setEditing({ session: x })} aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                      <button
                        className="btn btn-ghost px-2 hover:text-red-500"
                        onClick={async () => {
                          if (!window.confirm('Delete this session?')) return
                          await api.deleteSession(user.uid, x.id)
                          setSessions((list) => list.filter((y) => y.id !== x.id))
                        }}
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {!!x.techniques?.length && <div className="mt-2 flex flex-wrap gap-1">{x.techniques.map((t) => <span key={t} className="rounded-full border border-slate-200 px-2 py-0.5 text-xs text-slate-600">{t}</span>)}</div>}
                  {x.notes && <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm text-slate-600">{x.notes}</p>}
                  {rewards && (() => {
                    const claim = claimFor.get(x.id)
                    const canAsk = !sessionProblem(x) && (!claim || ['declined', 'expired'].includes(claim.status))
                    if (!claim && !canAsk) return null
                    return (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3 text-xs">
                        <Coins className="h-4 w-4 text-blue-500" />
                        {claim && <span className="text-slate-500">{STATUS_LABEL[claim.status]}{claim.status === 'confirmed' && ` · +${claim.points} points`}</span>}
                        {canAsk && <button className="btn btn-outline px-2.5 py-1 text-xs" onClick={() => setEarning(x)}>{claim ? 'Ask someone else' : 'Get points'}</button>}
                      </div>
                    )
                  })()}
                </li>
              )
            })}
          </ul>
        )
      )}
      {tab === 'stats' && <Analytics s={s} />}
      {tab === 'coach' && <Coach s={s} profile={profile} />}

      <AnimatePresence>
        {editing && (
          <SessionForm
            initial={editing.session}
            startWithVoice={editing.voice}
            partners={partners}
            rewardsOn={!!rewards}
            gymName={gymName}
            onClose={() => setEditing(null)}
            onSaved={(session) => {
              setSessions((list) => [...list.filter((y) => y.id !== session.id), session])
              setEditing(null)
            }}
          />
        )}
        {earning && <EarnPoints session={earning} partners={partners} gymName={gymName} onClose={() => setEarning(null)} onSent={() => setEarning(null)} />}
      </AnimatePresence>
    </div>
  )
}
