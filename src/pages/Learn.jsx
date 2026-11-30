import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChevronRight, Dumbbell, GraduationCap, Play, Share2, ShieldCheck, Users, XCircle } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Layout from '../components/Layout.jsx'
import Logo from '../components/Logo.jsx'
import RoundTimer from '../components/RoundTimer.jsx'
import VideoEmbed from '../components/VideoEmbed.jsx'
import { appUrl, share } from '../lib/links.js'
import { progressKey, useLearnProgress } from '../lib/learnProgress.js'
import { LEARN_DISCIPLINES, LEVELS, TECHNIQUES, discBySlug, getTechnique, learnPath, techniquesFor, ytThumb } from '../lib/techniques.js'

const SITE = 'https://grapplr.org'

function useSeo(title, description, path) {
  useEffect(() => {
    const prev = document.title
    document.title = title
    const set = (selector, attr, value) => document.querySelector(selector)?.setAttribute(attr, value)
    const prevDesc = document.querySelector('meta[name="description"]')?.getAttribute('content')
    const prevCanonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href')
    set('meta[name="description"]', 'content', description)
    set('link[rel="canonical"]', 'href', SITE + path)
    set('meta[property="og:title"]', 'content', title)
    set('meta[property="og:description"]', 'content', description)
    set('meta[property="og:url"]', 'content', SITE + path)
    return () => {
      document.title = prev
      if (prevDesc) set('meta[name="description"]', 'content', prevDesc)
      if (prevCanonical) set('link[rel="canonical"]', 'href', prevCanonical)
    }
  }, [title, description, path])
}

const DISCLAIMER =
  'Videos are created by the credited coaches and embedded with YouTube’s player, so views and credit go to them. Grapplr isn’t affiliated with these coaches. Videos supplement instruction from a qualified coach but don’t replace it. Train with supervision, use protective gear, and tap early.'

function Shell({ children }) {
  const { user, profile } = useAuth()
  // Signed-in members stay inside the app layout so the main nav is always available.
  if (user && profile?.name) {
    return (
      <Layout>
        {children}
        <p className="mt-12 border-t border-slate-200 pt-6 text-xs leading-relaxed text-slate-400">{DISCLAIMER}</p>
      </Layout>
    )
  }
  return (
    <div className="min-h-dvh bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-surface/80 pt-[env(safe-area-inset-top)] backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <Link to="/" aria-label="Grapplr home"><Logo /></Link>
          <nav className="flex items-center gap-1">
            <Link to="/learn" className="btn btn-ghost hidden sm:inline-flex"><GraduationCap className="h-4 w-4" /> Library</Link>
            <Link to={user ? '/onboarding' : '/login'} className="btn btn-primary">{user ? 'Finish profile' : 'Join free'}</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-6">{children}</main>
      <footer className="border-t border-slate-200 py-8">
        <p className="mx-auto max-w-5xl px-4 text-xs leading-relaxed text-slate-400">{DISCLAIMER}</p>
      </footer>
    </div>
  )
}

function ProgressBar({ done, total }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
      <div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
    </div>
  )
}

function LevelBadge({ level }) {
  const styles = { 1: 'bg-emerald-500/15 text-emerald-400', 2: 'bg-blue-600/20 text-blue-400', 3: 'bg-amber-500/15 text-amber-400' }
  return <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${styles[level]}`}>{LEVELS[level].label}</span>
}

function useDrillCta() {
  const { user } = useAuth()
  return user ? { to: '/discover', label: 'Find a partner to drill with' } : { to: '/login', label: 'Join free to find a drilling partner' }
}

// ── /learn ─────────────────────────────────────────────────────────────────────
function LibraryHome() {
  const { learned } = useLearnProgress()
  const cta = useDrillCta()
  const reels = TECHNIQUES.filter((t) => t.video.short)
  const doneTotal = TECHNIQUES.filter((t) => learned[progressKey(t.disc, t.id)]).length
  useSeo(
    'Martial Arts Technique Library: BJJ, Wrestling, Judo, Muay Thai, Boxing & MMA | Grapplr',
    `Learn ${TECHNIQUES.length} fundamental techniques across ${LEARN_DISCIPLINES.length} martial arts from respected coaches, with key details, common mistakes, drills, and quick checks.`,
    '/learn',
  )

  return (
    <Shell>
      <section className="slash-bg relative overflow-hidden rounded-3xl border border-slate-200 bg-linear-to-br from-blue-950 to-black p-6 sm:p-10">
        <p className="kicker">Grapplr technique library</p>
        <h1 className="display mt-2 text-5xl text-white sm:text-7xl">Learn legit technique.<br /><span className="text-shine">From real coaches.</span></h1>
        <p className="mt-4 max-w-2xl text-slate-600">
          {TECHNIQUES.length} hand-picked lessons from world champions and respected coaches across {LEARN_DISCIPLINES.length} disciplines. Watch the video, learn the
          key details, avoid common mistakes, drill it with the round timer, and check your understanding.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link to={learnPath('bjj')} className="btn btn-primary px-6 py-3">Start learning <ArrowRight className="h-4 w-4" /></Link>
          <Link to={cta.to} className="btn btn-outline px-6 py-3"><Users className="h-4 w-4" /> {cta.label}</Link>
        </div>
        {doneTotal > 0 && (
          <div className="mt-6 max-w-sm">
            <p className="mb-1 text-xs font-semibold text-slate-500">{doneTotal} of {TECHNIQUES.length} techniques learned</p>
            <ProgressBar done={doneTotal} total={TECHNIQUES.length} />
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="display text-4xl">Pick your discipline</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LEARN_DISCIPLINES.map((d, i) => {
            const list = techniquesFor(d.slug)
            const done = list.filter((t) => learned[progressKey(d.slug, t.id)]).length
            const cover = list.find((t) => !t.video.short) ?? list[0]
            return (
              <motion.div key={d.slug} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
                <Link to={learnPath(d.slug)} className="group card block overflow-hidden transition hover:border-blue-500">
                  <div className="relative h-36 overflow-hidden">
                    <img src={ytThumb(cover.video.id)} alt="" loading="lazy" className="h-full w-full object-cover grayscale transition duration-500 group-hover:scale-105 group-hover:grayscale-0" />
                    <div className="absolute inset-0 bg-linear-to-t from-[#0d1422] to-transparent" />
                    <h3 className="display absolute bottom-3 left-4 text-3xl text-white">{d.name}</h3>
                  </div>
                  <div className="p-4">
                    <p className="text-sm text-slate-500">{d.tagline}</p>
                    <div className="mt-3 flex items-center justify-between text-xs font-semibold text-slate-400">
                      <span>{list.length} lessons</span>
                      <span>{done}/{list.length} learned</span>
                    </div>
                    <div className="mt-1.5"><ProgressBar done={done} total={list.length} /></div>
                  </div>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </section>

      {reels.length > 0 && (
        <section className="mt-12">
          <p className="kicker">Quick hits</p>
          <h2 className="display mt-1 text-4xl">Technique reels</h2>
          <p className="mt-1 text-sm text-slate-500">Under a minute each. Tap in for the full lesson, drill, and quick check.</p>
          <div className="-mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
            {reels.map((t) => (
              <Link key={t.id} to={learnPath(t.disc, t.id)} className="group relative aspect-[9/16] w-40 shrink-0 snap-start overflow-hidden rounded-2xl border border-slate-200 bg-black sm:w-48">
                <img src={ytThumb(t.video.id)} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 transition group-hover:scale-105 group-hover:opacity-100" />
                <span className="absolute inset-0 bg-linear-to-t from-black via-black/20 to-transparent" />
                <Play className="absolute right-3 top-3 h-5 w-5 fill-white text-white" />
                <span className="absolute inset-x-0 bottom-0 p-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-blue-400">{discBySlug(t.disc).short}</span>
                  <span className="display block text-xl leading-none text-white">{t.title}</span>
                  <span className="mt-1 block text-[11px] text-white/60">{t.video.coach}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-12 grid gap-4 md:grid-cols-3">
        {[
          [Play, 'Watch', 'Every lesson is taught by a credited coach or champion.'],
          [Dumbbell, 'Drill', 'Built-in round timer with work and rest intervals for every technique.'],
          [GraduationCap, 'Check', 'A quick question confirms you understand the key detail.'],
        ].map(([Icon, title, text]) => (
          <div key={title} className="card p-5">
            <Icon className="h-6 w-6 text-blue-500" />
            <h3 className="display mt-2 text-2xl">{title}</h3>
            <p className="mt-1 text-sm text-slate-500">{text}</p>
          </div>
        ))}
      </section>
    </Shell>
  )
}

// ── /learn/:disc ───────────────────────────────────────────────────────────────
function DisciplinePage({ disc }) {
  const { learned } = useLearnProgress()
  const list = techniquesFor(disc.slug)
  const done = list.filter((t) => learned[progressKey(disc.slug, t.id)]).length
  const next = list.find((t) => !learned[progressKey(disc.slug, t.id)])
  useSeo(
    `Learn ${disc.name}: ${list.length} Fundamental Techniques with Video | Grapplr`,
    `${disc.tagline} Step-by-step ${disc.short} lessons with coach videos, key details, common mistakes, and drills: ${list.map((t) => t.title).slice(0, 4).join(', ')} and more.`,
    learnPath(disc.slug),
  )
  const levels = [1, 2, 3].filter((l) => list.some((t) => t.level === l))

  return (
    <Shell>
      <Link to="/learn" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-900"><ArrowLeft className="h-4 w-4" /> All disciplines</Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker">Learning path</p>
          <h1 className="display mt-1 text-5xl sm:text-6xl">{disc.name}</h1>
          <p className="mt-2 max-w-xl text-slate-500">{disc.tagline}</p>
        </div>
        {next && (
          <Link to={learnPath(disc.slug, next.id)} className="btn btn-primary">
            {done ? 'Continue' : 'Start'}: {next.title} <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      <div className="mt-5 max-w-md">
        <p className="mb-1 text-xs font-semibold text-slate-500">{done} of {list.length} learned{done === list.length && ' · Path complete. Oss!'}</p>
        <ProgressBar done={done} total={list.length} />
      </div>

      <p className="mt-5 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /> {disc.safety}
      </p>

      {levels.map((level) => (
        <section key={level} className="mt-8">
          <div className="flex items-baseline gap-3">
            <h2 className="display text-3xl">{LEVELS[level].label}</h2>
            <span className="text-xs text-slate-400">{LEVELS[level].hint}</span>
          </div>
          <ol className="mt-3 grid gap-3 sm:grid-cols-2">
            {list.filter((t) => t.level === level).map((t) => {
              const isDone = Boolean(learned[progressKey(disc.slug, t.id)])
              return (
                <li key={t.id}>
                  <Link to={learnPath(disc.slug, t.id)} className="group card flex gap-3 overflow-hidden p-3 transition hover:border-blue-500">
                    <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-black">
                      <img src={ytThumb(t.video.id)} alt="" loading="lazy" className="h-full w-full object-cover" />
                      <span className="absolute inset-0 grid place-items-center bg-black/30"><Play className="h-5 w-5 fill-white text-white" /></span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold leading-tight text-slate-900">{t.title}</h3>
                        {isDone ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" aria-label="Learned" /> : <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-blue-500" />}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">{t.why}</p>
                      <p className="mt-1 text-[11px] text-slate-400">{t.video.coach}{t.video.short && ' · Reel'}</p>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </Shell>
  )
}

function QuickCheck({ check }) {
  const [picked, setPicked] = useState(null)
  const correct = picked === check.answer
  return (
    <div>
      <p className="font-semibold text-slate-900">{check.q}</p>
      <div className="mt-3 grid gap-2">
        {check.options.map((opt, i) => {
          const state = picked === null ? '' : i === check.answer ? 'border-emerald-500 bg-emerald-500/10' : i === picked ? 'border-red-500 bg-red-500/10' : 'opacity-60'
          return (
            <button key={opt} type="button" disabled={picked !== null} onClick={() => setPicked(i)} className={`rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm text-slate-700 transition enabled:hover:border-blue-500 ${state}`}>
              {opt}
            </button>
          )
        })}
      </div>
      {picked !== null && (
        <div className={`mt-3 flex items-start gap-2 rounded-xl p-3 text-sm ${correct ? 'bg-emerald-500/10 text-emerald-300' : 'bg-red-500/10 text-red-300'}`} role="status">
          {correct ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span><strong>{correct ? 'Correct. ' : 'Not quite. '}</strong>{check.why}</span>
        </div>
      )}
      {picked !== null && !correct && (
        <button type="button" className="btn btn-ghost mt-2 px-2" onClick={() => setPicked(null)}>Try again</button>
      )}
    </div>
  )
}

// ── /learn/:disc/:tech ─────────────────────────────────────────────────────────
function TechniquePage({ disc, tech }) {
  const { user } = useAuth()
  const { learned, toggle } = useLearnProgress()
  const cta = useDrillCta()
  const key = progressKey(disc.slug, tech.id)
  const isDone = Boolean(learned[key])
  const list = techniquesFor(disc.slug)
  const idx = list.findIndex((t) => t.id === tech.id)
  const prev = list[idx - 1]
  const next = list[idx + 1]
  const path = learnPath(disc.slug, tech.id)
  useSeo(`How to Do the ${tech.title} (${disc.short}) with ${tech.video.coach} | Grapplr`, `${tech.why} Key details, common mistakes, a drill, and a quick check for the ${disc.short} ${tech.title.toLowerCase()}.`, path)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [path])

  const onShare = () =>
    share({
      title: `${tech.title} — ${disc.short} lesson`,
      text: `Learn the ${tech.title.toLowerCase()} with ${tech.video.coach} on Grapplr:`,
      url: appUrl(`${path}?utm_source=technique-share${user?.uid ? `&ref=${user.uid}` : ''}`),
    })

  return (
    <Shell>
      <nav className="flex flex-wrap items-center gap-1 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link to="/learn" className="hover:text-slate-900">Library</Link>
        <ChevronRight className="h-4 w-4" />
        <Link to={learnPath(disc.slug)} className="hover:text-slate-900">{disc.name}</Link>
      </nav>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <VideoEmbed key={tech.video.id} video={tech.video} title={tech.title} />

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <LevelBadge level={tech.level} />
              <span className="text-xs text-slate-400">Lesson {idx + 1} of {list.length}</span>
            </div>
            <h1 className="display mt-2 text-5xl">{tech.title}</h1>
            <p className="mt-2 text-slate-600">{tech.why}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => toggle(key)} className={`btn ${isDone ? 'border border-emerald-500 bg-emerald-500/15 text-emerald-300' : 'btn-primary'}`} aria-pressed={isDone}>
                {isDone ? <><CheckCircle2 className="h-4 w-4" /> Learned</> : <><Check className="h-4 w-4" /> Mark as learned</>}
              </button>
              <button type="button" onClick={onShare} className="btn btn-outline"><Share2 className="h-4 w-4" /> Share lesson</button>
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-500"><BookOpen className="h-4 w-4" /> Key details</h2>
            <ol className="mt-3 space-y-3">
              {tech.cues.map((cue, i) => (
                <li key={cue} className="flex gap-3 text-sm text-slate-600">
                  <span className="font-display text-xl leading-none text-blue-500">{String(i + 1).padStart(2, '0')}</span>
                  <span className="leading-relaxed">{cue}</span>
                </li>
              ))}
            </ol>
          </section>
          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400"><AlertTriangle className="h-4 w-4" /> Common mistakes</h2>
            <ul className="mt-3 space-y-2">
              {tech.mistakes.map((m) => (
                <li key={m} className="flex gap-2 text-sm text-slate-600"><XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400/70" /> {m}</li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <section className="card p-5">
          <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-500"><Dumbbell className="h-4 w-4" /> Drill it</h2>
          <p className="mt-2 text-sm text-slate-600">{tech.drill.text}</p>
          <p className="mt-1 text-xs text-slate-400">{tech.drill.rounds} rounds · {tech.drill.work}s on / {tech.drill.rest}s rest</p>
          <div className="mt-3"><RoundTimer rounds={tech.drill.rounds} work={tech.drill.work} rest={tech.drill.rest} /></div>
          <Link to={cta.to} className="btn btn-outline mt-3 w-full"><Users className="h-4 w-4" /> {cta.label}</Link>
        </section>
        <section className="card p-5">
          <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-500"><GraduationCap className="h-4 w-4" /> Quick check</h2>
          <div className="mt-3"><QuickCheck key={tech.id} check={tech.check} /></div>
          <p className="mt-4 flex items-start gap-2 text-xs text-slate-400"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /> {disc.safety}</p>
        </section>
      </div>

      <nav className="mt-8 grid gap-3 sm:grid-cols-2" aria-label="Lesson navigation">
        {prev ? (
          <Link to={learnPath(disc.slug, prev.id)} className="card flex items-center gap-3 p-4 transition hover:border-blue-500">
            <ArrowLeft className="h-5 w-5 text-slate-400" />
            <span><span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Previous</span><span className="font-semibold text-slate-900">{prev.title}</span></span>
          </Link>
        ) : <span className="hidden sm:block" />}
        {next ? (
          <Link to={learnPath(disc.slug, next.id)} className="card flex items-center justify-end gap-3 p-4 text-right transition hover:border-blue-500">
            <span><span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Next lesson</span><span className="font-semibold text-slate-900">{next.title}</span></span>
            <ArrowRight className="h-5 w-5 text-blue-500" />
          </Link>
        ) : (
          <Link to="/learn" className="card flex items-center justify-end gap-3 p-4 text-right transition hover:border-blue-500">
            <span><span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Path complete</span><span className="font-semibold text-slate-900">Explore another discipline</span></span>
            <ArrowRight className="h-5 w-5 text-blue-500" />
          </Link>
        )}
      </nav>
    </Shell>
  )
}

export default function Learn() {
  const { disc: discSlug, tech: techId } = useParams()
  const disc = discSlug ? discBySlug(discSlug) : null
  const tech = useMemo(() => (disc && techId ? getTechnique(disc.slug, techId) : null), [disc, techId])

  if (discSlug && !disc) return <Navigate to="/learn" replace />
  if (techId && !tech) return <Navigate to={learnPath(disc.slug)} replace />
  if (tech) return <TechniquePage disc={disc} tech={tech} />
  if (disc) return <DisciplinePage disc={disc} />
  return <LibraryHome />
}
