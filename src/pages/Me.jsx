import { useEffect, useState } from 'react'
import { LogOut, Pencil, RotateCcw, Share2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import PersonCard from '../components/PersonCard.jsx'
import api, { isFirebase } from '../lib/api.js'
import { invite } from '../lib/links.js'

export default function Me() {
  const { user, profile, signOut } = useAuth()
  const [gym, setGym] = useState(null)

  useEffect(() => {
    if (profile.gymId) api.getGym(profile.gymId).then(setGym).catch(console.error)
    else setGym(null)
  }, [profile.gymId])

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,380px)_1fr]">
      <div className="h-[560px]">
        <PersonCard person={profile} gym={gym} />
      </div>

      <div className="space-y-4">
        <div className="card p-5">
          <h1 className="text-xl font-bold tracking-tight">Your training card</h1>
          <p className="mt-1 text-sm text-slate-500">This is what potential partners see when you show up in their deck.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/onboarding" className="btn btn-primary"><Pencil className="h-4 w-4" /> Edit profile</Link>
            <button className="btn btn-outline" onClick={invite}><Share2 className="h-4 w-4" /> Invite training partners</button>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-semibold">Account</h2>
          <p className="mt-1 text-sm text-slate-500">{user.email}</p>
          {!isFirebase && (
            <p className="mt-3 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-800">
              Demo mode — everything is saved in this browser. Connect Firebase to go live with real accounts.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn btn-outline" onClick={signOut}><LogOut className="h-4 w-4" /> Sign out</button>
            {!isFirebase && (
              <button className="btn btn-ghost" onClick={api.resetDemo}><RotateCcw className="h-4 w-4" /> Reset demo data</button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
