pnpm test: 18 files, 173 tests passed. This includes the new detail.test.ts and ShipmentDetailPage.test.tsx, plus the existing ShipmentsPage, Shell and trackingSimulator tests. pnpm build (tsc -b and vite build) succeeded. A headless Chromium run against vite preview captured the REF-007 detail page and the not-found state.

1. At the base revision, render App at /shipments/shp-001 with a dispatcher session in a throwaway Vitest test and record whether it shows the catch-all 'Not found' heading (confirm or refute that the route is missing).
passed: At the base, a throwaway Vitest test rendered App at /shipments/shp-001 with a dispatcher session. The only heading was 'H1:Not found', so the route was missing. The test was deleted afterwards.

2. Run pnpm test in freight/ and confirm the new detail.test.ts and ShipmentDetailPage.test.tsx pass: newest-first ordering for REF-007 and REF-003 with exact badge texts, empty events for REF-009, unknown id not-found, shipper scoping (shp-001 visible, shp-002 not-found), dispatcher sees all, and after demoTracking.advanceTime the extra events appear at the top.
passed: pnpm test: all new tests pass. REF-007 timeline is Delivered, Out for delivery, Arrived destination hub, In transit, Departed origin, Picked up, Booked. REF-003 is In transit, Departed origin, Picked up, Booked. REF-009 shows 'No tracking events yet.'. An unknown id shows not-found. Shipper sees shp-001 and gets not-found for shp-002. A Dispatcher sees shp-002 after advanceTime(100), with 'In transit' at the top. The advanceTime test uses 100 hours rather than 24 because shp-002 is not due for any new event until the clock passes about 80 hours.

3. Run pnpm test for the whole suite to confirm ShipmentsPage.test.tsx, Shell.test.tsx and trackingSimulator tests are unaffected by the Link change and new route.
passed: Full suite: 18 files, 173 tests, all passed, including ShipmentsPage, Shell and trackingSimulator tests.

4. Run pnpm build in freight/ (tsc -b and vite build) to confirm type correctness.
passed: pnpm build ran tsc -b and vite build; the build completed ('built in 222ms').

5. Manually start pnpm dev is not required; instead capture a screenshot of the detail page rendered in headless Chromium via pnpm preview or the Vite dev server for /shipments/shp-007 (after sign-in as dispatcher) and of the not-found state, and attach them to the PR.
passed: Headless Chromium (/usr/bin/chromium via playwright-core) against vite preview with a dispatcher session captured /shipments/shp-007 and /shipments/nope. Screenshots are in /state/artifacts.

Frontend verification: captured
Screenshots from the real built app in headless Chromium show the REF-007 detail page (Summary, Parties, Packages, Timeline with badges) and the not-found state.