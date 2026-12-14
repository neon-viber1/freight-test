Base: pnpm install --frozen-lockfile OK, pnpm test 12/12 passed, src/domain absent. After the change: pnpm test 54/54 passed (4 files), pnpm build (tsc -b && vite build) passed, pnpm vitest run src/domain 42 passed with the 25, 25.1, 0.5, 0.51 and 1.01 boundary cases passing. git diff --stat shows only freight/README.md, plus the new untracked freight/src/domain/.

1. In freight/ run `pnpm install --frozen-lockfile` and `pnpm test` at the base revision and record that the existing suite passes. Check whether the domain module is absent (src/domain does not exist).
passed: At base, pnpm install --frozen-lockfile succeeded and pnpm test gave 2 files / 12 tests passed. ls src/domain: No such file or directory.

2. Run `pnpm test` in freight/ after the change. All new tests in src/domain/chargeableWeight.test.ts and src/domain/validation.test.ts, plus the existing Shell and adapters tests, must pass.
passed: pnpm test: 4 files, 54 tests passed, including the new domain tests plus Shell and adapters.

3. Run `pnpm build` in freight/ (tsc -b && vite build) to confirm strict type-checking and no unused locals.
passed: pnpm build ran tsc -b and vite build successfully (built in 201ms).

4. Run `pnpm vitest run src/domain` and confirm the boundary cases listed above (25, 25.1, 0.5, 0.51, 1.01) appear and pass.
passed: pnpm vitest run src/domain: 42 passed. Verbose output lists the 25 stays 25, 25.1 to 25.5, 0.5 stays 0.5, 0.51 to 1 and 1.01 to 1.5 cases.

5. Run `git diff --stat` to confirm that only freight/src/domain/** (and optionally freight/README.md) changed.
passed: git diff --stat: freight/README.md | 1 +. The new files are untracked under freight/src/domain/. The stray .pnpm-store created by install was removed.

Frontend verification: not_applicable
Pure domain logic and unit tests with no rendered output.