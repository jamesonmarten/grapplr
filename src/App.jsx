import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { useAuth } from './context/AuthContext.jsx'
import Layout from './components/Layout.jsx'
import Spinner from './components/Spinner.jsx'
import Landing from './pages/Landing.jsx'
import Login from './pages/Login.jsx'
import Onboarding from './pages/Onboarding.jsx'
import Discover from './pages/Discover.jsx'
import Crew from './pages/Crew.jsx'
import Chat from './pages/Chat.jsx'
import Gyms from './pages/Gyms.jsx'
import GymDetail from './pages/GymDetail.jsx'
import Events from './pages/Events.jsx'
import Me from './pages/Me.jsx'
import Athlete from './pages/Athlete.jsx'
import Legal from './pages/Legal.jsx'
import Feed from './pages/Feed.jsx'
import Train from './pages/Train.jsx'
import ClaimGym from './pages/ClaimGym.jsx'
import FeatureGym from './pages/FeatureGym.jsx'
import Rewards from './pages/Rewards.jsx'
import { isGymDemo } from './lib/gymDemo.js'

const MapPage = lazy(() => import('./pages/MapPage.jsx'))
const Learn = lazy(() => import('./pages/Learn.jsx'))

function RequireAuth({ children, allowIncomplete = false }) {
  const { loading, user, profile } = useAuth()
  const location = useLocation()
  if (loading) return <Spinner fullScreen />
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  if (!profile?.name && !allowIncomplete) return <Navigate to="/onboarding" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={isGymDemo ? <Navigate to="/discover" replace /> : Capacitor.isNativePlatform() ? <Navigate to="/feed" replace /> : <Landing />} />
      <Route path="/login" element={isGymDemo ? <Navigate to="/discover" replace /> : <Login />} />
      <Route path="/terms" element={<Legal />} />
      <Route path="/privacy" element={<Legal />} />
      <Route path="/claim" element={<ClaimGym />} />
      {['/learn', '/learn/:disc', '/learn/:disc/:tech'].map((path) => (
        <Route key={path} path={path} element={<Suspense fallback={<Spinner fullScreen />}><Learn /></Suspense>} />
      ))}
      <Route path="/claim/:id" element={<ClaimGym />} />
      {!Capacitor.isNativePlatform() && !isGymDemo && <Route path="/feature/:id" element={<FeatureGym />} />}
      <Route
        path="/onboarding"
        element={
          <RequireAuth allowIncomplete>
            <Onboarding />
          </RequireAuth>
        }
      />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/feed" element={<Feed />} />
        <Route path="/train" element={<Train />} />
        <Route path="/discover" element={<Discover />} />
        <Route path="/crew" element={<Crew />} />
        <Route path="/crew/:uid" element={<Chat />} />
        <Route path="/athletes/:uid" element={<Athlete />} />
        <Route path="/map" element={<Suspense fallback={<Spinner />}><MapPage /></Suspense>} />
        <Route path="/gyms" element={<Gyms />} />
        <Route path="/gyms/:id" element={<GymDetail />} />
        <Route path="/events" element={<Events />} />
        <Route path="/me" element={<Me />} />
        <Route path="/rewards" element={<Rewards />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
