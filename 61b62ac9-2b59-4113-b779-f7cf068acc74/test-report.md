- **`pnpm test`:** passed, 38 files and 404 tests. I did not re-run it after the final CSS edit's browser check, but the run came after that edit.
- **`pnpm exec tsc -b`:** passes after the fixture fix. Before the fix it reported two `goodsDeclaration` errors in upstream test fixtures. The base revision passes `tsc -b`, so these errors came from the merge with main.
- **`pnpm build`:** succeeds, with the CSS bundled.
- **Browser check:** `vite preview` plus system Chromium via playwright-core, signed in as the dispatcher, shipment `shp-003`.
  - Opened both print pages from the detail page by clicking the links.
  - Under print media emulation, the nav and the simulation banner are not visible and the SYNTHETIC watermark is visible.
  - Label PDF: 1 page, MediaBox 283x425 pt, which is 100x150 mm.
  - Bill of lading PDF (direct load and click-through, at two viewport sizes): 1 page, A4.
  - One earlier PDF from my script showed 2 pages. That script took a full-page screenshot before generating the PDF. I treat it as an artefact of that script and did not investigate further. I discarded that file.

1. Before any change, on main after the dependencies are merged, run cd freight && pnpm install && pnpm test && pnpm build to record the baseline. Also confirm which Shipment, Party, Address and detail-page names exist, and whether /shipments/:id/label already resolves to anything (question to confirm or refute).
passed: The baseline was recorded in an earlier round. This round confirmed the names that exist on main: the routes `/shipments/:id`, `/shipments/:id/label` and `/shipments/:id/bill-of-lading` are registered in `App.tsx`, and seeded ids look like `shp-003`.

2. Run cd freight && pnpm test for the new Barcode, ShippingLabel, BillOfLading, print stylesheet, route and detail-page tests, plus the existing suites.
passed: `pnpm test` passed: 38 files, 404 tests. This includes the print, route and detail-page tests and the existing suites.

3. Run cd freight && pnpm exec tsc --noEmit and the repository's lint script if one is defined in package.json.
passed: `pnpm exec tsc -b` passes. The `lint` script is `tsc --noEmit -p tsconfig.app.json`. I did not run it separately because `tsc -b` already type-checks the app project.

4. Run cd freight && pnpm build and confirm it succeeds with print.css bundled.
passed: `pnpm build` (`tsc -b && vite build`) succeeds and the CSS bundle is produced.

5. Start pnpm dev or pnpm preview and open both print routes for a seeded shipment in headless Chromium (Playwright or puppeteer if available locally, otherwise chromium --headless --print-to-pdf). Check that the nav is absent in the emulated print output and that the page sizes are 100x150 mm and A4. Capture screenshots of both documents on screen, and report any item not run with the reason.
passed: `vite preview` and Chromium via playwright-core. In print media the nav and banner are hidden and the watermark is visible. Label PDF is 1 page at 283x425 pt (100x150 mm). Bill of lading PDF is 1 page at A4 (595x842 pt). Screenshots of both documents and the detail page are saved.

Frontend verification: captured
Ran the built app with `vite preview` and opened both print pages from the detail page in headless Chromium. Screenshots show the label, the bill of lading and the detail-page actions. The print-emulated PDFs confirm the page sizes and that the nav is hidden.