import { mockShipmentRepository, resetDemoData } from '../mock'
import { createSimulatedClock } from './clock'
import { createTrackingSimulator } from './trackingSimulator'

export * from './sequence'
export * from './clock'
export * from './trackingSimulator'

/** Shared demo clock and tracking service, wired to the shared demo repository. */
export const demoClock = createSimulatedClock()
export const demoTracking = createTrackingSimulator({ clock: demoClock, repository: mockShipmentRepository })

/** Resets the demo repository, simulated events and clock to their seed state. */
export function resetDemo(): void {
  resetDemoData()
  demoTracking.reset()
}
