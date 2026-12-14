import { Navigate, Outlet } from 'react-router-dom'
import { useSession } from '../auth'

export const DISPATCHER_ONLY_MESSAGE = 'The dashboard is only available to Dispatchers.'

/** Lets Dispatchers through; sends everyone else to /shipments with a message. */
export function RequireDispatcherRedirect() {
  const { user } = useSession()
  if (user?.role === 'Dispatcher') return <Outlet />
  return <Navigate to="/shipments" replace state={{ message: DISPATCHER_ONLY_MESSAGE }} />
}
