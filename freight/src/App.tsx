import { Navigate, Route, Routes } from 'react-router-dom'
import { RequireSession } from './components/RequireSession'
import { NAV_ITEMS, Shell } from './components/Shell'
import { SignIn } from './components/SignIn'
import { ShipmentsPage } from './shipments/ShipmentsPage'

export function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route path="/signin" element={<SignIn />} />
        <Route element={<RequireSession />}>
          <Route index element={<Navigate to="/quotes" replace />} />
          <Route path="/shipments" element={<ShipmentsPage />} />
          {NAV_ITEMS.filter((item) => item.to !== '/shipments').map((item) => (
            <Route key={item.to} path={item.to} element={<h1>{item.label}</h1>} />
          ))}
        </Route>
        <Route path="*" element={<h1>Not found</h1>} />
      </Route>
    </Routes>
  )
}
