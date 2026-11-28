import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import { App as NativeApp } from '@capacitor/app'
import App from './App.jsx'
import { captureReferral } from './lib/referral.js'
import { AuthProvider } from './context/AuthContext.jsx'
import './index.css'

if (Capacitor.isNativePlatform()) {
  StatusBar.setStyle({ style: Style.Dark }).catch(() => {})
  // Android hardware back navigates in-app history before leaving the app.
  NativeApp.addListener('backButton', ({ canGoBack }) => (canGoBack ? window.history.back() : NativeApp.exitApp()))
}

captureReferral()

window.addEventListener('unhandledrejection', (e) => {
  if (e.reason?.code === 'objectionable') {
    e.preventDefault()
    alert(e.reason.message)
  }
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
