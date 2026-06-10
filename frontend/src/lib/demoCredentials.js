import { ROLES } from './roles.js'

export const adminLogin = {
  email: 'admin@demo.com',
  password: 'admin123',
  role: ROLES.admin,
  name: 'Sajahan',
}

export function authenticateDemoUser(email, password) {
  const normalizedEmail = String(email || '').trim().toLowerCase()

  // 1. Check custom uploaded users from localStorage first (credentials depend on Excel/CSV sheet)
  try {
    const uploadedUsersRaw = localStorage.getItem('uploaded_users')
    if (uploadedUsersRaw) {
      const uploadedUsers = JSON.parse(uploadedUsersRaw)
      if (Array.isArray(uploadedUsers)) {
        const found = uploadedUsers.find(
          (u) =>
            String(u.email || '').trim().toLowerCase() === normalizedEmail &&
            String(u.password || '') === password
        )
        if (found) {
          return {
            email: found.email,
            name: found.name || found.email.split('@')[0],
            role: found.role,
            password: found.password,
          }
        }
      }
    }
  } catch (e) {
    console.error('Error authenticating uploaded user from localStorage:', e)
  }

  // 2. Fall back to static admin credential for bootstrapping the admin panel
  if (normalizedEmail === adminLogin.email && password === adminLogin.password) {
    return adminLogin
  }

  return null
}
