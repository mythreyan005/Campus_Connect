export const defaultFacultyProfile = {
  employeeId: 'FAC-2048',
  department: 'Computer Science and Engineering',
  designation: 'Assistant Professor',
  phone: '+91 98765 33012',
  office: 'Block C, Room 312, Northbridge University',
}

export function withDefaultFacultyProfile(user) {
  return {
    ...user,
    profile: {
      ...defaultFacultyProfile,
      ...user?.profile,
    },
  }
}
