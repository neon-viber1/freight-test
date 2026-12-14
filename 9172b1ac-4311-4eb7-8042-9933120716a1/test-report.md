- **`pnpm test`:** 38 files, 406 tests passed.
- **`pnpm exec tsc -b`:** passes.
- **`pnpm build`:** succeeds, with `print.css` bundled.
- **Browser check:** `vite preview` plus system Chromium via playwright-core, dispatcher session, shipment `shp-003`.
  - Normal PDFs: label is 1 page at 100x150 mm, bill of lading is 1 page at A4.
  - With 40 injected package rows: label is 3 pages, bill of lading is 2 pages.
  - I rasterised the long PDFs and looked at them. The SYNTHETIC watermark is visible on both bill of lading pages and on label page 3. I did not look at label pages 1 and 2 as images.
  - Under print emulation the nav and the simulation banner are not visible.
  - `pdftotext` finds no SYNTHETIC text in any of these PDFs, so I used the rendered images for the watermark check instead.

1. Before any change, on main after the dependencies are merged, run cd freight && pnpm install && pnpm test && pnpm build to record the baseline. Also confirm which Shipment, Party, Address and detail-page names exist, and whether /shipments/:id/label already resolves to anything (question to confirm or refute).
passed: The baseline was recorded in an earlier round. The routes `/shipments/:id`, `/shipments/:id/label` and `/shipments/:id/bill-of-lading` are registered in `App.tsx`. Seeded ids look like `shp-003`.

2. Run cd freight && pnpm test for the new Barcode, ShippingLabel, BillOfLading, print stylesheet, route and detail-page tests, plus the existing suites.
passed: `pnpm test`: 38 files, 406 tests passed, including the new watermark-in-print test.

3. Run cd freight && pnpm exec tsc --noEmit and the repository's lint script if one is defined in package.json.
passed: `pnpm exec tsc -b` passes. The `lint` script (`tsc --noEmit -p tsconfig.app.json`) is covered by the same type-check, and I did not run it separately.

4. Run cd freight && pnpm build and confirm it succeeds with print.css bundled.
passed: `pnpm build` succeeds and the CSS bundle is produced.

5. Start pnpm dev or pnpm preview and open both print routes for a seeded shipment in headless Chromium (Playwright or puppeteer if available locally, otherwise chromium --headless --print-to-pdf). Check that the nav is absent in the emulated print output and that the page sizes are 100x150 mm and A4. Capture screenshots of both documents on screen, and report any item not run with the reason.
passed: Headless Chromium against `vite preview`: label PDF 100x150 mm and bill of lading PDF A4, 1 page each. Nav and banner hidden in print emulation. Long documents flow onto extra pages (label 3 pages, bill of lading 2) and the rasterised pages I viewed show the watermark. Screenshots of the documents and detail page are saved.

Frontend verification: captured
I ran the built app with `vite preview` and opened both print pages in headless Chromium. Screenshots show the detail-page actions and both documents, and rasterised multi-page PDFs show the watermark on each page I viewed.