import { ROLES } from './roles.js'

export const APP_NAME = 'Campus Connect'

export const authSessionKey = 'campus_connect_session'

export const sidebarNav = {
  [ROLES.student]: [
    { label: 'Dashboard', path: '/student' },
    { label: 'My Courses', path: '/student/courses' },
    { label: 'Grades', path: '/student/results' },
    { label: 'Attendance', path: '/student/attendance' },
    { label: 'Assignments', path: '/student/assignments' },
    { label: 'Exam Materials', path: '/student/exam-materials' },
    { label: 'Academic Calendar', path: '/student/calendar' },
    { label: 'Chat', path: '/student/messages' },
  ],
  [ROLES.faculty]: [
    { label: 'Dashboard', path: '/faculty' },
    { label: 'Assigned Classes', path: '/faculty/classes' },
    { label: 'Teaching Schedule', path: '/faculty/schedule' },
    { label: 'Attendance Management', path: '/faculty/attendance' },
    { label: 'Internal Marks', path: '/faculty/marks' },
    { label: 'Assignments', path: '/faculty/assignments' },
    { label: 'Exam Materials', path: '/faculty/exam-materials' },
    { label: 'Student Lists', path: '/faculty/students' },
    { label: 'Academic Calendar', path: '/faculty/calendar' },
    { label: 'Academic Communication', path: '/faculty/messages' },
    { label: 'Helpdesk', path: '/faculty/report-issue' },
  ],
  [ROLES.admin]: [
    { label: 'Dashboard', path: '/admin' },
    { label: 'Student Management', path: '/admin/students' },
    { label: 'Faculty Management', path: '/admin/faculty' },
    { label: 'Departments', path: '/admin/departments' },
    { label: 'Courses', path: '/admin/courses' },
    { label: 'Academic Calendar', path: '/admin/calendar' },
    { label: 'Helpdesk', path: '/admin/reports' },
  ],
}
