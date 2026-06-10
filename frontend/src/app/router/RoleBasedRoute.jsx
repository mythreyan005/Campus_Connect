import { Navigate } from 'react-router'
import { useAuth } from '../../hooks/useAuth.js'
import { routePaths } from './routePaths.js'

export function RoleBasedRoute({ allowedRoles, children }) {
  const { role } = useAuth()

  if (!role || !allowedRoles.includes(role)) {
    return <Navigate replace to={routePaths.login} />
  }

  return children
}
