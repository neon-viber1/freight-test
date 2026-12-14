import { Navigate, Route, Routes } from 'react-router-dom'
import { AddressBook } from './components/AddressBook'
import { RequireSession } from './components/RequireSession'
import { RateCardAdmin } from './components/RateCardAdmin'
import { RequireRole } from './components/RequireRole'
import { NAV_ITEMS, Shell } from './components/Shell'
import { SignIn } from './components/SignIn'
import { ShipmentDetailPage } from './shipments/ShipmentDetailPage'
import { TrackPage } from './features/track/TrackPage'
import { ShipmentsPage } from './shipments/ShipmentsPage'
import { ShippingLabelPage } from './features/print/ShippingLabel'
import { BillOfLadingPage } from './features/print/BillOfLading'
import { InboxPage } from './notifications/InboxPage'
import { TrackingPage } from './features/demo/TrackingPage'
import { QuotesPage } from './features/quotes/QuotesPage'

function routeElement(to: string, label: string) {
  if (to === '/quotes') return <QuotesPage />
  if (to === '/tracking') return <TrackingPage />
  return <h1>{label}</h1>
}

export function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route path="/signin" element={<SignIn />} />
        <Route path="/track" element={<TrackPage />} />
        <Route element={<RequireSession />}>
          <Route index element={<Navigate to="/quotes" replace />} />
          <Route path="/shipments" element={<ShipmentsPage />} />
          <Route path="/shipments/:id" element={<ShipmentDetailPage />} />
          <Route path="/shipments/:id/label" element={<ShippingLabelPage />} />
          <Route path="/shipments/:id/bill-of-lading" element={<BillOfLadingPage />} />
          <Route path="/inbox" element={<InboxPage />} />
          <Route path="/addresses" element={<AddressBook />} />
          {NAV_ITEMS.filter((item) => item.to !== '/shipments' && item.to !== '/addresses').map((item) => (
            <Route key={item.to} path={item.to} element={routeElement(item.to, item.label)} />
          ))}
          <Route element={<RequireRole role="Dispatcher" />}>
            <Route path="/rates" element={<RateCardAdmin />} />
          </Route>
        </Route>
        <Route path="*" element={<h1>Not found</h1>} />
      </Route>
    </Routes>
  )
}
