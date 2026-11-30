import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { ArrowRight, Brain, Building2, CalendarDays, Check, Flame, GraduationCap, Handshake, Map as MapIcon, MessagesSquare, Mic, Play, Share2, Shuffle, ShieldCheck, Smartphone, Star, Target, Trophy, Users } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Logo from '../components/Logo.jsx'
import PersonCard from '../components/PersonCard.jsx'
import BeltBadge from '../components/BeltBadge.jsx'
import { CountUp, JournalGrid, QuoteMarquee } from '../components/Media.jsx'
import { QUOTES } from '../lib/content.js'
import { DISCIPLINES, beltById } from '../lib/constants.js'
import { SEED_GYMS, SEED_PROFILES } from '../lib/seed.js'
import gymStats from '../data/gyms-stats.json'
import { LEARN_DISCIPLINES, TECHNIQUES, learnPath, ytThumb } from '../lib/techniques.js'

const gymOf = (p) => SEED_GYMS.find((g) => g.id === p.gymId)
const FIGHTERS = SEED_PROFILES.filter((p) => p.photo)

const FEATURES = [
  { icon: Handshake, title: 'Swipe for partners', body: 'Match by belt, weight, discipline, and schedule. Swipe right to roll — when it’s mutual, it’s on.' },
  { icon: Mic, title: 'Log rolls by voice', body: 'Say “90-minute open mat, 6 rounds, hit 2 armbars” and it’s logged. Time, intensity, partners, subs, takedowns, sweeps.' },
  { icon: Brain, title: 'AI coach', body: 'Spots your leaks from real data — what you get caught in, where you get passed — and tells you exactly what to drill.' },
  { icon: Target, title: 'Opponent analytics', body: 'Record vs. every partner and belt level, attack/defense scores by position, finish rate, mat-time heatmap.' },
  { icon: Share2, title: 'Shareable recaps', body: 'One tap turns a session into a fight-poster recap for your story — or posts it to the community feed.' },
  { icon: MessagesSquare, title: 'Community feed', body: 'Post wins, call out open mats, comment, and give an “Oss” to your teammates’ progress.' },
  { icon: MapIcon, title: 'Live gym map', body: 'Thousands of real gyms with contact info, community training spots, and a request-to-train flow when you travel.' },
  { icon: Trophy, title: 'Real tournaments', body: 'Live calendar of upcoming tournaments and fight nights near you, with registration links.' },
  { icon: Building2, title: 'Gym tools', body: 'Free gym pages with class schedules, daily check-ins, roster, pricing, coaches, and events.' },
  { icon: Users, title: 'Build your crew', body: 'Matches and teammates in one place. Message, plan rounds, and hold each other accountable.' },
  { icon: Star, title: 'Rate & vouch', body: 'Members rate coaches, coaches vouch for students. Reputation earned on the mats follows you everywhere.' },
  { icon: ShieldCheck, title: 'Respect the mats', body: 'Approximate location only, one-tap report and block, zero tolerance for disrespect.' },
]

const STEPS = [
  ['Build your fighter card', 'Belt, weight, disciplines, record, and the kind of rounds you want.'],
  ['Swipe & match', 'Find partners your size and level nearby — or a coach who fits your game.'],
  ['Get on the mats', 'Message your match, hit an open mat, and bring your crew next time.'],
]

const FAQS = [
  {
    question: 'How can I find jiu-jitsu or MMA training partners near me?',
    answer: 'Create a free Grapplr account and build an athlete profile with your location, experience, weight, and training interests. Discover other athletes and connect to arrange training.',
  },
  {
    question: 'Can Grapplr help me find BJJ or MMA gyms?',
    answer: 'Yes. Grapplr lists martial arts gyms across the United States, including jiu-jitsu, Brazilian jiu-jitsu (BJJ), mixed martial arts (MMA), Muay Thai, boxing, wrestling, and judo. Check with each gym to confirm current classes and schedules.',
  },
  {
    question: 'Can I find BJJ lessons or MMA lessons on Grapplr?',
    answer: 'Grapplr helps athletes discover coaches and martial arts gyms. Lesson availability, schedules, and prices are set by each coach or gym, so contact them directly for details.',
  },
  {
    question: 'Is it free to join Grapplr?',
    answer: 'Grapplr is free for athletes, and gyms can claim and keep a free page. Featured Gym is an optional $4.99/month upgrade for priority placement in nearby gym results.',
  },
  {
    question: 'Does Grapplr only serve Central Florida?',
    answer: 'Grapplr gym listings cover all 50 states and Washington, DC. The number of active athletes and gyms varies by location.',
  },
]

const WALL_COLUMNS = [0, 1, 2, 3, 4, 5].map((c) => FIGHTERS.filter((_, i) => i % 6 === c).slice(0, 8))

function FighterWall() {
  return (
    <div className="pointer-events-none absolute inset-0 grid grid-cols-3 gap-3 opacity-25 md:grid-cols-6 [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_60%,transparent)]">
      {WALL_COLUMNS.map((col, i) => (
        <motion.div
          key={i}
          className={`flex flex-col gap-3 ${i > 2 ? 'hidden md:flex' : ''}`}
          animate={{ y: i % 2 ? ['-50%', '0%'] : ['0%', '-50%'] }}
          transition={{ duration: 60 + i * 8, repeat: Infinity, ease: 'linear' }}
        >
          {[...col, ...col].map((p, k) => (
            <img key={k} src={p.photo} alt="" className="aspect-[3/4] w-full rounded-xl object-cover grayscale" />
          ))}
        </motion.div>
      ))}
    </div>
  )
}

function TiltDeck() {
  const [i, setI] = useState(0)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [12, -12]), { stiffness: 200, damping: 20 })
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-14, 14]), { stiffness: 200, damping: 20 })
  const glareX = useTransform(x, [-0.5, 0.5], ['0%', '100%'])
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX} 30%, rgb(255 255 255 / 0.18), transparent 50%)`
  const p = FIGHTERS[i % FIGHTERS.length]
  const behind = FIGHTERS[(i + 1) % FIGHTERS.length]

  return (
    <div
      className="relative mx-auto h-[560px] w-full max-w-sm [perspective:1200px]"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        x.set((e.clientX - r.left) / r.width - 0.5)
        y.set((e.clientY - r.top) / r.height - 0.5)
      }}
      onPointerLeave={() => {
        x.set(0)
        y.set(0)
      }}
    >
      <div className="absolute inset-0 translate-x-8 translate-y-6 rotate-6 opacity-50 blur-[1px]">
        <PersonCard person={behind} gym={gymOf(behind)} />
      </div>
      <AnimatePresence mode="popLayout">
        <motion.button
          key={p.uid}
          type="button"
          onClick={() => setI((n) => n + 1)}
          className="absolute inset-0 cursor-pointer text-left"
          style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
          initial={{ x: 0, opacity: 0, scale: 0.9 }}
          animate={{ x: 0, opacity: 1, scale: 1 }}
          exit={{ x: 500, rotate: 20, opacity: 0, transition: { duration: 0.35 } }}
          aria-label="Next fighter"
        >
          <PersonCard person={p} gym={gymOf(p)} miles={3 + (i % 9)} />
          <motion.div className="pointer-events-none absolute inset-0 rounded-3xl" style={{ background: glare }} />
        </motion.button>
      </AnimatePresence>
      <p className="absolute -bottom-8 inset-x-0 text-center text-xs font-bold uppercase tracking-widest text-blue-800">Fictional athlete · Tap to see another</p>
    </div>
  )
}

function TaleOfTheTape() {
  const pool = useMemo(() => FIGHTERS.filter((p) => p.role === 'member'), [])
  const [seed, setSeed] = useState(0)
  const a = pool[(seed * 7) % pool.length]
  const b = pool[(seed * 7 + 13) % pool.length]
  const rows = [
    ['Belt', (p) => beltById(p.belt).label],
    ['Weight', (p) => p.weight],
    ['Years', (p) => p.years],
    ['Style', (p) => p.disciplines?.join(' / ')],
    ['Record', (p) => p.record || '—'],
  ]

  return (
    <section className="slash-bg relative overflow-hidden border-y border-slate-200 bg-black py-20">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgb(37_99_235/0.3),transparent_60%)]" />
      <div className="relative mx-auto max-w-5xl px-5">
        <p className="kicker text-center">Fictional matchup preview</p>
        <h2 className="display mt-2 text-center text-6xl md:text-7xl">Tale of the tape</h2>
        <p className="mx-auto mt-3 max-w-lg text-center text-slate-500">Grapplr MMA Connect pairs you with partners who make you better. Shuffle to see who might be across the mat.</p>

        <div className="mt-12 grid grid-cols-[1fr_auto_1fr] items-center gap-3 md:gap-8">
          {[a, b].map((p, side) => (
            <motion.div
              key={`${p.uid}-${side}`}
              className={`text-center ${side ? 'order-3' : 'order-1'}`}
              initial={{ opacity: 0, x: side ? 120 : -120 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false }}
              transition={{ type: 'spring', stiffness: 220, damping: 20 }}
            >
              <div className="relative mx-auto aspect-[3/4] w-full max-w-60 overflow-hidden rounded-2xl border-2 border-blue-600 shadow-2xl shadow-blue-600/30">
                <img src={p.photo} alt={p.name} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-linear-to-t from-black via-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3">
                  {p.nickname && <p className="text-xs font-bold uppercase tracking-widest text-blue-400">“{p.nickname}”</p>}
                  <p className="display text-3xl text-white md:text-4xl">{p.name}</p>
                </div>
              </div>
              <div className="mt-3 flex justify-center"><BeltBadge belt={p.belt} stripes={p.stripes} /></div>
            </motion.div>
          ))}
          <motion.div
            key={`vs-${seed}`}
            className="order-2 display text-6xl text-blue-500 drop-shadow-[0_0_24px_rgb(59_130_246)] md:text-8xl"
            initial={{ scale: 0, rotate: -30 }}
            whileInView={{ scale: [0, 1.5, 1], rotate: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
          >
            VS
          </motion.div>
        </div>

        <div className="mx-auto mt-10 max-w-2xl divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-surface/80 backdrop-blur">
          {rows.map(([label, get]) => (
            <div key={label} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3 text-sm">
              <span className="text-right font-semibold text-slate-900">{get(a)}</span>
              <span className="w-20 text-center text-[10px] font-bold uppercase tracking-widest text-blue-500">{label}</span>
              <span className="font-semibold text-slate-900">{get(b)}</span>
            </div>
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          <button className="btn btn-outline px-6 py-3" onClick={() => setSeed((s) => s + 1)}>
            <Shuffle className="h-4 w-4" /> Shuffle matchup
          </button>
        </div>
      </div>
    </section>
  )
}

function Roster() {
  const [filter, setFilter] = useState('')
  const list = FIGHTERS.filter((p) => !filter || p.disciplines?.includes(filter)).slice(0, 24)
  return (
    <section className="mx-auto max-w-6xl px-5 py-20">
      <p className="kicker">Profile preview</p>
      <h2 className="display mt-2 text-6xl">Browse sample athletes</h2>
      <p className="mt-3 max-w-xl text-slate-500">These fictional profiles show what training partner cards look like. They aren’t Grapplr members.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {['', ...DISCIPLINES].map((d) => (
          <button
            key={d || 'all'}
            onClick={() => setFilter(d)}
            className={`-skew-x-6 rounded-md px-4 py-1.5 text-sm font-bold uppercase tracking-wide transition ${filter === d ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500 hover:text-slate-900'}`}
          >
            <span className="inline-block skew-x-6">{d || 'All'}</span>
          </button>
        ))}
      </div>
      <motion.div layout className="mt-8 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
        <AnimatePresence mode="popLayout">
          {list.map((p) => (
            <motion.div
              key={p.uid}
              layout
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="group relative aspect-[3/4] overflow-hidden rounded-xl border border-slate-200"
            >
              <img src={p.photo} alt={p.name} loading="lazy" className="h-full w-full object-cover grayscale transition duration-500 group-hover:scale-110 group-hover:grayscale-0" />
              <div className="absolute inset-0 bg-linear-to-t from-black/90 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 translate-y-2 p-2 transition group-hover:translate-y-0">
                <p className="display truncate text-lg text-white">{p.name}</p>
                <p className="truncate text-[10px] font-bold uppercase tracking-wider text-blue-400 opacity-0 transition group-hover:opacity-100">
                  {beltById(p.belt).label} · {p.disciplines?.[0]}
                </p>
              </div>
              {p.role === 'instructor' && <span className="absolute left-1.5 top-1.5 rounded bg-blue-600 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">Coach</span>}
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </section>
  )
}

function SpotlightCard({ icon: Icon, title, body, index }) {
  const mx = useMotionValue(-200)
  const my = useMotionValue(-200)
  const bg = useMotionTemplate`radial-gradient(240px circle at ${mx}px ${my}px, rgb(37 99 235 / 0.25), transparent 70%)`
  return (
    <motion.div
      className="card group relative overflow-hidden p-6"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        mx.set(e.clientX - r.left)
        my.set(e.clientY - r.top)
      }}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.07 }}
    >
      <motion.div className="pointer-events-none absolute inset-0" style={{ background: bg }} />
      <span className="relative grid h-12 w-12 -skew-x-6 place-items-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/40">
        <Icon className="h-6 w-6 skew-x-6" />
      </span>
      <h3 className="display relative mt-4 text-3xl">{title}</h3>
      <p className="relative mt-1 text-sm leading-relaxed text-slate-500">{body}</p>
    </motion.div>
  )
}

function QuoteRotator() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setI((n) => n + 1), 4000)
    return () => clearTimeout(t)
  }, [i])
  return (
    <section className="relative overflow-hidden py-24" onClick={() => setI((n) => n + 1)}>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(37_99_235/0.18),transparent_65%)]" />
      <div className="relative mx-auto max-w-5xl cursor-pointer px-5 text-center">
        <Flame className="mx-auto h-10 w-10 text-blue-500" />
        <AnimatePresence mode="wait">
          <motion.p
            key={i}
            className="display mt-6 text-5xl md:text-8xl"
            initial={{ opacity: 0, y: 40, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -40, filter: 'blur(8px)' }}
            transition={{ duration: 0.45 }}
          >
            “{QUOTES[i % QUOTES.length]}”
          </motion.p>
        </AnimatePresence>
        <p className="mt-6 text-xs font-bold uppercase tracking-widest text-slate-400">Tap for more fuel</p>
      </div>
    </section>
  )
}

export default function Landing() {
  const { user } = useAuth()
  const { hash } = useLocation()
  useEffect(() => {
    if (hash === '#install') document.getElementById('install')?.scrollIntoView()
  }, [hash])
  const cta = user ? '/feed' : '/login'
  const mx = useMotionValue(50)
  const my = useMotionValue(30)
  const spotlight = useMotionTemplate`radial-gradient(600px circle at ${mx}% ${my}%, rgb(37 99 235 / 0.35), transparent 60%)`
  const stats = [
    { label: 'Gyms listed', value: gymStats.total, suffix: '+' },
    { label: 'States + DC covered', value: gymStats.states },
    { label: 'Combat sports', value: 7 },
    { label: 'Free to join', value: 100, suffix: '%' },
  ]
  const headline = ['Train', 'harder.', 'Roll', 'together.']

  return (
    <div className="min-h-dvh overflow-x-hidden bg-black text-slate-900">
      <header className="absolute inset-x-0 top-0 z-30 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5">
          <Logo />
          <div className="flex items-center gap-2">
            <Link to="/learn" className="btn btn-ghost"><GraduationCap className="h-4 w-4" /> Learn</Link>
            {!user && <Link to="/login" className="btn btn-ghost">Sign in</Link>}
            <Link to={cta} className="btn btn-primary">{user ? 'Open app' : 'Join free'}</Link>
          </div>
        </div>
      </header>

      <section
        className="relative flex min-h-dvh items-center overflow-hidden pt-24"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          mx.set(((e.clientX - r.left) / r.width) * 100)
          my.set(((e.clientY - r.top) / r.height) * 100)
        }}
      >
        <FighterWall />
        <motion.div className="pointer-events-none absolute inset-0" style={{ background: spotlight }} />
        <div className="pointer-events-none absolute inset-0 bg-linear-to-r from-black via-black/80 to-black/30" />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 px-5 pb-24 md:grid-cols-[1.1fr_1fr]">
          <div>
            <motion.span
              className="inline-flex items-center gap-2 rounded-full border border-blue-500/40 bg-blue-600/15 px-3 py-1 text-xs font-bold uppercase tracking-widest text-blue-300"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-blue-400" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-400" />
              </span>
              Live in all {gymStats.states - 1} states + DC
            </motion.span>
            <a href="#install" className="mt-4 flex w-fit flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-blue-400 bg-blue-950 px-4 py-3 text-sm text-white hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800">
              <Smartphone className="h-5 w-5 shrink-0" aria-hidden="true" />
              <strong>Install on your phone</strong>
              <span className="text-blue-800">No app store needed</span>
            </a>
            <h1 className="display mt-6 text-7xl sm:text-8xl lg:text-[8rem]">
              {headline.map((word, i) => (
                <motion.span
                  key={word}
                  className={`mr-4 inline-block ${i % 2 ? 'text-shine' : 'text-white'}`}
                  initial={{ opacity: 0, y: 80, skewY: 8 }}
                  animate={{ opacity: 1, y: 0, skewY: 0 }}
                  transition={{ delay: 0.1 + i * 0.12, type: 'spring', stiffness: 160, damping: 16 }}
                >
                  {word}
                </motion.span>
              ))}
            </h1>
            <motion.p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}>
              The grappling and MMA network built for Jiu-Jitsu athletes, fighters, coaches, and gyms. Find partners your size,
              coaches who fit your game, and a crew that shows up — every single day.
            </motion.p>
            <motion.div className="mt-8 flex flex-wrap gap-3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.85 }}>
              <Link to={cta} className="btn btn-primary group px-7 py-4 text-base">
                Find your training partner <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </Link>
              <a href="#gyms" className="btn btn-outline px-7 py-4 text-base">For gyms & coaches</a>
            </motion.div>
            <a href="/demo" className="btn btn-outline mt-4 px-5 py-3">
              Try the gym demo · No sign-in
            </a>
          </div>
          <TiltDeck />
        </div>
      </section>

      <section id="install" tabIndex={-1} aria-labelledby="install-title" className="border-y border-blue-500/30 bg-slate-50 py-12">
        <div className="mx-auto max-w-6xl px-5">
          <p className="kicker">No app store needed</p>
          <h2 id="install-title" className="display mt-2 text-5xl sm:text-6xl">Install Grapplr on your phone</h2>
          <p className="mt-3 max-w-2xl text-slate-600">Add the free Grapplr web app to your home screen. Then tap the Grapplr icon to open it. No App Store or Google Play download required.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="card p-5">
              <h3 className="text-lg font-bold">iPhone · Safari</h3>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-slate-600">
                <li>Open <strong>grapplr.org</strong> in <strong>Safari</strong>.</li>
                <li>Tap <strong>Share</strong> (the square with an up arrow), then <strong>Add to Home Screen</strong>.</li>
                <li>If you see <strong>Open as Web App</strong>, leave it on. Tap <strong>Add</strong>.</li>
              </ol>
            </div>
            <div className="card p-5">
              <h3 className="text-lg font-bold">Android · Chrome</h3>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-slate-600">
                <li>Open <strong>grapplr.org</strong> in <strong>Chrome</strong>.</li>
                <li>Tap the <strong>three-dot menu</strong>, then <strong>Add to Home screen</strong> or <strong>Install app</strong>.</li>
                <li>Tap <strong>Install</strong> or <strong>Add</strong> to confirm.</li>
              </ol>
            </div>
          </div>
          <p className="mt-4 text-sm text-slate-500">Opened Grapplr from Instagram, Facebook, or another app? Open grapplr.org directly in Safari or Chrome to see the home screen option. You can also keep using Grapplr in your browser without installing it.</p>
        </div>
      </section>

      <QuoteMarquee />

      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-6xl grid-cols-2 md:grid-cols-4">
          {stats.map((s, i) => (
            <div key={s.label} className={`px-5 py-10 text-center ${i ? 'border-l border-slate-200' : ''}`}>
              <p className="display text-6xl text-blue-500 md:text-7xl"><CountUp to={s.value} suffix={s.suffix} /></p>
              <p className="mt-1 text-xs font-bold uppercase tracking-widest text-slate-500">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <p className="kicker">How it works</p>
        <h2 className="display mt-2 text-6xl">Three rounds to your crew</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map(([title, body], i) => (
            <motion.div
              key={title}
              className="relative overflow-hidden rounded-2xl border border-slate-200 bg-surface p-6"
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
            >
              <span className="display absolute -right-2 -top-6 text-[9rem] text-blue-600/15">{String(i + 1).padStart(2, '0')}</span>
              <p className="display relative text-xl text-blue-500">Round {i + 1}</p>
              <h3 className="display relative mt-1 text-4xl">{title}</h3>
              <p className="relative mt-2 text-slate-500">{body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <TaleOfTheTape />
      <Roster />

      <section className="border-y border-slate-200 bg-slate-50 py-20">
        <div className="mx-auto max-w-6xl px-5">
          <p className="kicker">Built around the crew</p>
          <h2 className="display mt-2 text-6xl">Iron sharpens iron</h2>
          <p className="mt-3 max-w-xl text-slate-500">Jiu-jitsu and MMA are team sports disguised as individual ones. Everything in Grapplr MMA Connect is built for your training family.</p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => <SpotlightCard key={f.title} {...f} index={i} />)}
          </div>
        </div>
      </section>

      <QuoteRotator />

      <section className="mx-auto max-w-6xl px-5 pb-20" aria-labelledby="learn-title">
        <p className="kicker">Technique library</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <h2 id="learn-title" className="display text-6xl">Learn legit technique</h2>
          <Link to="/learn" className="btn btn-outline"><GraduationCap className="h-4 w-4" /> Browse all {TECHNIQUES.length} lessons</Link>
        </div>
        <p className="mt-3 max-w-2xl text-slate-500">Free lessons from world champions and respected coaches, with key details, common mistakes, a drill timer, and a quick check for every technique.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {LEARN_DISCIPLINES.map((d) => (
            <Link key={d.slug} to={learnPath(d.slug)} className="rounded-full border border-slate-200 bg-surface px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-500 hover:text-white">{d.name}</Link>
          ))}
        </div>
        <div className="-mx-5 mt-6 flex snap-x gap-3 overflow-x-auto px-5 pb-2">
          {TECHNIQUES.filter((t) => t.video.short).map((t) => (
            <Link key={t.id} to={learnPath(t.disc, t.id)} className="group relative aspect-[9/16] w-40 shrink-0 snap-start overflow-hidden rounded-2xl border border-slate-200 bg-black sm:w-48">
              <img src={ytThumb(t.video.id)} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 transition group-hover:scale-105 group-hover:opacity-100" />
              <span className="absolute inset-0 bg-linear-to-t from-black via-black/20 to-transparent" />
              <Play className="absolute right-3 top-3 h-5 w-5 fill-white text-white" />
              <span className="absolute inset-x-0 bottom-0 p-3">
                <span className="display block text-xl leading-none text-white">{t.title}</span>
                <span className="mt-1 block text-[11px] text-white/60">{t.video.coach}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <p className="kicker">Fight journal</p>
        <h2 className="display mt-2 text-6xl">Level up off the mats</h2>
        <div className="mt-8"><JournalGrid limit={3} /></div>
      </section>

      <section id="gyms" className="px-5 pb-20">
        <div className="slash-bg relative mx-auto grid max-w-6xl items-center gap-10 overflow-hidden rounded-3xl bg-linear-to-br from-blue-600 to-blue-950 p-8 md:grid-cols-2 md:p-14">
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-white/70">For gyms & coaches</p>
            <h2 className="display mt-2 text-5xl text-white md:text-6xl">Fill your mats. Grow your team.</h2>
            <p className="mt-4 text-white/80">Claim your free gym page to post your schedule and respond to drop-in requests. Want more visibility? Featured Gym is an optional $4.99/month upgrade that gives you priority in nearby gym results.</p>
            <Link to="/claim" className="btn mt-8 bg-white px-6 py-3 text-base text-blue-600 hover:bg-white/90">Claim your gym free</Link>
          </div>
          <ul className="relative space-y-3">
            {['Free gym page with roster and schedule', 'Post open mats, sparring, seminars, and comps', 'Coaches collect reviews from real students', 'Welcome drop-ins, travelers, and fighters in camp', 'Turn new members into lifelong teammates'].map((perk, i) => (
              <motion.li
                key={perk}
                className="flex items-center gap-3 rounded-2xl bg-black/25 px-4 py-3.5 text-white backdrop-blur"
                initial={{ opacity: 0, x: 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-blue-600"><Check className="h-4 w-4" /></span>
                {perk}
              </motion.li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <p className="kicker">Grapplr answers</p>
        <h2 className="display mt-2 text-5xl md:text-6xl">Training questions, answered</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {FAQS.map(({ question, answer }) => (
            <article key={question} className="card p-6">
              <h3 className="display text-2xl">{question}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{answer}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden px-5 pb-24 text-center">
        <h2 className="display text-6xl md:text-8xl">Your corner is <span className="text-shine">waiting.</span></h2>
        <p className="mx-auto mt-4 max-w-md text-slate-500">Free on the web today. iPhone and Android apps coming soon.</p>
        <Link to={cta} className="btn btn-primary mt-8 px-8 py-4 text-lg">Join Grapplr MMA Connect free <ArrowRight className="h-5 w-5" /></Link>
      </section>

      <footer className="border-t border-slate-200 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 text-sm text-slate-500 md:flex-row">
          <Logo />
          <nav className="flex gap-5">
            <a href="/martial-arts" className="hover:text-slate-900">Gym directory</a>
            <Link to="/learn" className="hover:text-slate-900">Technique library</Link>
            <Link to="/claim" className="hover:text-slate-900">For gyms</Link>
            <Link to="/terms" className="hover:text-slate-900">Terms</Link>
            <Link to="/privacy" className="hover:text-slate-900">Privacy</Link>
            <Link to="/terms#support" className="hover:text-slate-900">Support</Link>
            <Link to="/terms#credits" className="hover:text-slate-900">Photo credits</Link>
          </nav>
          <p>© {new Date().getFullYear()} Grapplr MMA Connect · grapplr.org — built on the mats in Central Florida.</p>
        </div>
      </footer>
    </div>
  )
}
