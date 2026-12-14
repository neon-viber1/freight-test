import { demoClock, demoTracking, resetDemo } from '../../tracking'
import { DemoControlsPanel } from './DemoControlsPanel'

export function TrackingPage() {
  return (
    <>
      <h1>Tracking</h1>
      <DemoControlsPanel tracking={demoTracking} clock={demoClock} onReset={resetDemo} />
    </>
  )
}
