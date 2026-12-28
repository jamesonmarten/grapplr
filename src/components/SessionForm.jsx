import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Mic, MicOff, Minus, Plus, Trash2, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import Chip from './Chip.jsx'
import api from '../lib/api.js'
import { BELTS, POSITIONS, RESULTS, SESSION_TYPES, SUBMISSIONS } from '../lib/constants.js'
import { parseVoice } from '../lib/training.js'
import { isRewardsOff } from '../lib/rewards.js'
import { ConfirmerSelect, confirmOptions, parseConfirmer } from './EarnPoints.jsx'

const today = () => new Date().toISOString().slice(0, 10)
const EMPTY_ROUND = { partnerUid: '', partnerName: '', partnerBelt: '', result: 'draw', submission: '', takedowns: 0, sweeps: 0, passes: 0, wonAt: [], struggledAt: [] }

const SpeechRecognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

function Counter({ label, value, onChange }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-slate-200 px-2 py-1">
      <span className="text-xs text-slate-500">{label}</span>
      <div className="flex items-center gap-1">
        <button type="button" className="grid h-6 w-6 place-items-center rounded bg-slate-100" onClick={() => onChange(Math.max(0, value - 1))} aria-label={`Fewer ${label}`}><Minus className="h-3 w-3" /></button>
        <span className="w-5 text-center text-sm font-bold">{value}</span>
        <button type="button" className="grid h-6 w-6 place-items-center rounded bg-slate-100" onClick={() => onChange(value + 1)} aria-label={`More ${label}`}><Plus className="h-3 w-3" /></button>
      </div>
    </div>
  )
}

function RoundEditor({ round, index, partners, onChange, onRemove }) {
  const set = (k, v) => onChange({ ...round, [k]: v })
  const toggle = (k, p) => set(k, round[k].includes(p) ? round[k].filter((x) => x !== p) : [...round[k], p])
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="font-display text-xl">Round {index + 1}</p>
        <button type="button" onClick={onRemove} className="text-slate-400 hover:text-red-500" aria-label="Remove round"><Trash2 className="h-4 w-4" /></button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input
          className="input col-span-2"
          list="partner-list"
          placeholder="Partner (name or pick from your crew)"
          value={round.partnerName}
          onChange={(e) => {
            const match = partners.find((p) => p.name === e.target.value)
            onChange({ ...round, partnerName: e.target.value, partnerUid: match?.uid ?? '', partnerBelt: match?.belt ?? round.partnerBelt })
          }}
        />
        <select className="input" value={round.partnerBelt} onChange={(e) => set('partnerBelt', e.target.value)} aria-label="Partner belt">
          <option value="">Partner belt</option>
          {BELTS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
        </select>
        <select className="input" value={round.result} onChange={(e) => set('result', e.target.value)} aria-label="Result">
          {RESULTS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
        {round.result !== 'draw' && (
          <select className="input col-span-2" value={round.submission} onChange={(e) => set('submission', e.target.value)} aria-label="Submission">
            <option value="">Which submission?</option>
            {SUBMISSIONS.map((s) => <option key={s}>{s}</option>)}
          </select>
        )}
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <Counter label="Takedowns" value={round.takedowns} onChange={(v) => set('takedowns', v)} />
        <Counter label="Sweeps" value={round.sweeps} onChange={(v) => set('sweeps', v)} />
        <Counter label="Passes" value={round.passes} onChange={(v) => set('passes', v)} />
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer text-xs font-semibold text-blue-500">Positions (powers your attack/defense scores)</summary>
        <p className="mt-2 text-xs text-slate-500">Where you were winning</p>
        <div className="mt-1 flex flex-wrap gap-1">{POSITIONS.map((p) => <Chip key={p} active={round.wonAt.includes(p)} onClick={() => toggle('wonAt', p)}>{p}</Chip>)}</div>
        <p className="mt-2 text-xs text-slate-500">Where you struggled</p>
        <div className="mt-1 flex flex-wrap gap-1">{POSITIONS.map((p) => <Chip key={p} active={round.struggledAt.includes(p)} onClick={() => toggle('struggledAt', p)}>{p}</Chip>)}</div>
      </details>
    </div>
  )
}

export default function SessionForm({ initial, partners, onClose, onSaved, startWithVoice = false, rewardsOn = false, gymName = '' }) {
  const { user, profile } = useAuth()
  const [form, setForm] = useState(() => ({
    date: today(),
    type: 'Class',
    gi: 'Gi',
    duration: 60,
    intensity: 6,
    gymName: '',
    techniques: '',
    notes: '',
    rounds: [],
    share: true,
    ...initial,
  }))
  const [listening, setListening] = useState(false)
  const [heard, setHeard] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmer, setConfirmer] = useState(null)
  const recognizer = useRef(null)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const partnerOptions = useMemo(() => partners.filter((p) => p.name), [partners])
  const earnOptions = useMemo(() => confirmOptions({ ...form, gymId: form.gymId ?? profile.gymId ?? '' }, partnerOptions, gymName), [form, partnerOptions, gymName, profile.gymId])
  const earnWith = confirmer ?? earnOptions[0]?.value ?? ''

  function applyVoice(text) {
    const parsed = parseVoice(text)
    setForm((f) => ({
      ...f,
      ...Object.fromEntries(Object.entries(parsed).filter(([k, v]) => k !== 'rounds' && k !== 'notes' && v != null)),
      notes: [f.notes, parsed.notes].filter(Boolean).join('\n'),
      rounds: parsed.rounds.length ? parsed.rounds.map((r) => ({ ...EMPTY_ROUND, ...r })) : f.rounds,
    }))
  }

  function toggleVoice() {
    if (!SpeechRecognition) return
    if (listening) {
      recognizer.current?.stop()
      return
    }
    const r = new SpeechRecognition()
    r.lang = 'en-US'
    r.interimResults = true
    r.continuous = true
    let finalText = ''
    r.onresult = (e) => {
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript + ' '
        else interim += e.results[i][0].transcript
      }
      setHeard(finalText + interim)
    }
    r.onend = () => {
      setListening(false)
      if (finalText.trim()) applyVoice(finalText.trim())
    }
    r.onerror = () => setListening(false)
    recognizer.current = r
    r.start()
    setListening(true)
  }

  useEffect(() => {
    if (startWithVoice) toggleVoice()
    return () => recognizer.current?.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    const { share, ...data } = form
    const session = await api.saveSession(user.uid, {
      ...data,
      duration: Math.max(0, Math.min(600, Number(data.duration) || 0)),
      intensity: Number(data.intensity),
      techniques: typeof data.techniques === 'string' ? data.techniques.split(',').map((t) => t.trim()).filter(Boolean) : data.techniques,
      gymId: data.gymId ?? profile.gymId ?? '',
    })
    if (share && !initial?.id) {
      const subs = session.rounds.filter((r) => r.result === 'win' && r.submission).map((r) => r.submission)
      await api
        .createPost(user.uid, {
          text: session.notes?.split('\n')[0]?.slice(0, 280) || `${session.type} done. ${session.rounds.length ? `${session.rounds.length} rounds.` : ''} Oss.`,
          recap: { type: session.type, duration: session.duration, rounds: session.rounds.length, intensity: session.intensity, subs: [...new Set(subs)] },
        })
        .catch((err) => alert(`Session saved, but it wasn’t shared: ${err.message}`))
    }
    if (rewardsOn && !initial?.id && parseConfirmer(earnWith)) {
      session.rewardClaim = await api.requestSessionPoints(user.uid, session.id, parseConfirmer(earnWith)).catch((err) => {
        if (!isRewardsOff(err)) alert(`Session saved, but points weren’t requested: ${err.message}`)
        return null
      })
    }
    onSaved(session)
  }

  return (
    <motion.div className="fixed inset-0 z-[1000] grid place-items-end bg-black/70 backdrop-blur-sm sm:place-items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose}>
      <motion.form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-slate-200 bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-3xl"
        initial={{ y: 40 }}
        animate={{ y: 0 }}
      >
        <datalist id="partner-list">{partnerOptions.map((p) => <option key={p.uid} value={p.name} />)}</datalist>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="kicker">Training log</p>
            <h2 className="display text-4xl">{initial?.id ? 'Edit session' : 'Log a session'}</h2>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost px-2" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>

        {SpeechRecognition && (
          <button type="button" onClick={toggleVoice} className={`mt-3 flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${listening ? 'border-red-500 bg-red-500/10' : 'border-slate-200 hover:border-blue-500'}`}>
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${listening ? 'animate-pulse bg-red-500' : 'bg-blue-600'} text-white`}>
              {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </span>
            <span className="min-w-0 text-sm">
              <span className="block font-semibold">{listening ? 'Listening… tap to finish' : 'Log it by voice'}</span>
              <span className="block truncate text-slate-500">{heard || '“90 minute open mat, 6 rounds, hit 2 armbars, got caught in a triangle”'}</span>
            </span>
          </button>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="text-xs text-slate-500">Date<input type="date" className="input mt-1" value={form.date} max={today()} onChange={(e) => set('date', e.target.value)} /></label>
          <label className="text-xs text-slate-500">Minutes<input type="number" min={0} max={600} className="input mt-1" value={form.duration} onChange={(e) => set('duration', e.target.value)} /></label>
          <div className="col-span-2 flex flex-wrap gap-1.5">{SESSION_TYPES.map((t) => <Chip key={t} active={form.type === t} onClick={() => set('type', t)}>{t}</Chip>)}</div>
          <div className="col-span-2 flex gap-1.5">{['Gi', 'No-Gi', 'Both'].map((g) => <Chip key={g} active={form.gi === g} onClick={() => set('gi', g)}>{g}</Chip>)}</div>
          <label className="col-span-2 text-xs text-slate-500">
            Intensity · <span className="font-bold text-slate-900">{form.intensity}/10</span>
            <input type="range" min={1} max={10} value={form.intensity} onChange={(e) => set('intensity', +e.target.value)} className="mt-2 w-full accent-blue-600" />
          </label>
          <input className="input col-span-2" placeholder="Techniques drilled (comma separated)" value={Array.isArray(form.techniques) ? form.techniques.join(', ') : form.techniques} onChange={(e) => set('techniques', e.target.value)} />
        </div>

        <div className="mt-4 space-y-3">
          {form.rounds.map((r, i) => (
            <RoundEditor
              key={i}
              round={r}
              index={i}
              partners={partnerOptions}
              onChange={(next) => set('rounds', form.rounds.map((x, k) => (k === i ? next : x)))}
              onRemove={() => set('rounds', form.rounds.filter((_, k) => k !== i))}
            />
          ))}
          <button type="button" className="btn btn-outline w-full" onClick={() => set('rounds', [...form.rounds, { ...EMPTY_ROUND }])}>
            <Plus className="h-4 w-4" /> Add a round
          </button>
        </div>

        <textarea className="input mt-4 resize-none" rows={3} maxLength={2000} placeholder="Notes — what worked, what didn’t, what to drill next" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        {rewardsOn && !initial?.id && (
          <div className="mt-4 rounded-2xl border border-slate-200 p-3"><ConfirmerSelect options={earnOptions} value={earnWith} onChange={setConfirmer} /></div>
        )}
        {!initial?.id && (
          <label className="mt-3 flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={form.share} onChange={(e) => set('share', e.target.checked)} />
            Share a recap with the community feed
          </label>
        )}
        <button type="submit" className="btn btn-primary mt-4 w-full py-3 text-base" disabled={saving}>{saving ? 'Saving…' : 'Save session'}</button>
      </motion.form>
    </motion.div>
  )
}
