# Freight demo runbook

All data is synthetic and held in memory; the app shows a Simulation banner on every page. Run everything from this `freight/` directory.

## Setup

```sh
pnpm install
pnpm exec playwright install chromium   # once, for the end-to-end tests (add --with-deps on Linux CI)
pnpm dev                                # http://localhost:5173
```

## Roles

| Role | Email | Password | Can do |
| --- | --- | --- | --- |
| Shipper | `shipper@demo.test` | `demo-shipper` | Quote, book, edit/cancel own bookings, see own shipments and notifications. |
| Dispatcher | `dispatcher@demo.test` | `demo-dispatcher` | Everything above across all shipments, plus the Rate card (`/rates`), which Shippers cannot open ("Access denied"). |

`/track` is public and needs no sign-in.

## Demo script

Use in-app links rather than reloading the page between steps, because a reload resets the data (see Data reset).

1. Open `/signin` and sign in as the Shipper. You land on **Bookings** and the header shows "Sam Shipper (Shipper)".
2. Open **Quotes**. Choose Origin Rotterdam, Destination Hamburg, today as the Ready date, and one package of 10 x 10 x 10 cm and 10 kg. Select **Get quotes**. On the seed rates the Standard total is `EUR 13.44`.
3. Select **Book this quote (Standard)**. Enter a Shipper reference (for example `REF-900`), a Pickup contact name, a Pickup contact phone or email, a pickup window starting more than 4 hours ahead, HS code `847130` and Declared value `1000`, then **Confirm booking**. The first booking after a reset is `FRT-000001`; the confirmation page reads "Booking FRT-000001 confirmed" with status Confirmed.
4. Open **Track a shipment** (public). A shipper reference in the form `REF-nnn` is the tracking number; `REF-900` shows status Booked. A malformed number and an unknown number show different messages. Consignee names are never shown.
5. Open **Tracking** (Demo controls), set Hours to advance (default 24) and select **Advance time**; look up the number again to see new timeline events.
6. On **Tracking**, choose Shipment `REF-004` (owned by the Shipper), Exception type Delay, and **Raise exception**. The bell shows "Notifications, 1 unread". Open the **Inbox**, use **Filter by type**, **Mark as read**, and **View shipment** to see the exception highlighted in the timeline. Only the owner of the shipment is notified, so the Dispatcher's inbox stays empty.
7. Cancel: open the booking from **Shipments**, select **Cancel booking**, try a reason shorter than 5 characters (inline error), then `Customer changed plans` and **Confirm cancellation**. The booking shows Cancelled with the reason, Edit and Cancel are disabled with an explanation, and the shipment stays in the list. Cancel and edit are only available while the pickup window starts more than 4 hours ahead.
8. Sign out and sign in as the Dispatcher. Open **Rate card**, set "Rotterdam – Hamburg Standard rate (EUR/kg)" to `2.00` and **Save** ("Rate card saved"; a negative value shows "must not be negative"). Open **Quotes** with the same package: the Standard total is now `EUR 22.40`. Return to **Rate card** and select **Reset to seed** to restore `1.20` and `EUR 13.44`.

## Data reset

- Reloading the page (or opening a URL directly) resets all in-memory data: bookings, shipments, tracking events, notifications, the address book, the rate card and booking references (back to `FRT-000001`). The session is kept per browser tab in `sessionStorage`, so you stay signed in after a reload.
- **Tracking** > Demo controls > **Reset data** resets shipments, tracking events, the simulated clock and notifications without reloading.
- **Rate card** > **Reset to seed** restores only the rate card.
- Signing out clears the session, not the data.

## Tests

```sh
pnpm test   # Vitest unit and component tests (does not run e2e/)
pnpm e2e    # Playwright journeys, headless Chromium, starts pnpm dev on port 5173 if needed
```

The journeys in `e2e/` cover login, quote, book, track, cancel, exception notification and the Dispatcher rate edit. Each test loads a fresh page, so it starts from the seed data and `FRT-000001`, and they do not depend on each other. Use `pnpm exec playwright test --headed` only for debugging. The tests do not use visual snapshot comparison; they assert on roles, labels and text. Failure artifacts go to `test-results/` (git-ignored). If your browsers live in a non-default location, set `PLAYWRIGHT_BROWSERS_PATH` for both the install and the run.
