import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Send, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import api from '../lib/api.js'
import { webUrl } from '../lib/links.js'

export default function RequestTrainModal({ place, onClose }) {
  const { user, profile } = useAuth()
  const [when, setWhen] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const hostUid = place.hostUid ?? place.ownerUid ?? ''

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.requestTraining(user.uid, {
        placeId: place.id,
        placeName: place.name,
        placeKind: place.kind,
        hostUid,
        fromName: profile.name,
        when: when ? new Date(when).toISOString() : '',
        note: note.trim(),
      })
      setSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.div className="fixed inset-0 z-[1000] grid place-items-end bg-black/70 backdrop-blur-sm sm:place-items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose}>
      <motion.div className="w-full max-w-md rounded-t-3xl border border-slate-200 bg-surface p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:rounded-3xl" initial={{ y: 40 }} animate={{ y: 0 }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="kicker">Request to train</p>
            <h2 className="display mt-1 text-3xl">{place.name}</h2>
          </div>
          <button onClick={onClose} className="btn btn-ghost px-2" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>

        {sent ? (
          <div className="mt-4 space-y-3">
            <p className="flex items-center gap-2 font-semibold text-blue-500"><Check className="h-5 w-5" /> Request sent</p>
            {hostUid ? (
              <p className="text-sm text-slate-500">The host gets notified right away. Track it under <strong>Me → Training requests</strong>.</p>
            ) : (
              <p className="text-sm text-slate-500">
                This gym hasn’t claimed its Grapplr page yet, so we’ve saved your request and will pass it on once they do. In the meantime, reach out directly
                {place.phone ? <> at <a className="font-semibold text-blue-500" href={`tel:${place.phone.replace(/[^\d+]/g, '')}`}>{place.phone}</a></> : place.website ? <> through <a className="font-semibold text-blue-500" href={webUrl(place.website)} target="_blank" rel="noopener noreferrer">their website</a></> : ''}.
              </p>
            )}
            <button className="btn btn-primary w-full" onClick={onClose}>Done</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-3">
            <div>
              <label className="label" htmlFor="when">When would you like to train?</label>
              <input id="when" type="datetime-local" className="input" value={when} onChange={(e) => setWhen(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="note">Intro</label>
              <textarea id="note" rows={3} maxLength={500} className="input resize-none" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Belt, where you train, what you’re looking for. Visitors who introduce themselves get the warmest welcome." />
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <button type="submit" className="btn btn-primary w-full py-3" disabled={busy}>
              <Send className="h-4 w-4" /> {busy ? 'Sending…' : 'Send request'}
            </button>
          </form>
        )}
      </motion.div>
    </motion.div>
  )
}
