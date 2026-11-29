import { useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Logo from '../components/Logo.jsx'
import api, { isLive } from '../lib/api.js'
import { SEED_PROFILES } from '../lib/seed.js'

const ERRORS = {
  invalid_credentials: 'Email or password is incorrect.',
  user_already_exists: 'That email already has an account — try signing in.',
  weak_password: 'Use at least 6 characters for your password.',
  email_address_invalid: 'That email doesn’t look right.',
  email_not_confirmed: 'Confirm your email first — check your inbox for the link.',
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <circle cx="12" cy="12" r="12" fill="#0866FF" />
      <path fill="#fff" d="M13.8 24v-9.3H17l.5-3.6h-3.7V8.8c0-1 .3-1.8 1.8-1.8h2V3.8c-.4 0-1.5-.1-2.9-.1-2.9 0-4.9 1.8-4.9 5v2.4H6.5v3.6h3.3V24z" />
    </svg>
  )
}

// OAuth redirects don't return into native webviews, so the apps use email sign-in.
const showSocial = !Capacitor.isNativePlatform()
const PROVIDERS = [
  { id: 'google', label: 'Google', Icon: GoogleIcon },
  { id: 'facebook', label: 'Facebook', Icon: FacebookIcon },
]

function callbackError({ search, hash }) {
  const query = new URLSearchParams(search)
  const fragment = new URLSearchParams(hash.slice(1))
  const params = [query, fragment]
  if (params.some((p) => p.get('error') === 'access_denied' || p.get('error_code') === 'access_denied')) {
    return 'Sign-in was canceled or denied. Try again or sign in with email.'
  }
  if (params.some((p) => p.has('error') || p.has('error_code') || p.has('error_description'))) {
    return 'Sign-in could not be completed. Try again or sign in with email.'
  }
  return ''
}

export default function Login() {
  const { loading, user, profile } = useAuth()
  const location = useLocation()
  const [signingUp, setSigningUp] = useState(() => new URLSearchParams(location.search).get('signup') === '1')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(() => callbackError(location))
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  if (!loading && user) {
    const from = location.state?.from
    // Gym owners finish their claim before the athlete onboarding.
    return <Navigate to={profile?.name || from?.startsWith('/claim') ? (from ?? '/feed') : '/onboarding'} replace />
  }

  async function run(fn, providerLabel) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await fn()
    } catch (err) {
      if (err.code === 'confirm_email') setNotice(err.message)
      else if (providerLabel && err.code === 'provider_disabled') {
        setError(`${providerLabel} sign-in isn’t available yet. You can still sign in with email.`)
      } else if (providerLabel) {
        console.error(`${providerLabel} sign-in failed`, err)
        setError(`Couldn’t start ${providerLabel} sign-in. Try again or sign in with email.`)
      } else setError(ERRORS[err.code] ?? err.message)
    } finally {
      setBusy(false)
    }
  }

  function submit(e) {
    e.preventDefault()
    run(() => (signingUp ? api.signUpWithEmail(email, password) : api.signInWithEmail(email, password)))
  }

  return (
    <div className="grid min-h-dvh md:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-black p-12 text-white md:flex">
        <div className="absolute inset-0 grid grid-cols-4 gap-1 opacity-40">
          {SEED_PROFILES.filter((p) => p.photo).slice(0, 20).map((p) => (
            <img key={p.uid} src={p.photo} alt="" className="h-full w-full object-cover grayscale" />
          ))}
        </div>
        <div className="absolute inset-0 bg-linear-to-t from-black via-black/70 to-blue-900/40" />
        <Link to="/" className="relative">
          <Logo />
        </Link>
        <div className="relative">
          <p className="kicker">The nationwide grappling network</p>
          <h2 className="display mt-2 text-7xl">Nobody gets <span className="text-shine">good alone.</span></h2>
          <p className="mt-4 max-w-md text-white/75">
            Find partners who push you, coaches who build you, and a crew that shows up every day.
          </p>
        </div>
        <p className="display relative text-2xl text-blue-400">Oss.</p>
      </div>

      <div className="flex items-center justify-center px-5 py-12 pt-[max(3rem,env(safe-area-inset-top))]">
        <div className="w-full max-w-sm">
          <Link to="/" className="md:hidden">
            <Logo />
          </Link>
          <h1 className="display mt-8 text-6xl md:mt-0">
            {signingUp ? 'Join the crew' : 'Welcome back'}
          </h1>
          <p className="mt-2 text-slate-500">
            {signingUp ? 'Create your account to start matching.' : 'Sign in to find your next training partner.'}
          </p>

          {!isLive && (
            <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">
              <strong>Demo mode:</strong> any email works and data stays in this browser.
            </div>
          )}

          {showSocial && (
            <>
              <div className="mt-6 space-y-3">
                {PROVIDERS.map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    className="btn btn-outline w-full py-3"
                    disabled={busy}
                    onClick={() => run(() => api.signInWithSocial(id), label)}
                  >
                    <Icon /> Continue with {label}
                  </button>
                ))}
              </div>

              <div className="my-6 flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-slate-400">
                <span className="h-px flex-1 bg-slate-200" /> or <span className="h-px flex-1 bg-slate-200" />
              </div>
            </>
          )}

          <form onSubmit={submit} className={`space-y-4 ${showSocial ? '' : 'mt-6'}`}>
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                required={isLive}
                minLength={isLive ? 6 : undefined}
                autoComplete={signingUp ? 'new-password' : 'current-password'}
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            {notice && <p className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">{notice}</p>}
            <button type="submit" className="btn btn-primary w-full py-3" disabled={busy}>
              {signingUp ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            {signingUp ? 'Already have an account?' : 'New to Grapplr MMA Connect?'}{' '}
            <button type="button" className="font-semibold text-blue-600 hover:underline" onClick={() => setSigningUp((s) => !s)}>
              {signingUp ? 'Sign in' : 'Create an account'}
            </button>
          </p>
          <p className="mt-8 text-center text-xs text-slate-400">
            <Link to="/terms" className="hover:text-slate-600">Terms</Link> · <Link to="/privacy" className="hover:text-slate-600">Privacy</Link>
          </p>
          {showSocial && (
            <div className="mt-4 space-y-3 text-center text-sm font-semibold text-blue-800">
              <a href="/demo" className="block hover:underline">Try the gym demo without signing in</a>
              <a href="/#install" className="block hover:underline">Install on your phone — no app store needed</a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
