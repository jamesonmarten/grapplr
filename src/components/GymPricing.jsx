import { useEffect, useState } from 'react'
import { DollarSign, Pencil } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import api from '../lib/api.js'

const FIELDS = [
  ['dropIn', 'Drop-in', 500],
  ['monthly', 'Monthly', 2000],
  ['openMat', 'Open mat', 200],
]

const money = (v) => (v == null ? '—' : v === 0 ? 'Free' : `$${v}`)

function ago(t) {
  const d = Math.round((Date.now() - t) / 86400e3)
  return d < 1 ? 'today' : d === 1 ? 'yesterday' : d < 60 ? `${d} days ago` : `${Math.round(d / 30)} months ago`
}

export default function GymPricing({ gymId, website }) {
  const { user } = useAuth()
  const [reports, setReports] = useState(null)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ dropIn: '', monthly: '', openMat: '', note: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.listGymPrices(gymId).then(setReports).catch(() => setReports([]))
  }, [gymId])

  // Newest report wins per field, so one partial update doesn't erase older known prices.
  const latest = {}
  for (const r of [...(reports ?? [])].reverse()) for (const [k] of FIELDS) if (r[k] != null) latest[k] = { value: r[k], at: r.at }
  const known = FIELDS.some(([k]) => latest[k])

  async function submit(e) {
    e.preventDefault()
    const data = { note: form.note.trim().slice(0, 140) }
    for (const [k, , max] of FIELDS) {
      const v = form[k] === '' ? null : Math.round(Number(form[k]))
      data[k] = Number.isFinite(v) && v >= 0 && v <= max ? v : null
    }
    if (FIELDS.every(([k]) => data[k] == null)) return
    setSaving(true)
    try {
      const entry = await api.reportGymPrice(user.uid, gymId, data)
      setReports((r) => [entry, ...(r ?? [])])
      setEditing(false)
      setForm({ dropIn: '', monthly: '', openMat: '', note: '' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-slate-400"><DollarSign className="h-4 w-4" /> Pricing</h2>
        {!editing && (
          <button className="inline-flex items-center gap-1 text-xs font-semibold text-blue-500" onClick={() => setEditing(true)}>
            <Pencil className="h-3.5 w-3.5" /> {known ? 'Update' : 'Add prices'}
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {FIELDS.map(([k, label, max]) => (
              <label key={k} className="text-xs text-slate-500">
                {label}
                <input type="number" min={0} max={max} inputMode="numeric" className="input mt-1 px-2" placeholder="$" value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} />
              </label>
            ))}
          </div>
          <input className="input" maxLength={140} placeholder="Note (e.g. first class free, family discount)" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} />
          <p className="text-xs text-slate-400">Enter 0 for free. Only share prices you’ve paid or seen posted.</p>
          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary flex-1" disabled={saving}>{saving ? 'Saving…' : 'Submit'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      ) : known ? (
        <>
          <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-xl border border-slate-200 bg-slate-50 text-center">
            {FIELDS.map(([k, label]) => (
              <div key={k} className="px-2 py-3">
                <p className="font-display text-2xl leading-none">{money(latest[k]?.value)}</p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
              </div>
            ))}
          </div>
          {reports[0]?.note && <p className="mt-2 text-sm text-slate-600">“{reports[0].note}”</p>}
          <p className="mt-2 text-xs text-slate-400">
            Reported by members · last update {ago(Math.max(...FIELDS.map(([k]) => latest[k]?.at ?? 0)))} · {reports.length} report{reports.length > 1 ? 's' : ''}
          </p>
        </>
      ) : (
        <p className="text-sm text-slate-500">
          No prices reported yet. Trained here? Add what you paid to help the next visitor.
          {website && <> You can also check <a className="font-semibold text-blue-500" href={website} target="_blank" rel="noopener noreferrer">their website</a>.</>}
        </p>
      )}
    </section>
  )
}
