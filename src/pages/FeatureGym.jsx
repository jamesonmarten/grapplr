import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { BadgeCheck, Check, Crown, MapPin, Minus } from 'lucide-react'
import Spinner from '../components/Spinner.jsx'
import { initials } from '../components/Avatar.jsx'
import api from '../lib/api.js'
import { SUPPORT_EMAIL } from '../lib/constants.js'
import { Shell } from './ClaimGym.jsx'

const PORTAL = import.meta.env.VITE_STRIPE_PORTAL_URL
const longDate = (ms) => new Date(ms).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
const ROWS = [
  ['Listed in the gym directory and live map', true, true],
  ['Address, phone, website, and directions', true, true],
  ['Drop-in requests from athletes (after a free claim)', true, true],
  ['Shown first in “Find a gym” results near you', false, true],
  ['Gold pin that stands out on the map', false, true],
  ['Featured badge on your listing and gym page', false, true],
  ['Highlighted card in search results', false, true],
]

export default function FeatureGym() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const status = params.get('status')
  const [gym, setGym] = useState()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = () => api.getGym(id).then(setGym).catch(() => setGym(null))
    load()
    // The Stripe webhook can land a few seconds after the redirect back.
    if (status !== 'success') return
    const t = setTimeout(load, 4000)
    return () => clearTimeout(t)
  }, [id, status])

  async function checkout() {
    setBusy(true)
    setError('')
    try {
      await api.startFeaturedCheckout(gym)
      setGym(await api.getGym(id))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (gym === undefined) return <Shell><Spinner /></Shell>
  if (!gym) return <Shell><p className="py-20 text-center text-slate-500">We couldn’t find that gym. <Link className="text-blue-500" to="/claim">Search for yours</Link></p></Shell>

  return (
    <Shell>
      <p className="kicker">Featured listings</p>
      <h1 className="display mt-1 text-5xl sm:text-6xl">Put {gym.name} in front of every athlete nearby.</h1>

      {gym.featured && gym.featuredFreeUntil && status !== 'success' && (
        <p className="mt-4 rounded-2xl border border-amber-400/50 bg-amber-400/10 p-4 text-amber-200">
          <strong className="text-amber-300">{gym.name} is Featured free until {longDate(gym.featuredFreeUntil)}.</strong> You’re shown first in nearby gym results, with a gold map pin and a Featured badge. It expires on that date unless you renew.
        </p>
      )}
      {status === 'success' && (
        <p className="mt-4 rounded-2xl border border-amber-400/50 bg-amber-400/10 p-4 font-semibold text-amber-300">
          Payment received — you’re Featured! It can take a minute to show everywhere.
        </p>
      )}
      {status === 'cancelled' && <p className="mt-4 rounded-2xl border border-slate-200 p-4 text-sm text-slate-500">Checkout cancelled — you weren’t charged.</p>}

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_340px]">
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left">
                <th className="p-4 font-semibold text-slate-500" />
                <th className="w-24 p-4 text-center font-semibold">Standard<span className="block text-xs font-normal text-slate-500">Free</span></th>
                <th className="w-24 bg-amber-400/10 p-4 text-center font-semibold text-amber-300">Featured<span className="block text-xs font-normal">$4.99/mo</span></th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([label, standard, featured]) => (
                <tr key={label} className="border-b border-slate-200 last:border-0">
                  <td className="p-4 text-slate-700">{label}</td>
                  <td className="p-4 text-center">{standard ? <Check className="mx-auto h-4 w-4 text-blue-500" /> : <Minus className="mx-auto h-4 w-4 text-slate-300" />}</td>
                  <td className="bg-amber-400/10 p-4 text-center">{featured && <Check className="mx-auto h-4 w-4 text-amber-300" />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-4">
          <div className={`card p-5 ${gym.featured ? 'border-amber-400/60' : ''}`}>
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 shrink-0 -skew-x-6 place-items-center rounded-xl bg-blue-600 font-display text-xl text-white">{initials(gym.name)}</span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{gym.name}</p>
                <p className="flex items-center gap-1 truncate text-sm text-slate-500"><MapPin className="h-3.5 w-3.5" /> {gym.city}</p>
              </div>
            </div>
            {gym.featured && gym.featuredFreeUntil ? (
              <>
                <p className="mt-4 flex items-center gap-2 font-semibold text-amber-300"><Crown className="h-5 w-5" /> Featured free until {longDate(gym.featuredFreeUntil)}</p>
                <p className="mt-2 text-sm text-slate-500">After that, your Featured spot ends and the listing goes back to standard, unless you renew. Renewing is $4.99/month, and you won’t be charged until {longDate(gym.featuredFreeUntil)}.</p>
                {!Capacitor.isNativePlatform() && (
                  <button className="btn mt-3 w-full bg-amber-400 py-3 text-base font-bold text-black hover:bg-amber-300" onClick={checkout} disabled={busy}>
                    <Crown className="h-5 w-5" /> {busy ? 'Opening checkout…' : 'Keep Featured after it ends'}
                  </button>
                )}
                {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
              </>
            ) : gym.featured ? (
              <>
                <p className="mt-4 flex items-center gap-2 font-semibold text-amber-300"><Crown className="h-5 w-5" /> This gym is Featured</p>
                {PORTAL && <a className="mt-2 inline-block text-sm text-blue-500" href={PORTAL} target="_blank" rel="noopener noreferrer">Manage or cancel billing</a>}
              </>
            ) : Capacitor.isNativePlatform() ? (
              <p className="mt-4 text-sm text-slate-500">Featured listings are managed on the web at grapplr.org.</p>
            ) : (
              <>
                <p className="mt-4"><span className="display text-5xl">$4.99</span><span className="text-slate-500"> / month</span></p>
                <button className="btn mt-3 w-full bg-amber-400 py-3 text-base font-bold text-black hover:bg-amber-300" onClick={checkout} disabled={busy}>
                  <Crown className="h-5 w-5" /> {busy ? 'Opening checkout…' : 'Get Featured'}
                </button>
                {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
                <p className="mt-3 text-xs text-slate-400">Secure checkout by Stripe. Cancel anytime{PORTAL ? ' from your billing page' : ` — email ${SUPPORT_EMAIL}`} and it stops at the end of the month. Standard listings stay free forever.</p>
              </>
            )}
          </div>
          {gym.source !== 'claimed' && (
            <Link to={`/claim/${gym.id}`} className="card flex items-center gap-3 p-4 text-sm transition hover:border-blue-500">
              <BadgeCheck className="h-5 w-5 shrink-0 text-blue-500" />
              <span><strong>Also claim your free listing</strong> to answer drop-in requests and post your schedule.</span>
            </Link>
          )}
        </div>
      </div>
    </Shell>
  )
}
