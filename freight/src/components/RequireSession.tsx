import { Navigate, Outlet } from 'react-router-dom'
import { useSession } from '../auth'

export function RequireSession() {
  const { user } = useSession()
  return user ? <Outlet /> : <Navigate to="/signin" replace />
}
