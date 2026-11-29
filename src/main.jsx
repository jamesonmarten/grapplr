import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import { App as NativeApp } from '@capacitor/app'
import App from './App.jsx'
import { captureReferral } from './lib/referral.js'
import { GYM_DEMO_PATH, isGymDemo } from './lib/gymDemo.js'
import { AuthProvider } from './context/AuthContext.jsx'
import './index.css'

if (Capacitor.isNativePlatform()) {
  StatusBar.setStyle({ style: Style.Dark }).catch(() => {})
  // Android hardware back navigates in-app history before leaving the app.
  NativeApp.addListener('backButton', ({ canGoBack }) => (canGoBack ? window.history.back() : NativeApp.exitApp()))
}

if (!isGymDemo) captureReferral()

window.addEventListener('unhandledrejection', (e) => {
  if (e.reason?.code === 'objectionable') {
    e.preventDefault()
    alert(e.reason.message)
  }
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={isGymDemo ? GYM_DEMO_PATH : '/'}>
      <AuthProvider>
        {isGymDemo && (
          <aside className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-blue-400 bg-blue-950 px-4 py-2 text-sm text-white">
            <p><strong>Gym demo.</strong> Athletes are fictional. Use sample information only.</p>
            <a href="/" className="shrink-0 font-semibold text-blue-800 underline">Exit demo</a>
          </aside>
        )}
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
