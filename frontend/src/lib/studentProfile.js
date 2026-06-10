export const defaultStudentProfile = {
  program: 'B.Tech Cryptography, Semester VI',
  phone: '+91 98765 24110',
  address: 'Hostel C, Room 214, Northbridge University Campus',
  registerNumber: '21CS045',
}

export function withDefaultStudentProfile(user) {
  return {
    ...user,
    profile: {
      ...defaultStudentProfile,
      registerNumber: user.id || defaultStudentProfile.registerNumber,
      ...user?.profile,
    },
  }
}
