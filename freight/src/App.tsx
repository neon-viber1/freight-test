import { Navigate, Route, Routes } from 'react-router-dom'
import { NAV_ITEMS, Shell } from './components/Shell'
import { TrackingPage } from './features/demo/TrackingPage'

export function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Navigate to="/quotes" replace />} />
        {NAV_ITEMS.map((item) => (
          <Route key={item.to} path={item.to} element={item.to === '/tracking' ? <TrackingPage /> : <h1>{item.label}</h1>} />
        ))}
        <Route path="*" element={<h1>Not found</h1>} />
      </Route>
    </Routes>
  )
}
