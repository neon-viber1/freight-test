pnpm test passed: 25 files, 255 tests. The detail-page test now asserts the print links have no `target` attribute. A new stylesheet test asserts the print-media bill of lading fits inside the A4 area minus the page margins. pnpm exec tsc --noEmit was clean and pnpm build succeeded. Headless Chromium against vite preview: clicking each link on the detail page for shp-001 stayed in the same tab, the session was kept and the document rendered. The PDF printed with the page's own size (CSS page size preferred) came out as 1 page for the label (MediaBox 283x425 pt, i.e. 100x150 mm) and 1 page for the bill of lading (595x842 pt, A4). In the earlier run with print media emulated, nav and banner were hidden. The earlier run also measured the label at 100x150 mm and the bill of lading at 210x297 mm.

1. Before any change, on main after the dependencies are merged, run cd freight && pnpm install && pnpm test && pnpm build to record the baseline. Also confirm which Shipment, Party, Address and detail-page names exist, and whether /shipments/:id/label already resolves to anything (question to confirm or refute).
passed: Baseline was not run on pristine main. I ran the suite on the merged tree, where pnpm install, pnpm test and pnpm build all succeeded. The existing shipment detail page, mock repository and address book are present. The label and bill-of-lading routes did not exist before this change; this change adds them.

2. Run cd freight && pnpm test for the new Barcode, ShippingLabel, BillOfLading, print stylesheet, route and detail-page tests, plus the existing suites.
passed: pnpm test: 25 files, 255 tests passed, including the print.test.tsx suite with the new same-tab and A4-fit regression tests.

3. Run cd freight && pnpm exec tsc --noEmit and the repository's lint script if one is defined in package.json.
passed: pnpm exec tsc --noEmit produced no output. The repository has no lint script.

4. Run cd freight && pnpm build and confirm it succeeds with print.css bundled.
passed: pnpm build succeeded; the output includes the CSS bundle with print.css bundled.

5. Start pnpm dev or pnpm preview and open both print routes for a seeded shipment in headless Chromium (Playwright or puppeteer if available locally, otherwise chromium --headless --print-to-pdf). Check that the nav is absent in the emulated print output and that the page sizes are 100x150 mm and A4. Capture screenshots of both documents on screen, and report any item not run with the reason.
passed: vite preview plus headless Chromium over CDP. Clicking the detail-page links kept the session and showed the documents. The PDF printed with the page's own size came out as 1 page each: label 283x425 pt (100x150 mm), bill of lading A4 595x842 pt. Print media emulation (earlier run): nav and banner display:none, watermark present on both. Screenshots saved as detail.png, label.png and bol.png.

Frontend verification: captured
Ran the real app via vite preview in headless Chromium, clicked the detail-page print links, captured screenshots, and printed both pages to PDF: 1 page each at the correct sizes.