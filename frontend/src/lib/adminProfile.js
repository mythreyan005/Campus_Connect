export const defaultAdminProfile = {
  employeeId: 'ADM-9001',
  department: 'Administration',
  designation: 'System Administrator',
  phone: '+91 98765 44001',
  office: 'Block A, Room 101, Main Office',
}

export function withDefaultAdminProfile(user) {
  return {
    ...user,
    profile: {
      ...defaultAdminProfile,
      ...user?.profile,
    },
  }
}
