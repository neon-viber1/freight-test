Node v22.24.0, pnpm 9.14.2, run with CLAUDECODE and AI_AGENT unset. pnpm install --frozen-lockfile succeeded. pnpm test: 14 files, 132 tests passed (including the new publicTracking and TrackPage tests). pnpm build (tsc -b && vite build) passed, and pnpm exec tsc --noEmit passed. package.json has no lint script. In headless system Chromium against vite preview, I loaded /track with an empty sessionStorage. It stayed on /track with no redirect, and the found, malformed and not-found states rendered and were captured.

1. Question to confirm or refute first: on the current main, does visiting /track already resolve to a page, and does a signed-out visit to a protected route redirect? Run the app tests, or render the router in a Vitest test, with an empty sessionStorage, and record what happens.
passed: Before my change, App.tsx had no /track route. A signed-out visit to a protected route redirects to /signin; the new test 'still redirects signed-out visits to protected routes to sign-in' renders /tracking with empty sessionStorage and gets the Sign in heading. Baseline run: not executed, answered from the App.tsx source. After my change, /track renders signed out (test and browser check).

2. In freight/ run pnpm install --frozen-lockfile, then pnpm test. Unit tests: isWellFormedTrackingNumber accepts a seeded number and rejects '', '   ', 'abc', a number with an extra character and a number with a wrong prefix; toPublicTracking returns exactly the allow-listed keys; lookupTracking returns malformed, not-found and found for the three kinds of input.
passed: pnpm install --frozen-lockfile succeeded. pnpm test: 132/132 passed. publicTracking.test.ts: accepts REF-001 and '  ref-012 '; rejects '', '   ', 'abc', 'REF-0011x', 'REF-001 REF-002', wrong prefix XYZ-001, 'REF-' and 'REF-01'. toPublicTracking keys equal the allow-list exactly. lookupTracking returns malformed, not-found and found.

3. Component test with Testing Library, rendering TrackPage in a MemoryRouter at /track with no session: enter a seeded tracking number, assert the status, the last location and the timeline items; then assert that document.body.textContent does not contain the seeded consignee name, address street, city or postal code of that shipment (read them from the seed fixtures in the test).
passed: TrackPage.test.tsx: REF-007 shows Delivered, last location Hamburg, and 7 timeline items from Booked to Delivered. document.body.textContent contains neither the consignee name (Example Imports Ltd, read from the fixtures) nor the customer id. The fixtures hold no address, city or postal code for consignees.

4. Component test: enter a malformed value and an unknown well-formed value; assert that each shows a different message and that neither shows shipment data.
passed: TrackPage.test.tsx: 'abc' shows the malformed message; REF-999 shows the not-found message and the malformed message is gone. Neither shows status or location data.

5. Component test using the fake Clock from KAN-35: advance time, re-run the lookup and assert that the timeline grows in order and that Delivered is shown as the final state.
passed: TrackPage.test.tsx: with the simulated clock and tracking simulator, REF-002 starts with 1 event. After advanceTime(90) it shows In transit with more than 1 item. After advanceTime(100) it shows 7 items in order with Delivered last and as the status.

6. Run pnpm build and pnpm exec tsc --noEmit (or the lint script defined in package.json, if it exists) in freight/; both must pass.
passed: pnpm build passed (tsc -b && vite build, built in 307ms). pnpm exec tsc --noEmit exited with no errors. There is no lint script.

7. Run the dev server or a headless Chromium check against the Vite preview, load /track while signed out, and capture a screenshot of the found, malformed and not-found states for the PR.
passed: Playwright driving /usr/bin/chromium against vite preview at /track with sessionStorage length 0 and no redirect. Screenshots saved for the found (REF-007), malformed (abc) and not-found (REF-999) states.

Frontend verification: captured
Ran vite preview and loaded /track signed out in headless Chromium. Captured screenshots of the found timeline (no personal data), the malformed message and the not-found message.