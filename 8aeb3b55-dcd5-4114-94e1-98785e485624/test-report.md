Run with CLAUDECODE and AI_AGENT unset, on Node v22.24.0.

- **`pnpm install` and `pnpm test`:** 9 files, 86 tests passed. That includes the existing Shell, domain, adapter and mock suites and the new simulator and panel tests.
- **`pnpm build`:** `tsc -b && vite build` succeeded.
- **Simulator tests (fake clock), cases (a)–(i):**
  - (a) one threshold crossed
  - (b) several thresholds crossed with exact timestamps
  - (c) repeated advances with no repeats or skips and unique ids
  - (d) nothing due, so no events and no save
  - (e) mid-sequence shipment continues without re-adding earlier events
  - (f) Delivered is a no-op with no save
  - (g) advancing far past Delivered ends exactly at Delivered
  - (h) reset restores the seed state and a re-run gives deep-equal events
  - (i) invalid hours (0, negative, NaN, ±Infinity, string) throw `RangeError` and leave the clock untouched
  - Also: cancelled shipments are not simulated.
- **Panel tests (jsdom):**
  - Advance with the default 24 hours gives "No change", then a further advance adds events with feedback and updated simulated time.
  - A 1-hour advance shows "No change".
  - Reset restores the seed events and clock.
  - Hours 0, -5 and empty show an alert and disable Advance.
- **Headless Chromium against `pnpm dev`:**
  - On /tracking, advancing 48 hours showed "3 tracking events added" and time 2026-01-03.
  - Advancing 200 hours showed "21 tracking events added", total 77.
  - Reset returned to 2026-01-01 and 53 events with "Demo data reset".
  - Chromium came from a user-writable Playwright path, because the default location was not writable.

1. First, at the merged base, confirm the dependencies exist: check that freight/src/adapters/index.ts exports ShipmentRepository, TrackingService and Clock, that resetDemoData() exists, and that Status includes the seven values; record any differences from the Jira descriptions.
passed: The worktree base had no freight/ directory. I cloned current main of neon-viber1/freight-test (which has the merged KAN-26/27/29 work) and copied freight/ in. src/adapters/index.ts exports the types ShipmentRepository, TrackingService and Clock. resetDemoData() exists in src/mock/index.ts. Differences from the Jira description: Clock has only now(); TrackingService has only getTrackingEvents(trackingNumber); the repository interface has list/getById/save (the mock adds create/update); the domain Status type is draft|booked|in_transit|delivered|cancelled, and the adapter Shipment.status is a plain string with seed values such as created, at_customs and delayed. The seven tracking values therefore live in a new src/tracking/sequence.ts.

2. Run in freight/: pnpm install, then pnpm test, and confirm the new TrackingService and panel tests pass together with the existing suites.
passed: `pnpm install`, then `pnpm test` in freight/ (env -u CLAUDECODE -u AI_AGENT): Test Files 9 passed (9), Tests 86 passed (86), including the existing Shell, domain, adapter and mock suites and the new simulator and panel tests.

3. Run pnpm build in freight/ (includes tsc type checking) and confirm it succeeds.
passed: `pnpm build` (tsc -b && vite build) succeeded: 34 modules transformed, built in about 190 ms.

4. Run the TrackingService unit tests with the fake clock and confirm cases (a)-(i) from the plan, including the multi-threshold advance, the mid-sequence seeded shipment, the Delivered no-op and the determinism-after-reset comparison.
passed: src/tracking/trackingSimulator.test.ts uses the fake simulated clock and covers (a) through (i) plus cancelled shipments; all 10 tests passed in the full run. This includes the multi-threshold advance with exact timestamps, the mid-sequence seeded shipment, the Delivered no-op with no save, and the determinism-after-reset deep-equal comparison.

5. Run the panel component test in jsdom: advance by 24 hours adds events and shows feedback, Reset restores the seed state, and invalid hours shows an error.
passed: src/features/demo/DemoControlsPanel.test.tsx (jsdom, React Testing Library), 7 tests passed. The default 24-hour advance gives 'No change', and a later advance adds events and shows 'N tracking events added'. Reset restores the seed events and the clock to 2026-01-01. Hours 0, -5 and empty show the alert and disable Advance.

6. Start pnpm dev and load the Tracking route in headless Chromium, using the panel to advance time and reset, and capture a screenshot of the panel for the PR.
passed: Ran `pnpm dev --port 5199` and drove /tracking in headless Chromium with Playwright. Advancing 48 hours showed '3 tracking events added' and time 2026-01-03. Advancing 200 hours showed '21 tracking events added' and 77 events. Reset showed 'Demo data reset', time 2026-01-01 and 53 events. Screenshots saved under /state/artifacts.

Frontend verification: captured
Started the real app with pnpm dev and drove /tracking in headless Chromium. The screenshots show the Demo controls panel after Advance time and after Reset data, including simulated time, event count and feedback text.