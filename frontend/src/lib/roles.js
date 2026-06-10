export const ROLES = {
  student: 'student',
  faculty: 'faculty',
  admin: 'admin',
}

export const roleLabels = {
  [ROLES.student]: 'Student',
  [ROLES.faculty]: 'Faculty',
  [ROLES.admin]: 'Admin',
}

export const roleDashboardPaths = {
  [ROLES.student]: '/student',
  [ROLES.faculty]: '/faculty',
  [ROLES.admin]: '/admin',
}

export function inferRoleFromEmail(email) {
  const localPart = String(email || '')
    .trim()
    .split('@')[0]
    ?.toLowerCase()

  if (localPart === ROLES.faculty || localPart?.startsWith('faculty.')) {
    return ROLES.faculty
  }

  if (localPart === ROLES.admin || localPart?.startsWith('admin.')) {
    return ROLES.admin
  }

  return ROLES.student
}
