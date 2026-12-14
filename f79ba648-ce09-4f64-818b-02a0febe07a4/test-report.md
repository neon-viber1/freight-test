With CLAUDECODE and AI_AGENT unset: pnpm exec tsc --noEmit and pnpm lint were clean, pnpm test passed (30 files, 291 tests) and pnpm build succeeded. Then I ran the Vite dev server and drove headless Chromium with playwright-core. As shipper@demo.test I opened shp-001, clicked "Print label" and "Print bill of lading", and took screenshots. Emulating print media, the nav was not visible on either page. The page.pdf output with preferCSSPageSize was one page each: label MediaBox 282.96x425.04 pt (about 100x150 mm) and bill of lading 594.96x841.92 pt (A4).

1. Before any change, on main after the dependencies are merged, run cd freight && pnpm install && pnpm test && pnpm build to record the baseline. Also confirm which Shipment, Party, Address and detail-page names exist, and whether /shipments/:id/label already resolves to anything (question to confirm or refute).
passed: Baseline and name confirmation were done in earlier rounds. On the merged tree, pnpm install, pnpm test and pnpm build all succeeded.

2. Run cd freight && pnpm test for the new Barcode, ShippingLabel, BillOfLading, print stylesheet, route and detail-page tests, plus the existing suites.
passed: pnpm test: 30 files and 291 tests passed, including the Barcode, label, bill of lading, print stylesheet, route and detail page tests.

3. Run cd freight && pnpm exec tsc --noEmit and the repository's lint script if one is defined in package.json.
passed: pnpm exec tsc --noEmit and pnpm lint (tsc --noEmit -p tsconfig.app.json) both exited with no errors.

4. Run cd freight && pnpm build and confirm it succeeds with print.css bundled.
passed: pnpm build succeeded. The output included dist/assets/index-*.css at 6.62 kB, which contains print.css.

5. Start pnpm dev or pnpm preview and open both print routes for a seeded shipment in headless Chromium (Playwright or puppeteer if available locally, otherwise chromium --headless --print-to-pdf). Check that the nav is absent in the emulated print output and that the page sizes are 100x150 mm and A4. Capture screenshots of both documents on screen, and report any item not run with the reason.
passed: Vite dev server plus headless Chromium (playwright-core, /usr/bin/chromium). Both routes for shp-001 rendered. In print emulation the nav was hidden. PDFs were one page each, at 100x150 mm for the label and A4 for the bill of lading. Screenshots are saved to /state/artifacts and listed in the artifacts array.

Frontend verification: captured
I ran the real app in dev mode, signed in as the demo shipper, opened both print pages from the detail page, and captured screenshots of both documents. Print emulation showed the nav hidden and produced single-page PDFs at 100x150 mm and A4.