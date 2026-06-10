import { Outlet } from 'react-router'
import { ProtectedRoute } from './ProtectedRoute.jsx'

export function GuestOnlyRoutes() {
  return (
    <ProtectedRoute guestOnly>
      <Outlet />
    </ProtectedRoute>
  )
}
