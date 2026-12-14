import type { TrackingEvent } from './types'

export interface TrackingService {
  getTrackingEvents(trackingNumber: string): Promise<TrackingEvent[]>
}
