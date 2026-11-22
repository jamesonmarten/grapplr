import { useEffect } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import { SUPPORT_EMAIL } from '../lib/constants.js'
import PHOTO_CREDITS from '../data/photo-credits.json'

const UPDATED = 'November 19, 2026'

function Section({ id, title, children }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
      <div className="mt-4 space-y-3 leading-relaxed text-slate-600 [&_li]:ml-5 [&_li]:list-disc">{children}</div>
    </section>
  )
}

export default function Legal() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    document.getElementById(hash.slice(1) || pathname.slice(1))?.scrollIntoView()
  }, [pathname, hash])
  const mail = <a className="font-semibold text-blue-600" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
  return (
    <div className="min-h-dvh bg-surface pt-[env(safe-area-inset-top)]">
      <header className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
        <Link to="/"><Logo /></Link>
        <button onClick={() => window.history.back()} className="btn btn-ghost"><ArrowLeft className="h-4 w-4" /> Back</button>
      </header>
      <main className="mx-auto max-w-3xl space-y-14 px-5 pb-20 pt-6">
        <p className="text-sm text-slate-400">Last updated {UPDATED}</p>

        <Section id="terms" title="Terms of Use & Community Guidelines">
          <p>Grapplr MMA Connect (“Grapplr”) connects grappling athletes, instructors, and gyms. By creating an account you agree to these terms.</p>
          <ul>
            <li>You must be at least 18 years old to create an account.</li>
            <li><strong>Zero tolerance:</strong> harassment, hate speech, sexual content, threats, spam, or impersonation are not allowed. Violating accounts are removed.</li>
            <li>Use Report and Block on any profile to flag a problem. We review reports within 24 hours and remove offending content and users.</li>
            <li>Ratings must reflect real training experiences. Fake or retaliatory reviews will be removed.</li>
            <li>Martial arts carry inherent risk. Train at your own risk, tap early, and follow the rules of any gym you visit. Grapplr does not supervise sessions arranged through the app.</li>
            <li>We may suspend accounts that break these rules.</li>
          </ul>
        </Section>

        <Section id="privacy" title="Privacy Policy">
          <p>We collect only what is needed to help you find training partners:</p>
          <ul>
            <li><strong>Account:</strong> email address and sign-in provider.</li>
            <li><strong>Profile:</strong> name, belt, weight class, gym, training preferences, bio, and optional contact handles you choose to share.</li>
            <li><strong>Approximate location:</strong> rounded to about 1 km, used only to show distance. Your exact location is never stored.</li>
            <li><strong>Activity:</strong> likes, passes, messages, ratings, RSVPs, blocks, and reports.</li>
          </ul>
          <p>Profiles are visible to other signed-in members. Messages are visible only to participants. We never sell your data or use it for advertising or tracking. Data is stored with Google Firebase.</p>
          <p>
            <strong>Delete your account</strong> any time from <em>Me → Delete account</em>. This removes your profile and ratings you wrote. For other requests email {mail}.
          </p>
        </Section>

        <Section id="gyms" title="Gym Listings">
          <p>
            Public gym listings (name, address, phone, website, and hours) come from{' '}
            <a className="font-semibold text-blue-600" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>{' '}
            contributors under the Open Database License and from{' '}
            <a className="font-semibold text-blue-600" href="https://overturemaps.org" target="_blank" rel="noopener noreferrer">Overture Maps Foundation</a>{' '}
            places data under CDLA-Permissive-2.0. Listings marked “Unclaimed” are not managed by the gym. Gym owners can claim, correct, or remove a listing by emailing {mail}.
          </p>
        </Section>

        <Section id="credits" title="Photo Credits">
          <p>
            Demo athlete headshots are AI-generated and do not depict real people. Training, gym, and gear photos are used under the licenses below via{' '}
            <a className="font-semibold text-blue-600" href="https://commons.wikimedia.org" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>.
            Featured people are not affiliated with Grapplr. To request removal, email {mail}.
          </p>
          <ul className="columns-1 gap-6 text-xs sm:columns-2">
            {Object.entries(PHOTO_CREDITS).map(([id, c]) => (
              <li key={id} className="break-inside-avoid">
                <a className="text-blue-600 hover:underline" href={c.page} target="_blank" rel="noopener noreferrer">{c.title}</a> — {c.creator}, {c.license}
              </li>
            ))}
          </ul>
        </Section>

        <Section id="support" title="Support">
          <p>Questions, feedback, or want your gym featured? Email {mail}. Oss.</p>
        </Section>
      </main>
    </div>
  )
}
