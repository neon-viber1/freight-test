# Freight portal

A standalone React + TypeScript demo of a freight booking and tracking portal. It is a **simulation**: all data is synthetic and no real carrier, payment or tracking integrations exist.

## Prerequisites

- Node.js (LTS)
- [pnpm](https://pnpm.io/)

## Commands

Run from this `freight/` directory:

```sh
pnpm install   # install dependencies
pnpm dev       # start the Vite dev server
pnpm test      # run the Vitest suite once
pnpm e2e       # run the Playwright end-to-end journeys (headless Chromium)
pnpm build     # type-check (tsc -b) and build to dist/
pnpm preview   # serve the production build locally
```

See [RUNBOOK.md](RUNBOOK.md) for the demo script, roles, data reset and how to run the end-to-end tests.

## Layout

- `src/components/` – navigation shell (Quotes, Bookings, Shipments, Tracking, Dashboard, Address book, plus Rate card for Dispatchers), the `AddressBook` page (`/addresses`: list, add, edit, delete with confirmation, per signed-in user), the reusable `AddressPicker`, the Dispatcher-only `/rates` rate card admin page (`RateCardAdmin`, guarded by `RequireRole`) and the Simulation banner shown on every route.
- `src/adapters/` – TypeScript interfaces (`ShipmentRepository`, `QuoteService`, `TrackingService`, `Clock`) and shared types, exported from `src/adapters/index.ts`. The adapters index stays type-only.
- `src/auth/` – demo users, `sessionStorage` session helpers, `SessionProvider` and the `useSession` hook.
- `src/domain/` – pure domain models (Shipment, Package, Party, Address, Booking, Status), validation returning field-level errors, and the chargeable-weight calculator, exported from `src/domain/index.ts`.
- `src/mock/` – synthetic fixtures (4 carriers, 12 locations, 3 service levels, 15 shipments), a seeded ID generator and an in-memory `ShipmentRepository` with `create`, `update` and `resetDemoData()`. An in-memory per-user address book (`addressBookRepository`: every call is scoped by the owner's username and validated with the domain validators) is also reset by `resetDemoData()`. `rateCardStore` is a mutable, resettable copy of the seed rate card (base rates and fuel surcharge percent) that quotes should read via `rateCardStore.get()`; `resetDemoData()` also resets it. Other mock services belong to later stories.
- `src/dashboard/` – the Dispatcher-only Dashboard (`/dashboard`): four KPI tiles, a plain-SVG bar chart of shipments by status (with `aria-label`s on bars and an adjacent data table as text alternative) and an exceptions table. `computeDashboardMetrics` is a pure function over repository shipments and tracking events. KPIs: *in transit* = status `in_transit`, `at_customs` or `delayed`; *delivered on time* = share of delivered shipments whose Delivered event is at or before the ETA (`—` when none); *open exceptions* = exception events on shipments not delivered or cancelled; *bookings today* = shipments created on the simulated clock's UTC date.
- `src/shipments/` – the Shipments page (`/shipments`): status chips, search by reference or consignee, sortable columns and 10-per-page pagination. State lives in the URL query string (`status`, `q`, `sort`, `dir`, `page`); Shippers see only shipments they own, Dispatchers see all. `query.ts` holds the pure parse/serialize/filter logic.
- `src/features/bookings/` – "Book this quote" flow: `/quotes/book` review step (shipper reference, pickup contact, pickup window) and `/bookings/:reference/confirmation`. `createBookingFromQuote` validates with `validateBookingInput` (`src/domain/booking.ts`) before writing, then creates a `booked` shipment and a Confirmed booking with the quote price copied onto it. References (`FRT-000001`, `FRT-000002`, ...) come from `mockBookingRepository` and restart on `resetDemoData()`.
- `src/notifications/` – the in-app notification store (`createNotificationStore`, shared `demoNotifications`), the header `NotificationBell` and the `/inbox` page (`InboxPage`).

## Demo login

Sign in at `/signin` with one of two fixed, synthetic demo users (simulation only; there are no real accounts or passwords):

| Role | Email | Password |
| --- | --- | --- |
| Shipper | `shipper@demo.test` | `demo-shipper` |
| Dispatcher | `dispatcher@demo.test` | `demo-dispatcher` |

A successful sign-in routes to Bookings. Any failed attempt shows the same "Invalid email or password" message. The session is kept in `sessionStorage` (survives reload, cleared on sign-out or when the tab closes); the header shows the current user and role with a Sign out button. The `/rates` rate card admin page is Dispatcher-only (Shippers see an access-denied message); the `/dashboard` page is also Dispatcher-only, but Shippers are redirected to `/shipments` with a message; other routes do not yet depend on the role.

## Tracking simulator and demo controls

`src/tracking/` holds a deterministic tracking simulator (`createTrackingSimulator`) that implements `TrackingService` and moves each shipment forward along `Booked → Picked up → Departed origin → In transit → Arrived destination hub → Out for delivery → Delivered`, one step at a time, never skipping or repeating a step. `Delivered` is terminal: further advances are no-ops and write nothing. Cancelled shipments are not simulated.

- The simulator takes an injected `Clock` (`AdvanceableClock`) and the shipment repository; it never reads the real time. The demo uses `createSimulatedClock()`, which starts at `2026-01-01T00:00:00.000Z` and only moves when advanced. Tests use the same clock as a fake.
- `advanceTime(hours)` advances the clock and appends every event that became due. `hours` must be a finite number greater than 0, otherwise a `RangeError` is thrown. `processShipment(id)` runs the same logic for one shipment.
- Event timestamps are the shipment's `createdAt` plus a fixed offset, and event ids come from a seeded generator, so the same inputs always give the same events. Seeded shipments continue from their current status (`delayed` is treated as In transit, `at_customs` as Arrived destination hub).

| Status | Hours after `createdAt` |
| --- | --- |
| Booked | 0 |
| Picked up | 4 |
| Departed origin | 8 |
| In transit | 24 |
| Arrived destination hub | 72 |
| Out for delivery | 80 |
| Delivered | 90 |

The **Demo controls** panel on the Tracking route advances the simulated time by a number of hours (default 24) and resets the demo data (`resetDemoData()`, simulator events and clock).

## Shipment detail

`/shipments/:id` (reachable from the reference links in the shipments list) shows a shipment's Summary, Parties, Packages and a vertical Timeline of tracking events, newest first, each with a status badge. Unknown ids show a "Shipment not found" state with a link back to the list. Shippers can only open their own shipments; anyone else's id shows the same not-found state. Seeded shipments have no structured parties or packages, so the Parties and Packages sections are derived deterministically (synthetic data).

## Public tracking

`/track` is reachable without signing in. Enter a tracking number (a shipment reference such as `REF-001`, case-insensitive) to see its status, last location and event timeline. Only those fields are shown, never consignee or address data. A malformed number and an unknown number show different messages. Code lives in `src/features/track/`.

## Exceptions and notifications

The simulator can raise `Delay`, `Customs hold` and `Delivery attempt failed` exceptions with `raiseException(shipmentId, type)` (or the **Raise exception** form in Demo controls). Each raise appends exactly one timeline event with the exception as its status and creates exactly one notification for the shipment's owner (`ownerUsername`). The event is dated with the simulated clock, or the shipment's latest event time if that is later, so it always shows at the top of the timeline. Progress is untouched, so the normal sequence continues unchanged. Unknown, delivered and cancelled shipments are a no-op. Exceptions are only raised on request, never automatically by `advanceTime`.

The header bell shows the signed-in user's unread count (no badge at 0) and links to `/inbox`, which lists that user's notifications newest first with **Mark as read**, **Mark all as read** and a **Filter by type** select kept in the URL as `?type=` (an unknown value means All). Exception events are highlighted on the shipment timeline. `resetDemo()` clears notifications together with the simulated events.

## Accessibility

- A "Skip to main content" link is the first tab stop on every page and moves focus to `<main id="main-content">`.
- Below 640 px the navigation collapses behind a **Menu** button (`aria-expanded`, `aria-controls="main-nav"`). It toggles with Enter/Space and closes on Escape, link click and route change. At 640 px and wider the nav is always visible.
- Interactive controls show a `:focus-visible` outline.
- Every form control has a programmatic label. Field errors use `role="alert"`, with `aria-invalid="true"` and `aria-describedby` pointing at the error. Failed submits move focus to the first invalid field in the address book.
- `src/a11y.test.tsx` checks landmarks, accessible names and error announcements with Testing Library role queries.
