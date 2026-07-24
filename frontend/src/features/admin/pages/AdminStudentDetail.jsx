import React from 'react'
import { useParams, Link } from 'react-router'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { calculateStudentCGPA } from '../../../services/universityStore.js'
import { User, Mail, Calendar, Phone, MapPin, Award, BookOpen, Clock, AlertTriangle } from 'lucide-react'

export function AdminStudentDetail() {
  const { id } = useParams() // This represents the student email
  const { db, enrollStudentInCourse, unenrollStudentFromCourse } = useUniversity()

  // Find dynamic student record by email
  const student = db.students.find(
    (s) => String(s.email || '').trim().toLowerCase() === String(id || '').trim().toLowerCase()
  )

  if (!student) {
    return (
      <div className="p-6 text-center">
        <h2 className="font-serif text-2xl font-semibold text-brand">Student Not Found</h2>
        <p className="mt-2 text-sm text-text-muted">No student record corresponds to email: {id}</p>
        <Button as={Link} to="/admin/users" className="mt-4" variant="secondary">
          Back to User Management
        </Button>
      </div>
    )
  }

  // Get dynamic courses and attendance logs
  const studentCourses = db.courses.filter((c) => c.studentRegNo === student.regNo)
  const logs = db.attendanceLogs.filter((l) => l.studentRegNo === student.regNo)
  const attendanceList = db.attendance.filter((a) => a.studentRegNo === student.regNo)

  const totalCredits = studentCourses.reduce((sum, c) => sum + Number(c.credits || 0), 0)
  
  const attendancePercentage = (() => {
    let totalHeld = 0
    let totalPresent = 0
    attendanceList.forEach((a) => {
      totalHeld += a.held
      const pct = a.percentage !== undefined ? a.percentage : 0
      totalPresent += a.held > 0 ? Math.round((pct / 100) * a.held) : 0
    })
    return totalHeld > 0 ? Math.round((totalPresent / totalHeld) * 100) : 0
  })()

  // Calculate CGPA dynamically using the central formula
  const calculatedCgpa = calculateStudentCGPA(studentCourses)

  return (
    <>
      <div className="mb-4">
        <Button as={Link} to="/admin/users" variant="secondary" className="text-sm px-3 py-1">
          &larr; Back to User Management
        </Button>
      </div>

      <PageHeader
        title="Student Academic Record Visualizer"
        description="Consolidated official profile, auto-calculated CGPA standing, and dynamic subject matrices."
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-3 max-w-6xl">
        {/* Left Column: Core Identity and Stats */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="bg-surface border-t-4 border-t-brand p-6">
            <div className="flex flex-col items-center text-center">
              <div className="grid size-20 place-items-center rounded-full border-4 border-accent/20 bg-brand-light text-2xl font-extrabold text-brand mb-4 overflow-hidden">
                {student.profilePhoto ? (
                  <img
                    src={student.profilePhoto}
                    alt={student.name}
                    className="size-full object-cover"
                  />
                ) : (
                  student.name
                    ?.split(' ')
                    .map((part) => part[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase() || 'ST'
                )}
              </div>
              <h2 className="font-serif text-xl font-bold text-brand">{student.name}</h2>
              <p className="text-xs font-semibold text-accent/80 tracking-wide uppercase mt-1">Student Profile</p>
            </div>

            <div className="mt-6 space-y-3 text-sm border-t border-border pt-4">
              <div className="flex justify-between">
                <span className="text-text-muted font-semibold">Register Number:</span>
                <span className="font-bold text-text">{student.regNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted font-semibold">Semester:</span>
                <span className="font-bold text-text">{student.semester} (Section {student.section})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted font-semibold">Department:</span>
                <span className="font-bold text-text truncate max-w-[180px]">{student.department}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted font-semibold">Email:</span>
                <span className="font-medium text-text truncate max-w-[180px]">{student.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted font-semibold">Phone:</span>
                <span className="text-text font-medium">{student.phone}</span>
              </div>
              <div className="border-t border-border/60 pt-3">
                <span className="text-xs font-bold uppercase tracking-wider text-text-muted">Local Address</span>
                <p className="mt-1 text-xs text-text leading-relaxed whitespace-pre-wrap">{student.address}</p>
              </div>
            </div>
          </Card>

          {/* Manage Course Enrollments */}
          <Card className="p-6 bg-surface">
            <h3 className="font-serif text-lg font-semibold text-brand mb-4">Manage Course Enrollments</h3>
            <div className="space-y-3">
              {db.courseCatalog
                .filter((c) => String(c.department_id) === String(student.department_id) || Number(c.department_id) === 1) // Fallback support
                .map((course) => {
                  const enrolled = studentCourses.some((c) => c.courseCode === course.course_code)
                  return (
                    <label key={course.id} className="flex items-start gap-3 text-sm font-medium text-text cursor-pointer hover:bg-brand-light p-2 rounded-md">
                      <input
                        type="checkbox"
                        checked={enrolled}
                        onChange={async () => {
                          if (enrolled) {
                            await unenrollStudentFromCourse(student.id, course.id)
                          } else {
                            await enrollStudentInCourse(student.id, course.id)
                          }
                        }}
                        className="mt-1 rounded border-border text-brand focus:ring-brand size-4"
                      />
                      <div>
                        <p className="font-semibold text-brand">{course.course_code} - {course.title}</p>
                        <p className="text-xs text-text-muted">{course.credits} Credits • Semester {course.semester}</p>
                      </div>
                    </label>
                  )
                })}
            </div>
          </Card>

          {/* Academic Standing Banner */}
          <Card className="bg-brand text-brand-light p-6">
            <h3 className="font-serif text-lg font-semibold text-accent mb-4">Central Academic Audit</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center border-b border-white/10 pb-3">
                <span className="text-sm font-semibold text-brand-light/80">Auto-Calculated CGPA</span>
                <span className="text-2xl font-serif font-bold text-white">{calculatedCgpa.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center border-b border-white/10 pb-3">
                <span className="text-sm font-semibold text-brand-light/80">Overall Attendance</span>
                <span className={`text-2xl font-bold ${attendancePercentage < 85 ? 'text-error' : 'text-accent'}`}>
                  {attendancePercentage}%
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold text-brand-light/80">Registered Load</span>
                <span className="text-base font-bold text-white">{totalCredits} Credit Hours</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Dynamic Academic Tables */}
        <div className="lg:col-span-2 space-y-6">
          {/* Marks and Subject Matrix */}
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="h-5 w-5 text-brand" />
              <h3 className="font-serif text-lg font-semibold text-brand">Subject Grades & Internal Marks</h3>
            </div>
            {studentCourses.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-muted text-brand uppercase text-xs">
                      <th className="p-3 font-bold">Code</th>
                      <th className="p-3 font-bold">Course Title</th>
                      <th className="p-3 font-bold">Credits</th>
                      <th className="p-3 font-bold">Internal Marks</th>
                      <th className="p-3 font-bold">Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentCourses.map((c) => (
                      <tr key={c.courseCode} className="border-b border-border hover:bg-brand-light">
                        <td className="p-3 font-semibold text-brand">{c.courseCode}</td>
                        <td className="p-3 text-text font-medium">{c.courseTitle}</td>
                        <td className="p-3 text-text-muted">{c.credits}</td>
                        <td className="p-3 font-bold text-accent">{c.internalMarks} / 50</td>
                        <td className="p-3">
                          <span className="inline-block rounded bg-accent/15 px-2.5 py-0.5 text-xs font-bold text-brand">
                            {c.grade || 'F'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-6 text-text-muted">No course catalog enrolled.</div>
            )}
          </Card>

          {/* Detailed Attendance Logs */}
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="h-5 w-5 text-brand" />
              <h3 className="font-serif text-lg font-semibold text-brand">Attendance Records</h3>
            </div>
            {studentCourses.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-muted text-brand uppercase text-xs">
                      <th className="p-3 font-bold">Course</th>
                      <th className="p-3 font-bold text-center">Attended Sessions</th>
                      <th className="p-3 font-bold text-right">Percentage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentCourses.map((c) => {
                      const att = attendanceList.find(a => a.courseCode === c.courseCode)
                      const held = att ? att.held : 0
                      const percent = att && att.percentage !== undefined ? Math.round(att.percentage) : 0
                      const present = held > 0 ? Math.round((percent / 100) * held) : 0
                      return (
                        <tr key={c.courseCode} className="border-b border-border hover:bg-brand-light">
                          <td className="p-3 text-text font-medium">{c.courseTitle}</td>
                          <td className="p-3 text-center text-text-muted font-semibold">
                            {present} / {held}
                          </td>
                          <td className="p-3 text-right">
                            <span className={`font-bold ${percent < 85 ? 'text-error' : 'text-brand'}`}>
                              {percent}%
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-6 text-text-muted">No attendance logs.</div>
            )}
          </Card>

          {/* Detailed Daily Session Audit Trail */}
          <Card className="p-6">
            <h3 className="font-serif text-lg font-semibold text-brand mb-4">Daily Attendance Audit Logs</h3>
            {logs.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-muted text-brand uppercase text-xs">
                      <th className="p-3 font-bold">Date</th>
                      <th className="p-3 font-bold">Slot</th>
                      <th className="p-3 font-bold">Course</th>
                      <th className="p-3 font-bold">Status</th>
                      <th className="p-3 font-bold">Taken By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.slice().reverse().map((l) => {
                      const course = studentCourses.find((c) => c.courseCode === l.courseCode) || { courseTitle: l.courseCode }
                      return (
                        <tr key={l.id} className="border-b border-border hover:bg-brand-light">
                          <td className="p-3 text-text font-semibold">{l.date}</td>
                          <td className="p-3 text-xs text-text-muted">{l.timeSlot}</td>
                          <td className="p-3 text-text font-medium">{course.courseTitle}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                              l.status === 'P' ? 'bg-[#486b5b]/10 text-[#486b5b]' : 'bg-[#8B3A2A]/10 text-[#8B3A2A]'
                            }`}>
                              {l.status === 'P' ? 'Present' : 'Absent'}
                            </span>
                          </td>
                          <td className="p-3 text-xs text-text-muted">{l.markedBy}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-6 text-text-muted">No session logs recorded.</div>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}
