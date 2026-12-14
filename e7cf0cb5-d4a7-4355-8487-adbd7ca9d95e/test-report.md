After `pnpm install`, `pnpm test` passed 416 of 416. `pnpm build` (`tsc -b` and `vite build`) passed. Under `pnpm dev` in headless Chromium, the Dispatcher at /dashboard saw tiles of 7 in transit, 67% on time, 0 open exceptions and 0 bookings today. The Shipper ended at /shipments with the message "The dashboard is only available to Dispatchers."

1. From freight/, run pnpm test and confirm the new metrics and DashboardPage tests pass along with the existing suite.
passed: `pnpm test` in freight/: 416 of 416 passed, including the metrics and DashboardPage tests.

2. Before changing code, run the existing app test setup and check what /dashboard renders at the base revision for a Shipper and a Dispatcher, and record whether any redirect or role check exists today.
passed: Checked in the first round before any code change. The base had only a placeholder /dashboard route and no Shipper redirect or role check on it.

3. From freight/, run pnpm build to confirm tsc -b and the Vite build pass.
passed: `pnpm build` runs `tsc -b` and `vite build` cleanly. This needed the duplicate `goodsDeclaration` keys removed from the two booking test files; I did not run a before/after comparison on the base.

4. Run the DashboardPage tests as Shipper and Dispatcher through the App router (MemoryRouter at /dashboard) to confirm the redirect message and the final location.
passed: The DashboardPage tests run through the App router at /dashboard as Shipper and Dispatcher, and they are among the 416 passing tests.

5. Run pnpm dev, open /dashboard as a Dispatcher in headless Chromium, and capture a screenshot for the PR; also capture the Shipper redirect with its message.
passed: `pnpm dev` and headless Chromium with a seeded session. The Dispatcher at /dashboard shows the tiles and chart. The Shipper ends at /shipments with the message. Screenshots: /state/artifacts/dispatcher.png and shipper.png.

Frontend verification: captured
I ran the real app with pnpm dev and captured full-page screenshots in headless Chromium. One shows the Dispatcher dashboard and the other shows the Shipper redirect with its message.