import { Outlet } from 'react-router-dom'
import { useSession } from '../auth'
import type { Role } from '../auth'

export function RequireRole({ role }: { role: Role }) {
  const { user } = useSession()
  if (user?.role === role) return <Outlet />
  return (
    <section>
      <h1>Access denied</h1>
      <p role="alert">Only {role}s can access this page</p>
    </section>
  )
}
