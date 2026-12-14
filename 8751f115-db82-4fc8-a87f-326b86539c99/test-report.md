Base: pnpm test passed (2 files, 12 tests) and freight/src/mock did not exist. After the change: pnpm test passed (5 files, 28 tests) and pnpm build (tsc -b and vite build) succeeded. Both were run with CLAUDECODE and AI_AGENT unset. No CI configuration exists in the repo.

1. Check at the base revision whether freight/src/mock/ already exists and whether the adapters index still exports no runtime values (run pnpm test in freight/), recording the result before changing anything.
passed: At base, freight/src/mock was absent. pnpm test passed with 12 tests, and adapters.test.ts asserts the index has no runtime exports.

2. Add freight/src/mock/idGenerator.test.ts covering: same seed gives the same first 5 ids; different seeds differ; reset() replays the sequence; ids match /^shp-[0-9a-f]{8}$/.
passed: idGenerator.test.ts has 4 passing tests: same seed repeats, different seeds differ, reset replays, ids match /^shp-[0-9a-f]{8}$/.

3. Add freight/src/mock/fixtures.test.ts covering: carriers length 4, locations length 12, service levels exactly ['Economy','Standard','Express'], shipments length 15 with unique ids, at least 5 distinct statuses, and every shipment origin/destination in the locations and carrierId/customerId present in the fixtures.
passed: fixtures.test.ts has 3 passing tests covering counts, unique ids, at least 5 statuses and reference integrity.

4. Add freight/src/mock/shipmentRepository.test.ts with tests for: list returns 15 seeded shipments; getById hit and miss (undefined); create assigns a deterministic id and a createdAt from an injected fixed Clock and is visible in list (16); update merges the patch, keeps the id even if the patch contains one, and returns undefined for an unknown id without adding it; save inserts and replaces; returned objects mutated by the caller do not change the store.
passed: shipmentRepository.test.ts has passing tests for list, getById hit and miss, create (deterministic id, clock createdAt, 16 items), update (merge, id kept, unknown id returns undefined), save upsert, and mutation isolation.

5. In the same test file, the reset test: snapshot structuredClone(await repo.list()), then create, update an existing shipment, save another and mutate a returned object, then call resetDemoData() and assert list() toEqual the snapshot. Also assert that a create after reset yields the same id as the first create on a fresh repository. Cover the top-level resetDemoData() on the singleton the same way.
passed: The reset tests pass: after create, update, save and mutating a returned object, resetDemoData() gives a list equal to the snapshot. A create after reset yields the same id as the first create on a fresh repository. The singleton and top-level resetDemoData() are covered the same way.

6. Run pnpm test and pnpm build (tsc -b and vite build) in freight/ and confirm both succeed, including the existing adapters.test.ts and Shell.test.tsx.
passed: pnpm test passed with 5 files and 28 tests, including adapters.test.ts and Shell.test.tsx. pnpm build passed (tsc -b and vite build).

Frontend verification: not_applicable
The change is data and repository logic with no rendered UI.