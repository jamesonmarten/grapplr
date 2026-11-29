import { useState } from 'react'
import { Gift, Pencil } from 'lucide-react'
import api from '../lib/api.js'

const SUGGESTIONS = ['First class free', 'Free open mat drop-in', 'First week free', '50% off first month']

// A gym's standing offer to Grapplr members — the main reason gyms and athletes both show up.
export default function MemberOffer({ gym, uid, onSaved }) {
  const isOwner = gym.ownerUid && gym.ownerUid === uid
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(gym.memberPerk ?? '')
  const [error, setError] = useState('')

  if (!gym.memberPerk && !isOwner) return null

  async function save(e) {
    e.preventDefault()
    setError('')
    try {
      const updated = await api.updateGym(uid, gym.id, { memberPerk: text.trim().slice(0, 120) })
      onSaved?.(updated.memberPerk ?? text.trim())
      setEditing(false)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section className="card border-amber-400/40 bg-amber-400/5 p-4">
      {editing ? (
        <form onSubmit={save} className="space-y-2">
          <label className="text-sm font-semibold" htmlFor="perk">Your offer to Grapplr members</label>
          <input id="perk" className="input" value={text} onChange={(e) => setText(e.target.value)} maxLength={120} placeholder="e.g. First class free" autoFocus />
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s) => (
              <button type="button" key={s} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs hover:border-amber-400" onClick={() => setText(s)}>{s}</button>
            ))}
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <div className="flex gap-2">
            <button className="btn btn-primary">Save offer</button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
          </div>
          <p className="text-xs text-slate-500">Shown on your gym page and in the public gym directory. Leave blank to remove.</p>
        </form>
      ) : (
        <div className="flex items-start gap-3">
          <Gift className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-300">Grapplr member offer</p>
            <p className="font-semibold">{gym.memberPerk || 'Add an offer to bring Grapplr athletes through your door.'}</p>
            {gym.memberPerk && !isOwner && <p className="mt-0.5 text-xs text-slate-500">Show your Grapplr profile at the front desk. Offer set by the gym.</p>}
          </div>
          {isOwner && (
            <button className="btn btn-ghost px-2 text-sm" onClick={() => setEditing(true)} aria-label="Edit member offer"><Pencil className="h-4 w-4" /></button>
          )}
        </div>
      )}
    </section>
  )
}
