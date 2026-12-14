pnpm install, then pnpm test with CLAUDECODE and AI_AGENT unset: 11 files and 112 tests pass, including the new query.test.ts, ShipmentsPage.test.tsx and the extended fixtures.test.ts. pnpm build (tsc -b and vite build) succeeds. I ran the dev server and captured screenshots with headless Chromium. I did not read .github/workflows and did not record the Node version used.

1. At the base revision, render /shipments as the signed-in Shipper through the App entry (the Shell.test.tsx pattern) and check whether it shows anything other than the 'Shipments' heading, for example a table; record what is actually rendered.
passed: At the base revision I rendered /shipments as the signed-in Shipper through App with a temporary probe test (since deleted). main innerHTML was exactly '<h1>Shipments</h1>' with 0 tables.

2. Run `pnpm install` then `pnpm test` in freight/: all new query.test.ts and ShipmentsPage.test.tsx cases plus the existing suites pass.
passed: pnpm install, then pnpm test: 11 test files and 112 tests pass, with no failures.

3. query.test.ts: scoping (Shipper gets 5 rows, Dispatcher gets 15); status filter; case-insensitive search by reference ('ref-00') and by consignee ('demo traders'); a search matching neither; the service sort order Economy<Standard<Express; route sort; eta sort desc; tie-break by reference; page 2 of 15 holds 5 rows; page clamped (99 → last page, 0 or abc → 1); parseQuery drops invalid status, sort and dir; serializeQuery omits defaults and round-trips.
passed: src/shipments/query.test.ts passes. It covers scoping (Shipper 5 rows, Dispatcher 15), status filter, case-insensitive search by 'ref-00' and 'demo traders', a no-match search, service order, route sort, eta desc, reference tie-break, page 2 holding 5 rows, clamping, and parseQuery/serializeQuery dropping invalid values, omitting defaults and round-tripping.

4. ShipmentsPage.test.tsx: clicking the 'delayed' chip filters rows and sets ?status=delayed with aria-pressed=true; typing in search updates ?q=; clicking the Reference header toggles aria-sort and ?sort=&dir=; Next shows page 2 with 5 rows for the Dispatcher and Previous returns; combined filter+search+sort; changing the filter while on page 2 resets to page 1; deep link /shipments?status=delivered&sort=eta&dir=desc&page=1 renders the matching view; a Shipper never sees REF-002 even via ?q=REF-002; empty state shows the message and Reset filters restores all rows and clears the URL query; the 'Shipments' heading is still present.
passed: src/shipments/ShipmentsPage.test.tsx passes with 11 tests. It covers the delayed chip with aria-pressed and ?status=delayed, search updating ?q=, header sort toggling aria-sort and ?dir=, Next/Previous with 5 rows on page 2, combined filter+search+sort, page reset on filter change, the deep link, invalid params, Shipper scoping including ?q=REF-002, and the empty state with Reset filters clearing the URL. The Shipments heading is still present.

5. Run `pnpm build` in freight/ to check the types (tsc -b) and the production build.
passed: pnpm build: tsc -b and vite build succeeded; the production bundle was emitted.

6. Run `pnpm dev` and capture screenshots of /shipments with headless Chromium (a populated Dispatcher view, a filtered Shipper view and the empty state) for the PR, if a Chromium binary is available in the worker.
passed: Ran pnpm dev on port 5199 and captured screenshots with the system Chromium via playwright-core: Dispatcher populated view, Shipper filtered view (status=in_transit, sorted by ETA descending) and the empty state (?q=REF-002 as Shipper). I opened only the Shipper filtered screenshot; it shows 1 row, the in_transit chip pressed and the ETA ▼ header, and the other two were not viewed.

Frontend verification: captured
Ran the real app with pnpm dev and captured headless Chromium screenshots of /shipments for the Dispatcher populated view, the Shipper filtered view and the empty state.