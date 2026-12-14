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
pnpm build     # type-check (tsc -b) and build to dist/
pnpm preview   # serve the production build locally
```

## Layout

- `src/components/` – navigation shell (Quotes, Bookings, Shipments, Tracking, Dashboard, Address book), the `AddressBook` page (`/addresses`: list, add, edit, delete with confirmation, per signed-in user) and the reusable `AddressPicker` and the Simulation banner shown on every route.
- `src/adapters/` – TypeScript interfaces (`ShipmentRepository`, `QuoteService`, `TrackingService`, `Clock`) and shared types, exported from `src/adapters/index.ts`. The adapters index stays type-only.
- `src/auth/` – demo users, `sessionStorage` session helpers, `SessionProvider` and the `useSession` hook.
- `src/domain/` – pure domain models (Shipment, Package, Party, Address, Booking, Status), validation returning field-level errors, and the chargeable-weight calculator, exported from `src/domain/index.ts`.
- `src/mock/` – synthetic fixtures (4 carriers, 12 locations, 3 service levels, 15 shipments), a seeded ID generator and an in-memory `ShipmentRepository` with `create`, `update` and `resetDemoData()`. An in-memory per-user address book (`addressBookRepository`: every call is scoped by the owner's username and validated with the domain validators) is also reset by `resetDemoData()`. Other mock services belong to later stories.

## Demo login

Sign in at `/signin` with one of two fixed, synthetic demo users (simulation only; there are no real accounts or passwords):

| Role | Email | Password |
| --- | --- | --- |
| Shipper | `shipper@demo.test` | `demo-shipper` |
| Dispatcher | `dispatcher@demo.test` | `demo-dispatcher` |

A successful sign-in routes to Bookings. Any failed attempt shows the same "Invalid email or password" message. The session is kept in `sessionStorage` (survives reload, cleared on sign-out or when the tab closes); the header shows the current user and role with a Sign out button. Roles are display-only for now.
