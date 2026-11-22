import { useEffect, useState } from 'react'
import { Check, Inbox, Send, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import api from '../lib/api.js'

const STATUS = {
  pending: 'bg-slate-100 text-slate-500',
  accepted: 'bg-blue-600 text-white',
  declined: 'bg-red-500/15 text-red-400',
}

const when = (iso) => (iso ? new Date(iso).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Flexible')

export default function TrainingRequests() {
  const { user } = useAuth()
  const [data, setData] = useState({ sent: [], received: [] })

  useEffect(() => api.subscribeRequests(user.uid, setData), [user.uid])

  const sent = [...data.sent].sort((a, b) => b.at - a.at)
  const received = [...data.received].sort((a, b) => (b.status === 'pending') - (a.status === 'pending') || b.at - a.at)

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Training requests</h2>
        <Link to="/map" className="text-sm font-semibold text-blue-500">Find a place</Link>
      </div>

      {received.length > 0 && (
        <>
          <p className="mt-4 flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-slate-400"><Inbox className="h-3.5 w-3.5" /> For your spots</p>
          <ul className="mt-2 divide-y divide-slate-200">
            {received.map((r) => (
              <li key={r.id} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm"><Link to={`/athletes/${r.from}`} className="font-semibold text-slate-900">{r.fromName || 'An athlete'}</Link> → {r.placeName}</p>
                    <p className="text-xs text-slate-500">{when(r.when)}</p>
                    {r.note && <p className="mt-1 text-sm text-slate-600">“{r.note}”</p>}
                  </div>
                  {r.status === 'pending' ? (
                    <div className="flex shrink-0 gap-1">
                      <button className="btn btn-primary px-2.5 py-1.5" onClick={() => api.respondRequest(r.id, 'accepted')} aria-label="Accept"><Check className="h-4 w-4" /></button>
                      <button className="btn btn-outline px-2.5 py-1.5" onClick={() => api.respondRequest(r.id, 'declined')} aria-label="Decline"><X className="h-4 w-4" /></button>
                    </div>
                  ) : (
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold capitalize ${STATUS[r.status]}`}>{r.status}</span>
                  )}
                </div>
                {r.status === 'accepted' && (
                  <Link to={`/crew/${r.from}`} className="mt-2 inline-block text-xs font-semibold text-blue-500">Message to share details →</Link>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="mt-4 flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-slate-400"><Send className="h-3.5 w-3.5" /> Sent</p>
      {sent.length ? (
        <ul className="mt-2 divide-y divide-slate-200">
          {sent.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{r.placeName}</p>
                <p className="text-xs text-slate-500">{when(r.when)}{!r.hostUid && ' · waiting for gym to claim page'}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold capitalize ${STATUS[r.status]}`}>{r.status}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-slate-500">Visiting somewhere new? Find a gym or training spot on the map and request to drop in.</p>
      )}
    </div>
  )
}
