import { act, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { authenticate, DEMO_USERS, SESSION_KEY, SessionProvider, useSession } from './index'
import type { SessionValue } from './SessionContext'

let ctx: SessionValue
function Probe() {
  ctx = useSession()
  return null
}
const mount = (child: ReactNode = <Probe />) => render(<SessionProvider>{child}</SessionProvider>)

beforeEach(() => window.sessionStorage.clear())

describe('authenticate', () => {
  it.each(DEMO_USERS)('accepts $role', (u) => {
    const r = authenticate(u.username, u.password)
    expect(r).toEqual({ username: u.username, displayName: u.displayName, role: u.role })
    expect(JSON.stringify(r)).not.toContain(u.password)
  })

  it.each([
    ['wrong password', 'shipper@demo.test', 'nope'],
    ['unknown user', 'nobody@demo.test', 'demo-shipper'],
    ['empty', '', ''],
  ])('rejects %s', (_n, u, p) => expect(authenticate(u, p)).toBeNull())
})

describe('useSession', () => {
  it('signs in, persists, restores on remount and signs out', () => {
    const first = mount()
    let ok = false
    act(() => { ok = ctx.signIn('dispatcher@demo.test', 'demo-dispatcher') })
    expect(ok).toBe(true)
    expect(ctx.user?.role).toBe('Dispatcher')
    expect(window.sessionStorage.getItem(SESSION_KEY)).not.toBeNull()
    expect(window.sessionStorage.getItem(SESSION_KEY)).not.toContain('demo-dispatcher')
    first.unmount()

    mount()
    expect(ctx.user?.displayName).toBe('Dana Dispatcher')

    act(() => ctx.signOut())
    expect(ctx.user).toBeNull()
    expect(window.sessionStorage.getItem(SESSION_KEY)).toBeNull()
  })

  it('returns false and stores nothing on failure', () => {
    mount()
    let ok = true
    act(() => { ok = ctx.signIn('shipper@demo.test', 'bad') })
    expect(ok).toBe(false)
    expect(ctx.user).toBeNull()
    expect(window.sessionStorage.getItem(SESSION_KEY)).toBeNull()
  })

  it.each(['{not json', JSON.stringify({ username: 'x', displayName: 'X', role: 'Admin' })])(
    'ignores corrupt stored session %s',
    (raw) => {
      window.sessionStorage.setItem(SESSION_KEY, raw)
      mount()
      expect(ctx.user).toBeNull()
      expect(window.sessionStorage.getItem(SESSION_KEY)).toBeNull()
    },
  )

  it('throws outside the provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Probe />)).toThrow(/SessionProvider/)
    spy.mockRestore()
  })
})
