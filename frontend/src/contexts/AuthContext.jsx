import {useCallback, useMemo, useState } from 'react'
import { authSessionKey } from '../lib/constants.js'
import { ROLES, roleDashboardPaths } from '../lib/roles.js'
import { storage } from '../lib/storage.js'
import { withDefaultFacultyProfile } from '../lib/facultyProfile.js'
import { withDefaultStudentProfile } from '../lib/studentProfile.js'
import { withDefaultAdminProfile } from '../lib/adminProfile.js'
import { AuthContext } from './authContext.js'

const storedSession = storage.get(authSessionKey)

function withRoleDefaults(user) {
  if (!user) {
    return user
  }
  let updatedUser = user
  if (user.role === ROLES.student) {
    updatedUser = withDefaultStudentProfile(user)
  } else if (user.role === ROLES.faculty) {
    updatedUser = withDefaultFacultyProfile(user)
  } else if (user.role === ROLES.admin) {
    updatedUser = withDefaultAdminProfile(user)
  }

  // Load persistent photo if available
  try {
    const photos = JSON.parse(localStorage.getItem('campus_connect_persistent_photos') || '{}')
    if (updatedUser.email && photos[updatedUser.email.toLowerCase()]) {
      if (!updatedUser.profile) {
        updatedUser.profile = {}
      }
      updatedUser.profile.photo = photos[updatedUser.email.toLowerCase()]
    }
  } catch (e) {
    console.error('Failed to load persistent photo:', e)
  }

  return updatedUser
}

const defaultSession = storedSession?.user
  ? { ...storedSession, user: withRoleDefaults(storedSession.user) }
  : storedSession || null

export function AuthProvider({ children }) {
  const [session, setSession] = useState(defaultSession)

  const login = useCallback(async ({ email, password }) => {
    try {
      const response = await fetch('http://localhost:8081/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      if (!response.ok) {
        const errorMsg = await response.json().then(d => d.message).catch(() => 'Invalid email or password.')
        throw new Error(errorMsg)
      }

      const data = await response.json()
      const role = data.role?.toLowerCase()

      const baseUser = {
        id: data.registrationNo || 'user',
        name: data.email?.split('@')[0] || 'User',
        email: data.email,
        role,
      }

      const nextSession = {
        token: data.token,
        user: withRoleDefaults(baseUser),
      }

      storage.set(authSessionKey, nextSession)
      setSession(nextSession)
      return roleDashboardPaths[role] || roleDashboardPaths[ROLES.student]
    } catch (networkError) {
      throw new Error(networkError.message || 'Authentication error.')
    }
  }, [])

  const logout = useCallback(() => {
    storage.remove(authSessionKey)
    setSession(null)
  }, [])

  const updateProfile = useCallback((updates) => {
    setSession((current) => {
      if (!current?.user) {
        return current
      }

      const { profile: profileUpdates, ...userUpdates } = updates
      const nextSession = {
        ...current,
        user: {
          ...current.user,
          ...userUpdates,
          profile: profileUpdates
            ? { ...current.user.profile, ...profileUpdates }
            : current.user.profile,
        },
      }

      // Save to persistent photos storage as well
      if (profileUpdates && current.user.email) {
        try {
          const photos = JSON.parse(localStorage.getItem('campus_connect_persistent_photos') || '{}')
          if (profileUpdates.photo) {
            photos[current.user.email.toLowerCase()] = profileUpdates.photo
          } else if (profileUpdates.photo === null) {
            delete photos[current.user.email.toLowerCase()]
          }
          localStorage.setItem('campus_connect_persistent_photos', JSON.stringify(photos))
        } catch (e) {
          console.error('Failed to save persistent photo:', e)
        }
      }

      storage.set(authSessionKey, nextSession)
      return nextSession
    })
  }, [])

  const value = useMemo(
    () => ({
      session,
      user: session?.user || null,
      token: session?.token || null,
      role: session?.user?.role || null,
      isAuthenticated: Boolean(session?.token),
      login,
      logout,
      updateProfile,
    }),
    [login, logout, session, updateProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
