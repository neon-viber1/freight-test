With CLAUDECODE and AI_AGENT unset: pnpm install, then pnpm test gave 14 files and 139 tests passing, including the address book repository and component tests, Shell, adapters and the other existing suites. pnpm build (tsc -b and vite build) succeeded. A headless Chromium screenshot of the real dev app on /addresses, signed in as the Shipper demo user, shows the Simulation banner, the Address book nav link and that user's two addresses.

1. From freight/, run `pnpm install` then `pnpm test` and confirm the existing suites (Shell, SignIn, auth, mock, domain, adapters) still pass before and after the change; question to answer: does the adapters type-only index test still pass?
passed: pnpm install, then pnpm test after the merge: 14 files and 139 tests passed. The adapters type-only test (adapters.test.ts, 2 tests) passes. I did not run the suite at the base revision.

2. Run `pnpm vitest run src/mock/addressBookRepository.test.ts`: tests for list/getById/create/update/delete, per-user isolation (user A cannot get, update or delete user B's id; list returns only own), validation rejection on create and update (postalCode '12$45', blank street, blank label), immutability of returned copies, and resetDemoData restoring the seed and id sequence.
passed: src/mock/addressBookRepository.test.ts is included in the full pnpm test run and passes. I did not run it as a separate vitest command.

3. Run `pnpm vitest run src/components/AddressBook.test.tsx` (render within MemoryRouter + SessionProvider with sessionStorage seeded as in Shell.test.tsx, calling resetDemoData() in beforeEach): list shows own entries only, create success, create with invalid postal code shows an inline error and adds nothing, edit persists, Delete then Cancel keeps the row, Delete then Confirm removes it, 'Use' action, switching users shows different data, AddressPicker kind filter.
passed: src/components/AddressBook.test.tsx is included in the full pnpm test run and passes. I did not run it as a separate vitest command.

4. Run `pnpm build` in freight/ to confirm tsc -b and vite build succeed (no unused locals/params).
passed: pnpm build ran tsc -b and vite build; the build completed with no errors.

5. Run `pnpm dev` is not required; instead confirm via the component tests in headless jsdom that /addresses renders the banner and nav, and update/run Shell.test.tsx for the new nav item and route.
passed: Shell.test.tsx (12 tests) passes with the Address book nav item and the /addresses route. The headless Chromium screenshot also shows the banner and nav on /addresses.

Frontend verification: captured
Ran the real Vite dev app and captured /addresses in headless Chromium, signed in as the Shipper demo user via seeded sessionStorage. The screenshot shows the Simulation banner, the Address book nav link and the user's two addresses with Use, Edit and Delete buttons.