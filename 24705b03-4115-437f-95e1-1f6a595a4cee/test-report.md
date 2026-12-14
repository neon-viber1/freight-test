With CLAUDECODE and AI_AGENT unset, in freight/: three new ownership tests in BookingFlow.test.tsx (owner sees the booking, a different Shipper gets not-found, a Dispatcher sees it) pass. The bookings folder ran 14 of 14 passing. The full pnpm test run passed 299 of 299 (31 files). pnpm build (tsc -b && vite build) succeeded. I did not run the new non-owner test against the unfixed code, and I did not reproduce the leak at the base revision before changing it. The finding was confirmed by reading the code: the page called getByReference with no owner check.

1. First check: on current main, confirm whether the prerequisites exist (freight/package.json, src/adapters/index.ts, src/mock/, domain model, Quotes page). Record what is missing; if missing, report blocked and do not implement.
passed: Prerequisites exist on the branch: freight/package.json, src/adapters, src/mock, the domain model and the Quotes page. Nothing is missing.

2. cd freight && pnpm install && pnpm test: new unit, service and component tests pass alongside existing tests.
passed: pnpm install, then pnpm test: 31 files, 299 tests passed.

3. cd freight && pnpm build (includes tsc type-check) succeeds.
passed: pnpm build (tsc -b && vite build) succeeded.

4. Run the booking tests in jsdom (Vitest) covering: happy path, missing pickup window (all three variants), end before start, sequential references, reset, frozen price immutability.
passed: The booking tests in jsdom (Vitest) passed: happy path, missing pickup window variants, end before start, sequential references, reset, frozen price, plus the 3 new ownership tests. They are part of the 299 passing tests.

5. git status/diff review confirms changes are only under freight/.
passed: git status shows changes only under freight/. I removed the stray .pnpm-store directory that pnpm created at the repo root.

Frontend verification: not_applicable
The change adds an owner check and a not-found state to the confirmation page. It is covered by component tests that render the real App and routes, and the layout is unchanged. I did not capture a screenshot.