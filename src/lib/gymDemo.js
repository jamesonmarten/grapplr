import { Capacitor } from '@capacitor/core'

export const GYM_DEMO_PATH = '/demo'
export const isGymDemo = !Capacitor.isNativePlatform() &&
  (window.location.pathname === GYM_DEMO_PATH || window.location.pathname.startsWith(`${GYM_DEMO_PATH}/`))
