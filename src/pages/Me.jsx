import { useEffect, useState } from 'react'
import { Coins, LogOut, Pencil, RotateCcw, Share2, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import PersonCard from '../components/PersonCard.jsx'
import TrainingRequests from '../components/TrainingRequests.jsx'
import { average } from '../components/Stars.jsx'
import api, { isLive } from '../lib/api.js'
import { invite } from '../lib/links.js'
import { isFounding } from '../lib/constants.js'
import { isGymDemo } from '../lib/gymDemo.js'

export default function Me() {
  const { user, profile, signOut, deleteAccount } = useAuth()
  const [gym, setGym] = useState(null)
  const [ratings, setRatings] = useState([])
  const [error, setError] = useState('')
  const [recruits, setRecruits] = useState(null)
  const [rewards, setRewards] = useState(null)
  const [badges, setBadges] = useState([])

  useEffect(() => {
    if (profile.gymId) api.getGym(profile.gymId).then(setGym).catch(console.error)
    else setGym(null)
  }, [profile.gymId])

  useEffect(() => {
    api.listProfiles().then((all) => setRecruits(all.filter((p) => p.joinedVia?.referredBy === user.uid).length)).catch(() => setRecruits(null))
  }, [user.uid])

  useEffect(() => {
    api.listRatings(user.uid).then(setRatings).catch(console.error)
  }, [user.uid])

  useEffect(() => {
    let unsub = () => {}
    api.listRewardItems()
      .then(() => {
        unsub = api.subscribeRewards(user.uid, setRewards)
        api.listBadges(user.uid).then(setBadges).catch(() => {})
      })
      .catch(() => setRewards(null))
    return () => unsub()
  }, [user.uid])

  async function remove() {
    if (!window.confirm('Permanently delete your Grapplr MMA Connect account, profile, and ratings you wrote? This can’t be undone.')) return
    try {
      await deleteAccount()
    } catch (err) {
      setError(err.code === 'auth/requires-recent-login' ? 'For security, sign out and back in, then try again.' : err.message)
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,380px)_1fr]">
      <div className="h-[560px]">
        <PersonCard person={profile} gym={gym} rating={{ avg: average(ratings), count: ratings.length }} badges={badges} />
      </div>

      <div className="space-y-4">
        <div className="card p-5">
          <h1 className="text-xl font-bold tracking-tight">Your training card</h1>
          <p className="mt-1 text-sm text-slate-500">This is what potential partners see when you show up in their deck.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/onboarding" className="btn btn-primary"><Pencil className="h-4 w-4" /> Edit profile</Link>
            <button className="btn btn-outline" onClick={() => invite(user.uid)}><Share2 className="h-4 w-4" /> Invite training partners</button>
          </div>
          <p className="mt-3 text-sm text-slate-500">
            {recruits === null ? '' : recruits > 0 ? `🤙 ${recruits} athlete${recruits === 1 ? ' has' : 's have'} joined with your invite link.` : 'Share your invite link. Everyone who joins with it is counted here.'}
            {isFounding(profile) && ' You’re a Founding Member.'}
          </p>
        </div>

        {rewards && (
          <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <h2 className="flex items-center gap-2 font-semibold"><Coins className="h-4 w-4 text-blue-500" /> Grapplr Rewards</h2>
              <p className="mt-1 text-sm text-slate-500">
                {rewards.points.balance} points
                {rewards.toConfirm.some((c) => c.status === 'pending') && ` · ${rewards.toConfirm.filter((c) => c.status === 'pending').length} to confirm for partners`}
              </p>
            </div>
            <Link to="/rewards" className="btn btn-outline">Open rewards</Link>
          </div>
        )}

        <TrainingRequests />

        <div className="card p-5">
          <h2 className="font-semibold">{isGymDemo ? 'Demo session' : 'Account'}</h2>
          {!isGymDemo && <p className="mt-1 text-sm text-slate-500">{user.email}</p>}
          {!isGymDemo && !isLive && (
            <p className="mt-3 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-800">
              Demo mode — everything is saved in this browser. Connect Supabase to go live with real accounts.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {!isGymDemo && <button className="btn btn-outline" onClick={signOut}><LogOut className="h-4 w-4" /> Sign out</button>}
            {!isLive && (
              <button className="btn btn-ghost" onClick={api.resetDemo}><RotateCcw className="h-4 w-4" /> Reset demo data</button>
            )}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-semibold">Privacy & safety</h2>
          <p className="mt-1 text-sm text-slate-500">
            Read our <Link to="/terms" className="font-semibold text-blue-600">Terms</Link> and{' '}
            <Link to="/privacy" className="font-semibold text-blue-600">Privacy Policy</Link>. Report or block anyone from their profile.
          </p>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          {!isGymDemo && <button className="btn btn-ghost mt-3 -ml-3 text-red-600 hover:bg-red-50 hover:text-red-700" onClick={remove}>
            <Trash2 className="h-4 w-4" /> Delete account
          </button>}
        </div>
      </div>
    </div>
  )
}
