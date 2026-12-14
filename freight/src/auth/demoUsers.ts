import type { Role, SessionUser } from './types'

interface DemoUser extends SessionUser {
  password: string
}

// Fixed synthetic demo users. Not real credentials.
export const DEMO_USERS: readonly DemoUser[] = [
  { username: 'shipper@demo.test', password: 'demo-shipper', displayName: 'Sam Shipper', role: 'Shipper' as Role },
  { username: 'dispatcher@demo.test', password: 'demo-dispatcher', displayName: 'Dana Dispatcher', role: 'Dispatcher' as Role },
]

/** Returns the session user (without password) or null. Unknown user and wrong password are indistinguishable. */
export function authenticate(username: string, password: string): SessionUser | null {
  const match = DEMO_USERS.find((u) => u.username === username.trim() && u.password === password)
  if (!match) return null
  return { username: match.username, displayName: match.displayName, role: match.role }
}
