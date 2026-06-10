import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../../hooks/useAuth.js'
import { roleDashboardPaths } from '../../lib/roles.js'
import { routePaths } from './routePaths.js'

export function ProtectedRoute({ children, guestOnly = false }) {
  const { isAuthenticated, role } = useAuth()
  const location = useLocation()

  if (guestOnly && isAuthenticated) {
    return <Navigate replace to={roleDashboardPaths[role] || routePaths.home} />
  }

  if (!guestOnly && !isAuthenticated) {
    return <Navigate replace state={{ from: location }} to={routePaths.login} />
  }

  return children
}
