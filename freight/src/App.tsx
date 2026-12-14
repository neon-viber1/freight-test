import { Navigate, Route, Routes } from 'react-router-dom'
import { RequireSession } from './components/RequireSession'
import { RateCardAdmin } from './components/RateCardAdmin'
import { RequireRole } from './components/RequireRole'
import { NAV_ITEMS, Shell } from './components/Shell'
import { SignIn } from './components/SignIn'

export function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route path="/signin" element={<SignIn />} />
        <Route element={<RequireSession />}>
          <Route index element={<Navigate to="/quotes" replace />} />
          {NAV_ITEMS.map((item) => (
            <Route key={item.to} path={item.to} element={<h1>{item.label}</h1>} />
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
