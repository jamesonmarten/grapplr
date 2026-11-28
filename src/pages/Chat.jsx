import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Send } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar from '../components/Avatar.jsx'
import BeltBadge from '../components/BeltBadge.jsx'
import Spinner from '../components/Spinner.jsx'
import api, { threadIdFor } from '../lib/api.js'

const STARTERS = ['Want to drill this week?', 'Open mat this Saturday?', 'What are you working on lately?']

export default function Chat() {
  const { uid } = useParams()
  const { user, blocked } = useAuth()
  const [other, setOther] = useState(undefined)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const endRef = useRef(null)
  const threadId = threadIdFor(user.uid, uid)

  useEffect(() => {
    api.getProfile(uid).then(setOther).catch(() => setOther(null))
  }, [uid])

  useEffect(() => api.subscribeMessages(threadId, setMessages), [threadId])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send(value) {
    const body = value.trim()
    if (!body) return
    try {
      await api.sendMessage(threadId, user.uid, body)
      setText('')
    } catch (err) {
      alert(err.message)
    }
  }

  if (other === undefined) return <Spinner />
  if (!other || blocked.has(uid)) return <p className="py-20 text-center text-slate-500">This athlete isn’t available.</p>

  return (
    <div className="card mx-auto flex h-[calc(100dvh-11rem)] max-w-2xl flex-col overflow-hidden md:h-[calc(100dvh-8rem)]">
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
        <Link to="/crew" className="btn btn-ghost -ml-2 px-2" aria-label="Back to crew">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <Link to={`/athletes/${uid}`} className="flex min-w-0 items-center gap-3">
          <Avatar name={other.name} photo={other.photo} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-semibold">{other.name}</p>
            <BeltBadge belt={other.belt} stripes={other.stripes} />
          </div>
        </Link>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto bg-slate-50/60 p-4">
        {messages.length === 0 && (
          <div className="py-10 text-center">
            <p className="text-sm text-slate-500">Say hi and set up your first session.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {STARTERS.map((s) => (
                <button key={s} className="rounded-full border border-blue-200 bg-surface px-3 py-1.5 text-sm text-blue-700 hover:bg-blue-50" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => {
          const mine = m.from === user.uid
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <p
                className={`max-w-[78%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-sm ${
                  mine ? 'rounded-br-md bg-blue-600 text-white' : 'rounded-bl-md border border-slate-200 bg-surface text-slate-800'
                }`}
              >
                {m.text}
              </p>
            </div>
          )
        })}
        <div ref={endRef} />
      </div>

      <form
        className="flex gap-2 border-t border-slate-100 p-3"
        onSubmit={(e) => {
          e.preventDefault()
          send(text)
        }}
      >
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message ${other.name.split(' ')[0]}…`} maxLength={1000} />
        <button type="submit" className="btn btn-primary px-3" disabled={!text.trim()} aria-label="Send">
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  )
}
