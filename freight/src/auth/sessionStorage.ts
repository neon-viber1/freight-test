import { ROLES, type SessionUser } from './types'

export const SESSION_KEY = 'freight.session'

export function loadSession(): SessionUser | null {
  const raw = window.sessionStorage.getItem(SESSION_KEY)
  if (raw === null) return null
  try {
    const v = JSON.parse(raw) as Partial<SessionUser> | null
    if (
      v &&
      typeof v.username === 'string' &&
      typeof v.displayName === 'string' &&
      ROLES.includes(v.role as never)
    ) {
      return { username: v.username, displayName: v.displayName, role: v.role! }
    }
  } catch {
    // fall through to cleanup
  }
  window.sessionStorage.removeItem(SESSION_KEY)
  return null
}

export function saveSession(user: SessionUser): void {
  window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(user))
}

export function clearSession(): void {
  window.sessionStorage.removeItem(SESSION_KEY)
}
