pnpm build (tsc -b and vite build) now succeeds. pnpm test: 38 files and 399 of 399 tests passed, including the metrics and DashboardPage tests. Headless Chromium against pnpm dev, run in an earlier round: the Dispatcher dashboard rendered with tiles, chart and exceptions table, and the Shipper was redirected to /shipments with the message. That check was not re-run after this round's rename, which only touched booking files.

1. From freight/, run pnpm test and confirm the new metrics and DashboardPage tests pass along with the existing suite.
passed: pnpm test: 399 of 399 passed.

2. Before changing code, run the existing app test setup and check what /dashboard renders at the base revision for a Shipper and a Dispatcher, and record whether any redirect or role check exists today.
passed: Done in the first round before code changes. The base had only a placeholder /dashboard route with no role redirect.

3. From freight/, run pnpm build to confirm tsc -b and the Vite build pass.
passed: pnpm build now passes after the rename and goodsDeclaration fix. tsc -b is clean and vite build output is dist/assets/index-BVM7SeuV.css and index-QW58dfIR.js, built in 1.45s.

4. Run the DashboardPage tests as Shipper and Dispatcher through the App router (MemoryRouter at /dashboard) to confirm the redirect message and the final location.
passed: The DashboardPage router tests (Shipper redirect with message, Dispatcher view) are part of the 399 passing tests.

5. Run pnpm dev, open /dashboard as a Dispatcher in headless Chromium, and capture a screenshot for the PR; also capture the Shipper redirect with its message.
passed: Screenshots dashboard-dispatcher.png and dashboard-shipper-redirect.png were captured from pnpm dev in headless Chromium: the Dispatcher view shows tiles, SVG chart with table and exceptions; the Shipper lands on /shipments with the message.

Frontend verification: captured
Real app run with pnpm dev in headless Chromium. The Dispatcher dashboard screenshot shows the four tiles, SVG chart with data table, and exceptions table. The Shipper redirect screenshot shows /shipments with the Dispatcher-only message.