After the merge, `pnpm exec vitest run` passed 35 files and 345 tests, including cutoff.test.ts, bookingActions.test.ts and BookingActions.test.tsx. `pnpm exec tsc --noEmit` was clean and `pnpm build` succeeded. `pnpm test run` does not work in this repo: it passes "run" as a file filter and finds no tests, so I used `pnpm exec vitest run`. Shell commands ran with CLAUDECODE and AI_AGENT unset. The screenshot came from a temporary jsdom render of ShipmentDetailPage at exactly 4 hours before pickup, served through headless Chromium; the temporary test is deleted. I did not capture a cancelled-state screenshot. The component tests cover the cancelled row, the inline reason error and the list visibility.

1. First, on the base revision, check whether freight/ exists on main with the merged KAN-26, KAN-32 and KAN-34 code (ls freight/src/adapters/index.ts and the booking feature files); if not, report that the work is blocked and do not implement.
passed: freight/ exists on the merged main, with adapters, the booking domain, shipment detail page and booking creation code. The conflict merge produced the dependency code, so work proceeded.

2. In freight/: pnpm install, then pnpm test run, covering the new cutoff, cancel-reason, service and component tests with the boundary cases at exactly 4 hours (−1ms, exactly, +1ms).
passed: `pnpm install` ran, then `pnpm exec vitest run`: 35 files and 345 tests passed. The cutoff boundary tests (−1ms, exactly 4h, +1ms) are in cutoff.test.ts and passed.

3. In freight/: pnpm exec tsc --noEmit (or the repo's typecheck script) and pnpm build to confirm the types compile.
passed: `pnpm exec tsc --noEmit` reported no errors and `pnpm build` completed (vite built in 333ms).

4. Run the component tests in jsdom (Vitest) to verify the disabled reason text, the inline cancel error and the visibility of the cancelled row; if a dev server is available, capture a screenshot of the detail page showing the disabled state and the cancelled state via headless Chromium.
passed: The jsdom component tests in BookingActions.test.tsx passed. They cover the disabled reason text, the inline cancel reason error, and the cancelled shipment still showing in the list. The screenshot /state/artifacts/booking-cutoff-disabled.png shows the detail page with Edit and Cancel disabled and 'Changes are closed within 4 hours of the pickup window start.' displayed.

Frontend verification: captured
Screenshot of the shipment detail page shows disabled Edit and Cancel buttons with the 4-hour reason text. It was rendered in jsdom with the repo's stylesheet and captured in headless Chromium, not from the running dev server.