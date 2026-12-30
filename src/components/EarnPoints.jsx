import { useState } from 'react'
import { motion } from 'framer-motion'
import { Coins, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import api from '../lib/api.js'
import { RULES, sessionProblem } from '../lib/rewards.js'

// Who can confirm a session: partners tagged in its rounds first, then crew and teammates, then the gym.
export function confirmOptions(session, partners, gymName) {
  const seen = new Set()
  const out = []
  for (const r of session?.rounds ?? []) {
    if (r.partnerUid && !seen.has(r.partnerUid)) {
      seen.add(r.partnerUid)
      out.push({ value: `u:${r.partnerUid}`, label: r.partnerName || 'Round partner' })
    }
  }
  for (const p of partners) {
    if (p.uid && p.name && !seen.has(p.uid)) {
      seen.add(p.uid)
      out.push({ value: `u:${p.uid}`, label: p.name })
    }
  }
  if (session?.gymId) out.push({ value: `g:${session.gymId}`, label: `My gym${gymName ? ` (${gymName})` : ''}` })
  return out
}

export const parseConfirmer = (value) =>
  value?.startsWith('u:') ? { partnerUid: value.slice(2) } : value?.startsWith('g:') ? { gymId: value.slice(2) } : null

export function ConfirmerSelect({ options, value, onChange }) {
  return (
    <label className="block text-xs text-slate-500">
      <span className="flex items-center gap-1 font-semibold text-slate-700"><Coins className="h-3.5 w-3.5 text-blue-500" /> Earn {RULES.pointsPerSession} points: who can confirm you trained?</span>
      <select className="input mt-1" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Don’t ask anyone now</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  )
}

export default function EarnPoints({ session, partners, gymName, onClose, onSent }) {
  const { user } = useAuth()
  const options = confirmOptions(session, partners, gymName)
  const [value, setValue] = useState(options[0]?.value ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const problem = sessionProblem(session)

  async function send() {
    setBusy(true)
    setError('')
    try {
      onSent(await api.requestSessionPoints(user.uid, session.id, parseConfirmer(value)))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <motion.div className="fixed inset-0 z-[1000] grid place-items-end bg-black/70 backdrop-blur-sm sm:place-items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose}>
      <motion.div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-t-3xl border border-slate-200 bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-3xl" initial={{ y: 40 }} animate={{ y: 0 }}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="kicker">Grapplr Rewards</p>
            <h2 className="display text-3xl">Get points for this session</h2>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost px-2" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        {problem ? (
          <p className="mt-3 text-sm text-slate-500">{problem}</p>
        ) : options.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Add a training partner to one of your rounds, connect with teammates in Discover, or set your gym on your profile so someone can confirm it.</p>
        ) : (
          <>
            <div className="mt-3"><ConfirmerSelect options={options} value={value} onChange={setValue} /></div>
            <p className="mt-2 text-xs text-slate-400">They’ll see the date, type and length of the session and tap Confirm.</p>
            {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
            <button className="btn btn-primary mt-4 w-full" disabled={!value || busy} onClick={send}>{busy ? 'Sending…' : 'Ask to confirm'}</button>
          </>
        )}
      </motion.div>
    </motion.div>
  )
}
