import { createIdGenerator } from '../mock/idGenerator'
import type { ExceptionType } from '../tracking/exceptions'
import { EXCEPTION_LABELS } from '../tracking/exceptions'

export interface Notification {
  id: string
  ownerUsername: string
  shipmentId: string
  reference: string
  type: ExceptionType
  message: string
  createdAt: string // ISO timestamp
  read: boolean
}

export interface NewNotification {
  ownerUsername: string
  shipmentId: string
  reference: string
  type: ExceptionType
  createdAt: string
}

export interface NotificationStore {
  add(input: NewNotification): Notification
  /** Newest first. Only the owner's notifications are returned. */
  list(ownerUsername: string, filter?: { type?: ExceptionType }): Notification[]
  unreadCount(ownerUsername: string): number
  /** No-op unless the notification belongs to `ownerUsername`. */
  markRead(ownerUsername: string, id: string): void
  markAllRead(ownerUsername: string): void
  subscribe(listener: () => void): () => void
  reset(): void
}

export function createNotificationStore(seed = 11): NotificationStore {
  const ids = createIdGenerator(seed, 'ntf')
  let items: Notification[] = []
  const listeners = new Set<() => void>()
  const emit = () => listeners.forEach((l) => l())

  return {
    add(input) {
      const n: Notification = {
        ...input,
        id: ids.next(),
        message: `${EXCEPTION_LABELS[input.type]} on ${input.reference}`,
        read: false,
      }
      items = [...items, n]
      emit()
      return { ...n }
    },
    list(ownerUsername, filter = {}) {
      return items
        .map((n, i) => ({ n, i }))
        .filter(({ n }) => n.ownerUsername === ownerUsername && (!filter.type || n.type === filter.type))
        .sort((a, b) => b.i - a.i) // newest first = most recently raised first (createdAt is the event time)
        .map(({ n }) => ({ ...n }))
    },
    unreadCount: (ownerUsername) => items.filter((n) => n.ownerUsername === ownerUsername && !n.read).length,
    markRead(ownerUsername, id) {
      if (!items.some((n) => n.id === id && n.ownerUsername === ownerUsername && !n.read)) return
      items = items.map((n) => (n.id === id ? { ...n, read: true } : n))
      emit()
    },
    markAllRead(ownerUsername) {
      if (!items.some((n) => n.ownerUsername === ownerUsername && !n.read)) return
      items = items.map((n) => (n.ownerUsername === ownerUsername ? { ...n, read: true } : n))
      emit()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    reset() {
      items = []
      ids.reset()
      emit()
    },
  }
}

/** Shared demo notification store, reset by resetDemo(). */
export const demoNotifications = createNotificationStore()
