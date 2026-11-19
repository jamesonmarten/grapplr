import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import api from '../lib/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: true, user: null, profile: null })

  useEffect(
    () =>
      api.onAuthChange(async (user) => {
        let profile = null
        if (user) {
          try {
            profile = await api.getProfile(user.uid)
          } catch (err) {
            console.error(err)
          }
        }
        setState({ loading: false, user, profile })
      }),
    [],
  )

  const value = useMemo(
    () => ({
      ...state,
      async saveProfile(data) {
        const profile = await api.saveProfile(state.user.uid, data)
        setState((s) => ({ ...s, profile }))
        return profile
      },
      signOut: () => api.signOut(),
    }),
    [state],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
