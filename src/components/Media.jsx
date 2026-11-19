import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useInView } from 'framer-motion'
import { Clock, X } from 'lucide-react'
import { ARTICLES, QUOTES } from '../lib/content.js'

export function CountUp({ to, suffix = '' }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (!inView) return
    const controls = animate(0, to, { duration: 1.6, ease: 'easeOut', onUpdate: (v) => setValue(Math.round(v)) })
    return () => controls.stop()
  }, [inView, to])
  return (
    <span ref={ref}>
      {value.toLocaleString()}
      {suffix}
    </span>
  )
}

export function QuoteMarquee({ className = '' }) {
  const items = [...QUOTES, ...QUOTES]
  return (
    <div className={`relative flex overflow-hidden border-y border-blue-500/30 bg-blue-600 py-3 ${className}`}>
      <div className="flex shrink-0 animate-marquee gap-10 whitespace-nowrap pr-10">
        {items.map((q, i) => (
          <span key={i} className="display flex items-center gap-10 text-2xl text-white">
            {q}
            <span className="text-blue-300">✦</span>
          </span>
        ))}
      </div>
    </div>
  )
}

function ArticleModal({ article, onClose }) {
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-end bg-black/80 backdrop-blur sm:place-items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.article
        className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-slate-200 bg-surface sm:rounded-3xl"
        initial={{ y: 60 }}
        animate={{ y: 0 }}
        exit={{ y: 60 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-56">
          <img src={article.image} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-linear-to-t from-[#0d1422] to-transparent" />
          <button onClick={onClose} className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-white" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
          <div className="absolute bottom-0 p-6">
            <p className="kicker">{article.tag}</p>
            <h2 className="display mt-1 text-4xl text-white">{article.title}</h2>
          </div>
        </div>
        <ol className="space-y-4 p-6 pb-10">
          {article.body.map((line, i) => (
            <li key={i} className="flex gap-4 text-slate-600">
              <span className="font-display text-2xl leading-none text-blue-500">{String(i + 1).padStart(2, '0')}</span>
              <span className="leading-relaxed">{line}</span>
            </li>
          ))}
        </ol>
      </motion.article>
    </motion.div>
  )
}

export function JournalGrid({ limit = ARTICLES.length }) {
  const [open, setOpen] = useState(null)
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ARTICLES.slice(0, limit).map((a, i) => (
          <motion.button
            key={a.id}
            onClick={() => setOpen(a)}
            className="group relative h-72 overflow-hidden rounded-2xl border border-slate-200 text-left"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
          >
            <img src={a.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover grayscale transition duration-500 group-hover:scale-110 group-hover:grayscale-0" />
            <div className="absolute inset-0 bg-linear-to-t from-black via-black/60 to-blue-900/20" />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <span className="rounded bg-blue-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-white">{a.tag}</span>
              <h3 className="display mt-2 text-3xl text-white">{a.title}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-white/75">{a.blurb}</p>
              <p className="mt-2 flex items-center gap-1 text-xs text-white/60"><Clock className="h-3.5 w-3.5" /> {a.minutes} min read</p>
            </div>
          </motion.button>
        ))}
      </div>
      <AnimatePresence>{open && <ArticleModal article={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </>
  )
}
