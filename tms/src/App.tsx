import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { Dashboard } from './pages/Dashboard'
import { Board } from './pages/Board'
import { ShipmentDetail } from './pages/ShipmentDetail'
import { Customers } from './pages/Customers'
import { Fleet } from './pages/Fleet'

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Dashboard />} />
        <Route path="shipments" element={<Board />} />
        <Route path="shipments/:id" element={<ShipmentDetail />} />
        <Route path="customers" element={<Customers />} />
        <Route path="fleet" element={<Fleet />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
