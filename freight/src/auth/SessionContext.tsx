import { createContext, useCallback, useMemo, useState, type ReactNode } from 'react'
import { authenticate } from './demoUsers'
import { clearSession, loadSession, saveSession } from './sessionStorage'
import type { SessionUser } from './types'

export interface SessionValue {
  user: SessionUser | null
  signIn: (username: string, password: string) => boolean
  signOut: () => void
}

export const SessionContext = createContext<SessionValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(loadSession)

  const signIn = useCallback((username: string, password: string) => {
    const next = authenticate(username, password)
    if (!next) return false
    saveSession(next)
    setUser(next)
    return true
  }, [])

  const signOut = useCallback(() => {
    clearSession()
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, signIn, signOut }), [user, signIn, signOut])
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
