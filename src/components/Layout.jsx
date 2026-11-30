import { CalendarDays, Dumbbell, Flame, GraduationCap, Layers, Map as MapIcon, UserRound, Users } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { isGymDemo } from '../lib/gymDemo.js'
import Avatar from './Avatar.jsx'
import Logo from './Logo.jsx'

const NAV = [
  { to: '/feed', label: 'Home', icon: Flame },
  { to: '/discover', label: 'Discover', icon: Layers },
  { to: '/train', label: 'Train', icon: Dumbbell },
  { to: '/learn', label: 'Learn', icon: GraduationCap },
  { to: '/map', label: 'Map', icon: MapIcon },
  { to: '/events', label: 'Events', icon: CalendarDays },
  { to: '/crew', label: 'Crew', icon: Users },
  { to: '/me', label: 'Me', icon: UserRound },
]

export default function Layout({ children }) {
  const { profile } = useAuth()
  return (
    <div className="min-h-dvh bg-slate-50">
      <header className={`${isGymDemo ? 'relative' : 'sticky top-0'} z-30 border-b border-slate-200/70 bg-surface/80 pt-[env(safe-area-inset-top)] backdrop-blur-lg`}>
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <Link to="/feed" aria-label="Grapplr MMA Connect home">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                title={label}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                    isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only lg:not-sr-only">{label}</span>
              </NavLink>
            ))}
          </nav>
          <Link to="/me" className="md:hidden" aria-label="Your profile">
            <Avatar name={profile?.name} photo={profile?.photo} size="sm" />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 md:pb-12">
        {children ?? <Outlet />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden">
        <div className="flex">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex min-w-0 flex-auto flex-col items-center gap-1 py-2.5 text-[9px] font-bold uppercase tracking-tight ${
                  isActive ? 'text-blue-500' : 'text-slate-400'
                }`
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="max-w-full truncate px-0.5">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
