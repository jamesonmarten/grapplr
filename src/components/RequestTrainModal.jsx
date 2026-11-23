import { useState } from 'react'
import { motion } from 'framer-motion'
import { AtSign, Check, Copy, Mail, MessageSquare, Phone, Send, Share2, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import api from '../lib/api.js'
import { claimUrl, instagramUrl, webUrl } from '../lib/links.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i

function InviteGym({ place, profile, when, demand }) {
  const [copied, setCopied] = useState(false)
  const url = claimUrl(place.id)
  const first = profile.name?.split(' ')[0] || 'an athlete'
  const belt = profile.belt ? ` (${profile.belt} belt)` : ''
  const day = when ? ` on ${new Date(when).toLocaleString([], { weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : ''
  const message = `Hi ${place.name}! I'm ${first}${belt} and I'd love to drop in and train${day}. I sent you a request on Grapplr MMA Connect — claim your free gym page to see it and reply: ${url}`
  const tel = place.phone?.replace(/[^\d+]/g, '')
  const ig = place.instagram?.startsWith('http') ? place.instagram : instagramUrl(place.instagram)

  async function copy() {
    await navigator.clipboard?.writeText(message)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function share() {
    if (!navigator.share) return copy()
    try {
      await navigator.share({ title: `Claim ${place.name} on Grapplr MMA Connect`, text: message })
    } catch {
      // share sheet dismissed
    }
  }

  const actions = [
    tel && { icon: MessageSquare, label: 'Text the gym', href: `sms:${tel}?&body=${encodeURIComponent(message)}`, primary: true },
    EMAIL_RE.test(place.email ?? '') && {
      icon: Mail,
      label: 'Email the gym',
      href: `mailto:${place.email}?subject=${encodeURIComponent(`Drop-in request from ${first} via Grapplr MMA Connect`)}&body=${encodeURIComponent(message)}`,
      primary: !tel,
    },
    ig && { icon: AtSign, label: 'DM on Instagram', href: ig, onClick: copy, external: true },
  ].filter(Boolean)

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-blue-500/40 bg-blue-600/10 p-4">
        <p className="font-semibold text-slate-900">
          {demand > 1 ? `${demand} athletes have asked to train here.` : 'You’re the first athlete to ask to train here.'}
        </p>
        <p className="mt-1 text-sm text-slate-500">
          {place.name} isn’t on Grapplr MMA Connect yet. Send them a quick note — when they claim their free page, your request is waiting for them.
        </p>
      </div>
      <div className="grid gap-2">
        {actions.map(({ icon: Icon, label, href, primary, onClick, external }) => (
          <a key={label} href={href} onClick={onClick} className={`btn w-full ${primary ? 'btn-primary' : 'btn-outline'}`} {...(external && { target: '_blank', rel: 'noopener noreferrer' })}>
            <Icon className="h-4 w-4" /> {label}
          </a>
        ))}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn btn-outline" onClick={copy}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Copied' : 'Copy message'}
          </button>
          <button type="button" className="btn btn-outline" onClick={share}><Share2 className="h-4 w-4" /> Share</button>
        </div>
        {tel && (
          <a className="btn btn-ghost w-full text-sm" href={`tel:${tel}`}><Phone className="h-4 w-4" /> Call {place.phone}</a>
        )}
        {!tel && !actions.length && webUrl(place.website) && (
          <a className="btn btn-ghost w-full text-sm" href={webUrl(place.website)} target="_blank" rel="noopener noreferrer">Contact them through their website</a>
        )}
      </div>
    </div>
  )
}

export default function RequestTrainModal({ place, onClose }) {
  const { user, profile } = useAuth()
  const [when, setWhen] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [demand, setDemand] = useState(0)
  const [error, setError] = useState('')
  const hostUid = place.hostUid ?? place.ownerUid ?? ''
  const unclaimedGym = place.kind === 'gym' && !hostUid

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
      if (unclaimedGym) setDemand(await api.getGymDemand(place.id).catch(() => 1))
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
            {unclaimedGym ? (
              <InviteGym place={place} profile={profile} when={when} demand={demand} />
            ) : hostUid ? (
              <p className="text-sm text-slate-500">The host gets notified right away. Track it under <strong>Me → Training requests</strong>.</p>
            ) : (
              <p className="text-sm text-slate-500">
                We’ve saved your request. In the meantime, reach out directly
                {place.phone ? <> at <a className="font-semibold text-blue-500" href={`tel:${place.phone.replace(/[^\d+]/g, '')}`}>{place.phone}</a></> : place.website ? <> through <a className="font-semibold text-blue-500" href={webUrl(place.website)} target="_blank" rel="noopener noreferrer">their website</a></> : ''}.
              </p>
            )}
            <button className={`btn w-full ${unclaimedGym ? 'btn-ghost' : 'btn-primary'}`} onClick={onClose}>Done</button>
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
