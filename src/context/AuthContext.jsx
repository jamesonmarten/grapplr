import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import api from '../lib/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: true, user: null, profile: null, blocked: new Set() })

  useEffect(
    () =>
      api.onAuthChange(async (user) => {
        let profile = null
        let blocked = []
        if (user) {
          try {
            ;[profile, blocked] = await Promise.all([api.getProfile(user.uid), api.listBlocks(user.uid)])
          } catch (err) {
            console.error(err)
          }
        }
        setState({ loading: false, user, profile, blocked: new Set(blocked) })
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
      async block(uid) {
        await api.block(state.user.uid, uid)
        setState((s) => ({ ...s, blocked: new Set([...s.blocked, uid]) }))
      },
      deleteAccount: () => api.deleteAccount(state.user.uid),
      signOut: () => api.signOut(),
    }),
    [state],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
