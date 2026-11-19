import { ArrowRight, Building2, CalendarDays, Check, Handshake, ShieldCheck, Star, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Logo from '../components/Logo.jsx'
import PersonCard from '../components/PersonCard.jsx'
import { SEED_GYMS, SEED_PROFILES } from '../lib/seed.js'

const FEATURES = [
  {
    icon: Handshake,
    title: 'Swipe for partners',
    body: 'Match by belt, weight, schedule, and style. Swipe right to roll — when it’s mutual, you’re partners.',
  },
  {
    icon: Users,
    title: 'Build your crew',
    body: 'Your matches and teammates live in one place. Message, plan sessions, and keep each other accountable.',
  },
  {
    icon: Building2,
    title: 'Rep your gym',
    body: 'Every academy gets a free page with its members, open mats, and events. Bring the whole team.',
  },
  {
    icon: CalendarDays,
    title: 'Show up together',
    body: 'Find open mats, seminars, and comps nearby. RSVP so your crew knows who’s rolling.',
  },
  {
    icon: Star,
    title: 'Rate & vouch',
    body: 'Members rate their coaches, coaches vouch for their students. Great teachers and great partners rise to the top.',
  },
  {
    icon: ShieldCheck,
    title: 'Safe by design',
    body: 'Approximate location only, one-tap report and block, and a zero-tolerance code of conduct. Respect the mats.',
  },
]

const GYM_PERKS = [
  'Free gym page with members and schedule',
  'Post open mats, seminars, and comps',
  'Coaches collect reviews from real students',
  'Welcome drop-ins and travelers',
  'Turn new members into lifelong teammates',
]

export default function Landing() {
  const { user } = useAuth()
  const cta = user ? '/discover' : '/login'
  const sample = SEED_PROFILES[0]
  const behind = SEED_PROFILES[1]
  const gymOf = (p) => SEED_GYMS.find((g) => g.id === p.gymId)

  return (
    <div className="min-h-dvh bg-white">
      <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5">
        <Logo />
        <div className="flex items-center gap-2">
          {!user && (
            <Link to="/login" className="btn btn-ghost">
              Sign in
            </Link>
          )}
          <Link to={cta} className="btn btn-primary">
            {user ? 'Open app' : 'Get started'}
          </Link>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-40 right-0 h-[520px] w-[520px] rounded-full bg-blue-100/70 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-8 md:grid-cols-2 md:pt-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              Now live in Longwood, Orlando & Central Florida
            </span>
            <h1 className="mt-5 text-5xl font-extrabold leading-[1.05] tracking-tight text-slate-900 md:text-6xl">
              Find your <span className="text-blue-600">training family.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-slate-600">
              Grapplr matches you with training partners who fit your belt, size, and schedule — then brings your
              whole gym along. Swipe, roll, and show up to open mats together.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={cta} className="btn btn-primary px-6 py-3 text-base">
                Find training partners <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#gyms" className="btn btn-outline px-6 py-3 text-base">
                For gyms
              </a>
            </div>
            <p className="mt-6 text-sm text-slate-400">Free forever for athletes. Oss.</p>
          </div>

          <div className="relative mx-auto h-[520px] w-full max-w-sm">
            <div className="absolute inset-0 translate-x-6 translate-y-4 rotate-6 opacity-70">
              <PersonCard person={behind} gym={gymOf(behind)} miles={6} />
            </div>
            <div className="absolute inset-0 -rotate-2">
              <PersonCard person={sample} gym={gymOf(sample)} miles={3} />
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-slate-100 bg-slate-50 py-20">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">Iron sharpens iron</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-slate-600">
            Jiu-jitsu is a team sport disguised as an individual one. Grapplr is built around the crew.
          </p>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <div key={title} className="card p-6">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-600">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="gyms" className="py-20">
        <div className="mx-auto max-w-6xl px-5">
          <div className="grid items-center gap-10 overflow-hidden rounded-3xl bg-linear-to-br from-blue-700 to-blue-500 p-8 text-white md:grid-cols-2 md:p-14">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-blue-100">For gyms</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">Your academy, everywhere your students are.</h2>
              <p className="mt-4 text-blue-100">
                Grapplr helps your members find partners inside your walls first — and helps new people find their
                way to your mats.
              </p>
              <Link to={cta} className="btn mt-8 bg-white px-6 py-3 text-base text-blue-700 hover:bg-blue-50">
                List your gym free
              </Link>
            </div>
            <ul className="space-y-3">
              {GYM_PERKS.map((perk) => (
                <li key={perk} className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3.5 backdrop-blur">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-blue-600">
                    <Check className="h-4 w-4" />
                  </span>
                  {perk}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-100 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 text-sm text-slate-500 md:flex-row">
          <Logo />
          <nav className="flex gap-5">
            <Link to="/terms" className="hover:text-slate-900">Terms</Link>
            <Link to="/privacy" className="hover:text-slate-900">Privacy</Link>
            <Link to="/terms#support" className="hover:text-slate-900">Support</Link>
          </nav>
          <p>© {new Date().getFullYear()} grapplr.org — built on the mats in Central Florida.</p>
        </div>
      </footer>
    </div>
  )
}
