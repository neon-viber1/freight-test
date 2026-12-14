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

- `src/components/` – navigation shell (Quotes, Bookings, Shipments, Tracking, Dashboard) and the Simulation banner shown on every route.
- `src/adapters/` – TypeScript interfaces (`ShipmentRepository`, `QuoteService`, `TrackingService`, `Clock`) and shared types, exported from `src/adapters/index.ts`. The adapters index stays type-only.
- `src/domain/` – pure domain models (Shipment, Package, Party, Address, Booking, Status), validation returning field-level errors, and the chargeable-weight calculator, exported from `src/domain/index.ts`.
- `src/mock/` – synthetic fixtures (4 carriers, 12 locations, 3 service levels, 15 shipments), a seeded ID generator and an in-memory `ShipmentRepository` with `create`, `update` and `resetDemoData()`. Other mock services belong to later stories.
