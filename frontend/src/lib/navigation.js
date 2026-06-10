import { routePaths } from '../app/router/routePaths.js'

const authPrefixes = [routePaths.auth, routePaths.login, routePaths.register, routePaths.forgotPassword]

export function getPostLoginPath(fromLocation, fallback) {
  const pathname = fromLocation?.pathname

  if (!pathname) {
    return fallback
  }

  const isAuthRoute = authPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))

  return isAuthRoute ? fallback : pathname
}
