import { DashboardLayout } from '../../components/layout/DashboardLayout.jsx'
import { ProtectedRoute } from './ProtectedRoute.jsx'
import { RoleBasedRoute } from './RoleBasedRoute.jsx'

export function DashboardRoute({ role }) {
  return (
    <ProtectedRoute>
      <RoleBasedRoute allowedRoles={[role]}>
        <DashboardLayout />
      </RoleBasedRoute>
    </ProtectedRoute>
  )
}
