Baseline pnpm install and pnpm test passed (28 tests, 5 files). After the change, pnpm test passed 46 tests in 7 files: auth, SignIn and the updated Shell tests. pnpm build (tsc -b && vite build) passed with no type errors. I ran the dev server in headless Chromium: a bad login showed the inline error, a Dispatcher login routed to /bookings, and after a reload the header still showed 'Dana Dispatcher (Dispatcher)'. Screenshots are saved. I ran tests and builds with CLAUDECODE and AI_AGENT unset.

1. Before changes, run `pnpm install` then `pnpm test` in freight/ and confirm the baseline suite passes (Shell, mock, adapters tests).
passed: In freight/: pnpm install, then pnpm test. 5 files, 28 tests passed (Shell, mock, adapters).

2. Run `pnpm test` in freight/ and confirm the new auth and SignIn tests (success for both roles, three failure variants with identical message, reload persistence, sign-out clearing, corrupt storage, guard redirect) and the updated Shell tests pass.
passed: pnpm test: 46 tests passed in 7 files. auth.test.tsx has 10 tests: authenticate success for both roles and 3 failures, persist/restore/sign-out, failed sign-in, 2 corrupt-storage cases, hook outside the provider. SignIn.test.tsx has 7 tests: both roles, identical error across 3 failure kinds, guard redirect, reload restore, sign-out. Shell.test.tsx has 11 tests, including the new /signin banner test.

3. Run `pnpm build` in freight/ (tsc -b && vite build) and confirm no type errors (noUnusedLocals is enabled).
passed: pnpm build ran tsc -b and vite build with no type errors, and the build succeeded.

4. Run `pnpm dev` headless-free check is not needed; instead confirm via the SignIn tests with jsdom that submit flows route to the Bookings heading.
passed: The jsdom SignIn tests submit valid Shipper and Dispatcher credentials and assert the 'Bookings' heading. I also ran the real dev server in headless Chromium: login ended at /bookings and the header showed the user and role.

5. Review `git diff --stat` to confirm all changes are under freight/ and README lists the same credentials as demoUsers.ts.
passed: git status shows changes only under freight/. I removed the stray .pnpm-store that pnpm install created at the repo root. The README table matches demoUsers.ts (shipper@demo.test/demo-shipper, dispatcher@demo.test/demo-dispatcher). I did not run git diff --stat.

Frontend verification: captured
Ran the Vite dev app in headless Chromium and captured the sign-in error state and the signed-in Bookings page after a reload, with the header showing user and role.