export const adminSummary = [
  { label: 'Active users', value: '1,482', note: 'Students, faculty, and admins' },
  { label: 'Courses offered', value: '6', note: 'Current subject catalog' },
  { label: 'Departments', value: '3', note: 'Academic departments' },
  { label: 'Permission groups', value: '4', note: 'Student, faculty, admin, and manager access' },
]

export const adminTasks = [
  { item: 'Approve new faculty account', owner: 'Administrator', due: 'Today', status: 'Pending' },
  { item: 'Verify student profile updates', owner: 'Administrator', due: '20 May', status: 'In review' },
  { item: 'Review permission changes', owner: 'Administrator', due: '22 May', status: 'Draft' },
  { item: 'Check credential audit', owner: 'Administrator', due: '24 May', status: 'Pending' },
]

export const adminUsers = [
  {
    id: 'USR-1001',
    name: 'Mythreyan',
    email: 'mythreyan@university.edu',
    role: 'Student',
    department: 'Computer Science and Engineering',
    semester: 'VI',
    section: 'A',
    username: 'mythreyan',
    authStatus: 'Active',
  },
  {
    id: 'USR-1002',
    name: 'Faculty 1',
    email: 'faculty1@campus.edu',
    role: 'Faculty',
    department: 'Computer Science and Engineering',
    semester: 'N/A',
    section: 'N/A',
    username: 'faculty1',
    authStatus: 'Active',
  },
  {
    id: 'USR-1003',
    name: 'Charles sanjay',
    email: 'charles.sanjay@university.edu',
    role: 'Admin',
    department: 'Computer Science and Engineering',
    semester: 'N/A',
    section: 'N/A',
    username: 'charles.sanjay',
    authStatus: 'Password reset due',
  },
  {
    id: 'USR-1004',
    name: 'Sajahan',
    email: 'sajahan@campus.edu',
    role: 'Student',
    department: 'Computer Science and Engineering',
    semester: 'IV',
    section: 'B',
    username: 'sajahan',
    authStatus: 'Active',
  },
]

export const adminRoles = [
  {
    id: 'ROLE-01',
    name: 'Administrator',
    scope: 'Full management access',
    users: '3',
    permissions: 'Create users, edit records, assign roles, manage permissions',
    status: 'Active',
  },
  {
    id: 'ROLE-02',
    name: 'Manager',
    scope: 'Student and faculty records',
    users: '8',
    permissions: 'Manage student data, faculty data, subject records, and access status',
    status: 'Active',
  },
  {
    id: 'ROLE-03',
    name: 'Faculty',
    scope: 'Teaching workspace',
    users: '142',
    permissions: 'Mark attendance, enter internal marks, view assigned student records',
    status: 'Active',
  },
  {
    id: 'ROLE-04',
    name: 'Student',
    scope: 'Student workspace',
    users: '1329',
    permissions: 'View profile, courses, attendance, results, certificates',
    status: 'Active',
  },
]

export const adminCourses = [
  {
    id: '1',
    course_code: 'AI-501',
    title: 'Artificial Intelligence part- 01',
    credits: '4',
    department_id: '1',
  },
  {
    id: '2',
    course_code: 'ASW-502',
    title: 'Agile Software',
    credits: '3',
    department_id: '1',
  },
  {
    id: '3',
    course_code: 'DS-503',
    title: 'Data Structures',
    credits: '4',
    department_id: '1',
  },
  {
    id: '4',
    course_code: 'GC-504',
    title: 'Green Computing',
    credits: '3',
    department_id: '1',
  },
  {
    id: '5',
    course_code: 'MERN-505',
    title: 'MERN Stack Development',
    credits: '2',
    department_id: '1',
  },
  {
    id: '6',
    course_code: 'TOC-506',
    title: 'Theory of Computation',
    credits: '3',
    department_id: '1',
  },
]

export const adminDepartments = [
  {
    id: '1',
    code: 'CS',
    name: 'Computer Science and Engineering',
    established_year: '2005',
  },
  {
    id: '2',
    code: 'EE',
    name: 'Electrical Engineering',
    established_year: '2007',
  },
  {
    id: '3',
    code: 'ME',
    name: 'Mechanical Engineering',
    established_year: '2009',
  },
]
