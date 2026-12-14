import { Navigate, Route, Routes } from 'react-router-dom'
import { RequireSession } from './components/RequireSession'
import { NAV_ITEMS, Shell } from './components/Shell'
import { SignIn } from './components/SignIn'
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
        <Route element={<RequireSession />}>
          <Route index element={<Navigate to="/quotes" replace />} />
          {NAV_ITEMS.map((item) => (
            <Route key={item.to} path={item.to} element={routeElement(item.to, item.label)} />
          ))}
        </Route>
        <Route path="*" element={<h1>Not found</h1>} />
      </Route>
    </Routes>
  )
}
