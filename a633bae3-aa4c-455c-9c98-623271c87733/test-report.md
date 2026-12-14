Baseline on unmodified main: 240 tests passed and the build succeeded. After the change, `pnpm test` passed 254 tests in 25 files, including 14 new tests in `src/features/print/`. `pnpm build` (`tsc -b` plus vite) succeeded and bundled print.css. Chromium headless against `pnpm preview` showed nav, banner and toolbar `display:none` in print emulation. PDF page sizes were 283x425 pt (100x150 mm) and 595x842 pt (A4), one page each. Screenshots were captured for the label, bill of lading and detail page. The package.json has no lint script. Test runs used `env -u CLAUDECODE -u AI_AGENT`. I did not record the Node or pnpm version, and the repository has no CI config to match against.

1. Before any change, on main after the dependencies are merged, run cd freight && pnpm install && pnpm test && pnpm build to record the baseline. Also confirm which Shipment, Party, Address and detail-page names exist, and whether /shipments/:id/label already resolves to anything (question to confirm or refute).
passed: The worktree base lacked freight/, so I checked out main (98b87d6) from the remote. Baseline `pnpm install && pnpm test && pnpm build` gave 240 tests passed and a successful build. Existing names: Shipment, Party, Address and Package in src/domain/types.ts. MockShipment is in src/mock/types.ts. ShipmentDetailPage is in src/shipments/ShipmentDetailPage.tsx. deriveParties, derivePackages and carrierName are in src/shipments/detail.ts. /shipments/:id/label did not exist before; only /shipments/:id was routed.

2. Run cd freight && pnpm test for the new Barcode, ShippingLabel, BillOfLading, print stylesheet, route and detail-page tests, plus the existing suites.
passed: `pnpm test`: 25 files and 254 tests passed. New tests cover the barcode, label and bill of lading content, optional fields, print routes, not-found and role scoping, the no-print classes, detail page links, and print.css rules.

3. Run cd freight && pnpm exec tsc --noEmit and the repository's lint script if one is defined in package.json.
passed: `pnpm exec tsc -b`, which the build also runs, reported no errors. Root `tsc --noEmit` is a no-op here because tsconfig.json has `files: []`. package.json defines no lint script, so no lint was run.

4. Run cd freight && pnpm build and confirm it succeeds with print.css bundled.
passed: `pnpm build` succeeded (tsc -b && vite build). The CSS bundle grew from 3.15 kB to about 4.8 kB, which includes print.css.

5. Start pnpm dev or pnpm preview and open both print routes for a seeded shipment in headless Chromium (Playwright or puppeteer if available locally, otherwise chromium --headless --print-to-pdf). Check that the nav is absent in the emulated print output and that the page sizes are 100x150 mm and A4. Capture screenshots of both documents on screen, and report any item not run with the reason.
passed: `pnpm preview` plus headless /usr/bin/chromium driven by puppeteer-core. In print emulation nav, banner and toolbar were display:none and the watermark stayed visible. The label article measured 100 mm wide and the bill of lading 210 mm. PDF MediaBox values were 282.96x425.04 pt (100x150 mm) and 594.96x841.92 pt (A4), one page each. Screen screenshots of both documents and the detail page are in artifacts.

Frontend verification: captured
Ran the built app with `pnpm preview` in headless Chromium and captured screenshots of the label, bill of lading and detail page with the print links. Print emulation PDFs confirmed the hidden chrome and the page sizes.