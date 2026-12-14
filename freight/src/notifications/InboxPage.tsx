import { useSyncExternalStore } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSession } from '../auth'
import { EXCEPTION_LABELS, EXCEPTION_TYPES, type ExceptionType } from '../tracking/exceptions'
import { demoNotifications, type Notification, type NotificationStore } from './notificationStore'
import { parseTypeFilter, serializeTypeFilter } from './query'

export function InboxPage({ store = demoNotifications }: { store?: NotificationStore }) {
  const { user } = useSession()
  const [params, setParams] = useSearchParams()
  const username = user?.username ?? ''
  const type = parseTypeFilter(params)
  // Snapshot is a stable string key so useSyncExternalStore does not loop on fresh arrays.
  const snapshot = useSyncExternalStore(store.subscribe, () => JSON.stringify(store.list(username)))
  const all: Notification[] = JSON.parse(snapshot)
  const items = type ? all.filter((n) => n.type === type) : all
  const unread = all.some((n) => !n.read)

  return (
    <section>
      <h1>Inbox</h1>
      <label>
        Filter by type
        <select
          value={type ?? ''}
          onChange={(e) => setParams(serializeTypeFilter((e.target.value || undefined) as ExceptionType | undefined))}
        >
          <option value="">All</option>
          {EXCEPTION_TYPES.map((t) => (
            <option key={t} value={t}>{EXCEPTION_LABELS[t]}</option>
          ))}
        </select>
      </label>
      <button type="button" onClick={() => store.markAllRead(username)} disabled={!unread}>Mark all as read</button>
      {items.length === 0 ? (
        <p>{type ? 'No notifications of this type.' : 'No notifications.'}</p>
      ) : (
        <ul className="inbox-list">
          {items.map((n) => (
            <li key={n.id} className={n.read ? 'notification' : 'notification notification-unread'} data-read={n.read}>
              <span className="badge">{EXCEPTION_LABELS[n.type]}</span>
              <span>{n.message}</span>
              <time dateTime={n.createdAt}>{n.createdAt}</time>
              <Link to={`/shipments/${n.shipmentId}`}>View shipment</Link>
              {!n.read && (
                <button type="button" onClick={() => store.markRead(username, n.id)} aria-label={`Mark as read: ${n.message}`}>
                  Mark as read
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
