Run with CLAUDECODE and AI_AGENT unset; the repo has no CI workflow, so I used the project scripts. After the timestamp fix, `pnpm test` passes 264 tests and `pnpm build` (tsc -b plus vite build) succeeds. A new regression test raises an exception at the initial clock (2026-01-01) on shp-003, whose latest event is later, and checks both the event and the notification are dated at that latest event time. The detail-page test no longer advances the clock first, so it now covers the initial-clock case. The earlier dev-server screenshots are retained, and the source change in this round does not affect what they show.

1. First, at the base revision run `pnpm test` in freight/ and confirm the existing suite passes, and check whether any raise-exception or notification feature already exists (expected: none).
passed: At the base revision `pnpm test` passed 240 tests; grep found no raise-exception or notification code.

2. Run `pnpm test` in freight/ for new tests: simulator test (raiseException adds one event with status delay/customs_hold/delivery_attempt_failed and occurredAt from the fake clock, one notification for owner, progress status unchanged, then advanceTime continues the sequence without skipping or repeating; unknown/delivered (shp-007)/cancelled (shp-009) ids are no-ops).
passed: src/tracking/exceptions.test.ts passes: one event and one owner notification per type, progress unchanged, sequence intact after advanceTime, no-ops for unknown/shp-007/shp-009, plus the new initial-clock timestamp test.

3. Store tests: unreadCount per owner (shp-001 exception -> shipper@demo.test count 1, dispatcher@demo.test 0; shp-002 exception -> dispatcher 1), markRead decrements to 0, markRead with another owner's id is a no-op, markAllRead, list filter by type, newest first, reset clears.
passed: src/notifications/notificationStore.test.ts (5 tests) passes: per-owner unread counts, markRead, cross-owner no-op, markAllRead, type filter, newest first, reset.

4. Component tests with Testing Library as Shipper and Dispatcher via sessionStorage key 'freight.session': bell badge shows '1' after raising, Inbox 'Mark as read' updates the bell to no badge, filter select shows only Customs hold items and ?type=customs_hold deep link works, invalid ?type shows all, empty states.
passed: src/notifications/notifications.test.tsx (7 tests) passes: bell badge, mark as read, type filter, ?type= deep link, invalid type, empty states.

5. Detail page test: after raising Customs hold on shp-003 the timeline's first item has class timeline-exception and badge text 'Customs hold'; normal events lack the class.
passed: ShipmentDetailPage.test.tsx raise test passes at the initial clock with no advanceTime: first timeline item has timeline-exception and badge 'Customs hold'; other items lack the class.

6. Run `pnpm build` in freight/ (tsc -b and vite build) and `pnpm test` once more to confirm type-check and full suite pass; optionally run `pnpm dev` and capture screenshots of the header bell, Inbox page and highlighted timeline for the PR.
passed: `pnpm build` succeeded and the final `pnpm test` passed 264/264. Screenshots of the bell, Inbox and highlighted timeline were captured earlier from the dev server.

Frontend verification: captured
Earlier in this run I ran the real app with vite in headless Chromium and captured the bell badge, the Inbox with filter and mark-as-read, and the highlighted timeline. This round only changes the exception timestamp, which was covered by tests rather than new screenshots.