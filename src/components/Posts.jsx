import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Clock, Flag, Flame, MessageCircle, Send, Swords, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar from './Avatar.jsx'
import api from '../lib/api.js'

function ago(t) {
  const m = Math.round((Date.now() - t) / 60000)
  if (m < 60) return `${Math.max(m, 1)}m`
  if (m < 1440) return `${Math.round(m / 60)}h`
  return `${Math.round(m / 1440)}d`
}

function Recap({ r }) {
  return (
    <div className="slash-bg mt-3 grid grid-cols-4 overflow-hidden rounded-xl border border-blue-500/30 bg-blue-600/10 text-center">
      {[
        [r.type, 'Session'],
        [`${r.duration}m`, 'Mat time'],
        [r.rounds, 'Rounds'],
        [`${r.intensity}/10`, 'Intensity'],
      ].map(([v, l]) => (
        <div key={l} className="px-1 py-2.5">
          <p className="font-display text-xl leading-none text-white">{v}</p>
          <p className="mt-0.5 text-[9px] font-bold uppercase tracking-widest text-blue-300">{l}</p>
        </div>
      ))}
      {!!r.subs?.length && (
        <p className="col-span-4 flex items-center justify-center gap-1 border-t border-blue-500/20 py-1.5 text-xs font-semibold text-white">
          <Swords className="h-3.5 w-3.5 text-blue-400" /> Finished with {r.subs.join(', ')}
        </p>
      )}
    </div>
  )
}

async function reportContent(me, kind, id, text) {
  const details = window.prompt(`Report this ${kind}? Tell us what's wrong (optional). Our team reviews reports within 24 hours.`)
  if (details === null) return
  await api.report(me, `${kind}:${id}`, `Objectionable ${kind}`, `${details.trim()}\n---\n${text}`.slice(0, 1000))
  alert('Thanks. We’ll review this within 24 hours. You can also block this athlete from their profile.')
}

function PostCard({ post, author, people, me, blocked }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const comments = (post.comments ?? []).filter((c) => !blocked?.has(c.uid))
  const reacted = !!post.reactions?.[me]
  const count = Object.keys(post.reactions ?? {}).length

  async function comment(e) {
    e.preventDefault()
    const body = text.trim()
    if (!body) return
    try {
      await api.addComment(post.id, me, body.slice(0, 500))
      setText('')
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <motion.li layout className="card p-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex items-start gap-3">
        <Link to={author?.uid === me ? '/me' : `/athletes/${post.uid}`}><Avatar name={author?.name} photo={author?.photo} /></Link>
        <div className="min-w-0 flex-1">
          <p className="text-sm">
            <Link to={author?.uid === me ? '/me' : `/athletes/${post.uid}`} className="font-semibold text-slate-900">{author?.name ?? 'Athlete'}</Link>
            <span className="text-slate-400"> · {ago(post.at)}</span>
          </p>
          <p className="mt-1 whitespace-pre-wrap text-slate-700">{post.text}</p>
          {post.recap && <Recap r={post.recap} />}
          <div className="mt-3 flex items-center gap-4 text-sm">
            <button onClick={() => api.toggleReaction(post.id, me, !reacted)} className={`inline-flex items-center gap-1.5 font-semibold transition ${reacted ? 'text-blue-500' : 'text-slate-500 hover:text-white'}`}>
              <motion.span key={String(reacted)} initial={{ scale: 0.5 }} animate={{ scale: 1 }}>🤙</motion.span> Oss{count ? ` · ${count}` : ''}
            </button>
            <button onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1.5 font-semibold text-slate-500 hover:text-white">
              <MessageCircle className="h-4 w-4" /> {comments.length || ''} Comment
            </button>
            {post.uid === me ? (
              <button onClick={() => window.confirm('Delete this post?') && api.deletePost(post.id, me)} className="ml-auto text-slate-400 hover:text-red-500" aria-label="Delete post">
                <Trash2 className="h-4 w-4" />
              </button>
            ) : (
              <button onClick={() => reportContent(me, 'post', post.id, post.text)} className="ml-auto text-slate-400 hover:text-red-500" aria-label="Report post">
                <Flag className="h-4 w-4" />
              </button>
            )}
          </div>
          <AnimatePresence>
            {(open || comments.length > 0) && (
              <motion.div className="mt-3 space-y-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {(open ? comments : comments.slice(-2)).map((c) => {
                  const who = people[c.uid]
                  return (
                    <div key={c.id} className="flex items-start gap-2">
                      <Avatar name={who?.name} photo={who?.photo} size="sm" />
                      <p className="rounded-2xl bg-slate-100 px-3 py-1.5 text-sm"><span className="font-semibold">{who?.name ?? 'Athlete'}</span> <span className="text-slate-600">{c.text}</span></p>
                      {c.uid !== me && (
                        <button onClick={() => reportContent(me, 'comment', c.id, c.text)} className="mt-1.5 shrink-0 text-slate-400 hover:text-red-500" aria-label="Report comment">
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )
                })}
                {open && (
                  <form onSubmit={comment} className="flex gap-2">
                    <input className="input py-1.5" placeholder="Add a comment…" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} autoFocus />
                    <button className="btn btn-primary px-3 py-1.5" disabled={!text.trim()} aria-label="Post comment"><Send className="h-4 w-4" /></button>
                  </form>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.li>
  )
}

export default function Posts({ people, limit = 20 }) {
  const { user, profile, blocked } = useAuth()
  const [posts, setPosts] = useState(null)
  const [text, setText] = useState('')
  const [posting, setPosting] = useState(false)
  const byId = useMemo(() => ({ ...people, [user.uid]: profile }), [people, user.uid, profile])

  useEffect(() => api.subscribePosts(setPosts), [])

  async function submit(e) {
    e.preventDefault()
    const body = text.trim()
    if (!body) return
    setPosting(true)
    try {
      await api.createPost(user.uid, { text: body.slice(0, 1000), recap: null })
      setText('')
    } catch (err) {
      alert(err.message)
    }
    setPosting(false)
  }

  const visible = (posts ?? []).filter((p) => !blocked.has(p.uid)).slice(0, limit)

  return (
    <div className="space-y-3">
      <form onSubmit={submit} className="card flex gap-3 p-4">
        <Avatar name={profile.name} photo={profile.photo} />
        <div className="flex-1">
          <textarea className="input resize-none" rows={2} maxLength={1000} placeholder="How was training? Share a win, ask for partners, call out an open mat…" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="mt-2 flex items-center justify-between">
            <Link to="/train" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-500"><Flame className="h-3.5 w-3.5" /> Log a session to post a recap</Link>
            <button className="btn btn-primary px-4 py-2" disabled={posting || !text.trim()}>Post</button>
          </div>
        </div>
      </form>
      {posts == null ? (
        <p className="card p-6 text-center text-sm text-slate-500"><Clock className="mx-auto mb-2 h-5 w-5" /> Loading the feed…</p>
      ) : (
        <ul className="space-y-3">
          {visible.map((p) => <PostCard key={p.id} post={p} author={byId[p.uid]} people={byId} me={user.uid} blocked={blocked} />)}
        </ul>
      )}
    </div>
  )
}
