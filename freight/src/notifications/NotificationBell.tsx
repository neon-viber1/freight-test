import { useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { demoNotifications, type NotificationStore } from './notificationStore'

export function NotificationBell({ username, store = demoNotifications }: { username: string; store?: NotificationStore }) {
  const count = useSyncExternalStore(store.subscribe, () => store.unreadCount(username))
  return (
    <Link to="/inbox" className="notification-bell" aria-label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}>
      <span aria-hidden="true">🔔</span>
      {count > 0 && <span className="bell-badge" data-testid="bell-count" aria-hidden="true">{count}</span>}
    </Link>
  )
}
