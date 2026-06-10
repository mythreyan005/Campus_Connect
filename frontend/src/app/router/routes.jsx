import { createBrowserRouter, Navigate } from 'react-router'
import { PublicLayout } from '../../components/layout/PublicLayout.jsx'
import { ForgotPasswordPage } from '../../features/auth/pages/ForgotPasswordPage.jsx'
import { LoginPage } from '../../features/auth/pages/LoginPage.jsx'
import { RegisterPage } from '../../features/auth/pages/RegisterPage.jsx'
import { AcademicCalendar } from '../../features/erp/pages/AcademicCalendar.jsx'
import { StudentAttendance } from '../../features/student/pages/StudentAttendance.jsx'
import { StudentDashboard } from '../../features/student/pages/StudentDashboard.jsx'
import { StudentResults } from '../../features/student/pages/StudentResults.jsx'
import { StudentViewProfile } from '../../features/student/pages/StudentViewProfile.jsx'
import { StudentAssignments } from '../../features/student/pages/StudentAssignments.jsx'
import { StudentExamMaterials } from '../../features/student/pages/StudentExamMaterials.jsx'
import { StudentCourses } from '../../features/student/pages/StudentCourses.jsx'
import { CourseDetails } from '../../features/student/pages/CourseDetails.jsx'
import { StudyMaterials } from '../../features/faculty/pages/StudyMaterials.jsx'
import { FacultyDashboard } from '../../features/faculty/pages/FacultyDashboard.jsx'
import { FacultyStudents } from '../../features/faculty/pages/FacultyStudents.jsx'
import { FacultyStudentDetail } from '../../features/faculty/pages/FacultyStudentDetail.jsx'
import { FacultyAttendance } from '../../features/faculty/pages/FacultyAttendance.jsx'
import { FacultyExamMaterials } from '../../features/faculty/pages/FacultyExamMaterials.jsx'
import { FacultyMarks } from '../../features/faculty/pages/FacultyMarks.jsx'
import { FacultySubmissions } from '../../features/faculty/pages/FacultySubmissions.jsx'
import { FacultyAnnouncements } from '../../features/faculty/pages/FacultyAnnouncements.jsx'
import { FacultyProfile } from '../../features/faculty/pages/FacultyProfile.jsx'
import { FacultyViewProfile } from '../../features/faculty/pages/FacultyViewProfile.jsx'
import { FacultyClasses } from '../../features/faculty/pages/FacultyClasses.jsx'
import { FacultySchedule } from '../../features/faculty/pages/FacultySchedule.jsx'
import { AdminDashboard } from '../../features/admin/pages/AdminDashboard.jsx'
import { AdminProfile } from '../../features/admin/pages/AdminProfile.jsx'
import { AdminViewProfile } from '../../features/admin/pages/AdminViewProfile.jsx'
import { CourseManagement } from '../../features/admin/pages/CourseManagement.jsx'
import { CreateUserRecord } from '../../features/admin/pages/CreateUserRecord.jsx'
import { DepartmentManagement } from '../../features/admin/pages/DepartmentManagement.jsx'
import { StudentManagement } from '../../features/admin/pages/StudentManagement.jsx'
import { FacultyManagement } from '../../features/admin/pages/FacultyManagement.jsx'
import { AdminStudentDetail } from '../../features/admin/pages/AdminStudentDetail.jsx'
import { FacultyReportIssue } from '../../features/faculty/pages/FacultyReportIssue.jsx'
import { FacultyReports } from '../../features/admin/pages/FacultyReports.jsx'
import { ChatPage } from '../../features/communication/chat/pages/ChatPage.jsx'
import { NotificationsPage } from '../../features/communication/notifications/pages/NotificationsPage.jsx'

import { ROLES } from '../../lib/roles.js'
import { DashboardRoute } from './DashboardRoute.jsx'
import { GuestOnlyRoutes } from './GuestOnlyRoutes.jsx'

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { index: true, element: <Navigate replace to="/auth/login" /> },
      {
        path: 'auth',
        element: <GuestOnlyRoutes />,
        children: [
          { index: true, element: <Navigate replace to="login" /> },
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <RegisterPage /> },
          { path: 'forgot-password', element: <ForgotPasswordPage /> },
        ],
      },
    ],
  },
  {
    path: 'student',
    element: <DashboardRoute role={ROLES.student} />,
    children: [
      { index: true, element: <StudentDashboard /> },
      { path: 'courses', element: <StudentCourses /> },
      { path: 'courses/:courseCode', element: <CourseDetails /> },
      { path: 'results', element: <StudentResults /> },
      { path: 'attendance', element: <StudentAttendance /> },
      { path: 'assignments', element: <StudentAssignments /> },
      { path: 'exam-materials', element: <StudentExamMaterials /> },
      { path: 'calendar', element: <AcademicCalendar /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'messages', element: <ChatPage /> },
      { path: 'profile', element: <StudentViewProfile /> },
    ],
  },
  {
    path: 'faculty',
    element: <DashboardRoute role={ROLES.faculty} />,
    children: [
      { index: true, element: <FacultyDashboard /> },
      { path: 'classes', element: <FacultyClasses /> },
      { path: 'courses/:courseCode/materials', element: <StudyMaterials /> },
      { path: 'schedule', element: <FacultySchedule /> },
      { path: 'attendance', element: <FacultyAttendance /> },
      { path: 'marks', element: <FacultyMarks /> },
      { path: 'assignments', element: <FacultySubmissions /> },
      { path: 'submissions', element: <Navigate replace to="/faculty/assignments" /> },
      { path: 'exam-materials', element: <FacultyExamMaterials /> },
      { path: 'students', element: <FacultyStudents /> },
      { path: 'students/:id', element: <FacultyStudentDetail /> },
      { path: 'announcements', element: <FacultyAnnouncements /> },
      { path: 'calendar', element: <AcademicCalendar /> },
      { path: 'messages', element: <ChatPage /> },
      { path: 'report-issue', element: <FacultyReportIssue /> },
      { path: 'profile', element: <FacultyViewProfile /> },
      { path: 'profile/edit', element: <FacultyProfile /> },
    ],
  },
  {
    path: 'admin',
    element: <DashboardRoute role={ROLES.admin} />,
    children: [
      { index: true, element: <AdminDashboard /> },
      { path: 'students', element: <StudentManagement /> },
      { path: 'students/:id', element: <AdminStudentDetail /> },
      { path: 'faculty', element: <FacultyManagement /> },
      { path: 'departments', element: <DepartmentManagement /> },
      { path: 'courses', element: <CourseManagement /> },
      { path: 'calendar', element: <AcademicCalendar /> },
      { path: 'reports', element: <FacultyReports /> },
      { path: 'profile', element: <AdminViewProfile /> },
      { path: 'profile/edit', element: <AdminProfile /> },
    ],
  },
  { path: '*', element: <Navigate replace to="/auth/login" /> },
])
