import { useState } from 'react'
import { useParams, Link } from 'react-router'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { calculateStudentCGPA } from '../../../services/universityStore.js'
import { User, Mail, Calendar, Phone, MapPin, Award, BookOpen, Clock, ChevronDown, ChevronUp } from 'lucide-react'

function TablePagination({ currentPage, totalItems, pageSize, onPageChange }) {
  const totalPages = Math.ceil(totalItems / pageSize)
  if (totalPages <= 1) return null

  return (
    <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
      <p className="text-xs text-text-muted">
        Showing <span className="font-semibold text-text">{((currentPage - 1) * pageSize) + 1}</span> to{' '}
        <span className="font-semibold text-text">{Math.min(currentPage * pageSize, totalItems)}</span> of{' '}
        <span className="font-semibold text-text">{totalItems}</span> records
      </p>
      <div className="flex gap-2">
        <Button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          variant="secondary"
          className="h-8 min-h-8 px-2 text-xs"
        >
          Previous
        </Button>
        <Button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          variant="secondary"
          className="h-8 min-h-8 px-2 text-xs"
        >
          Next
        </Button>
      </div>
    </div>
  )
}

export function FacultyStudentDetail() {
  const { id } = useParams() // student registration number or email
  const { db } = useUniversity()

  const [expanded, setExpanded] = useState({
    subjects: true,
    attendance: true,
    internals: true,
    logs: true,
  })

  const [pages, setPages] = useState({
    subjects: 1,
    attendance: 1,
    internals: 1,
    logs: 1,
  })

  const PAGE_SIZE = 4
  
  // Find dynamic student record (support both regNo and email lookup)
  const student = db.students.find(
    s => String(s.regNo || '').trim().toLowerCase() === String(id || '').trim().toLowerCase() ||
         String(s.email || '').trim().toLowerCase() === String(id || '').trim().toLowerCase()
  )

  if (!student) {
    return (
      <div className="p-6 text-center">
        <h2 className="font-serif text-2xl font-semibold text-brand">Student Not Found</h2>
        <p className="mt-2 text-sm text-text-muted">No student record corresponds to register number/email: {id}</p>
        <Button as={Link} to="/faculty/students" className="mt-4" variant="secondary">
          Back to Student List
        </Button>
      </div>
    )
  }

  // Get dynamic courses and attendance logs
  const studentCourses = db.courses.filter(c => c.studentRegNo === student.regNo)
  const logs = db.attendanceLogs.filter(l => l.studentRegNo === student.regNo)
  const attendanceList = db.attendance.filter(a => a.studentRegNo === student.regNo)

  const totalCredits = studentCourses.reduce((sum, c) => sum + Number(c.credits || 0), 0)
  
  const attendancePercentage = (() => {
    let totalHeld = 0
    let totalPresent = 0
    attendanceList.forEach(a => {
      totalHeld += a.held
      const pct = a.percentage !== undefined ? a.percentage : 0
      totalPresent += a.held > 0 ? Math.round((pct / 100) * a.held) : 0
    })
    return totalHeld > 0 ? Math.round((totalPresent / totalHeld) * 100) : 0
  })()

  // Calculate dynamic credit-weighted CGPA
  const calculatedCgpa = calculateStudentCGPA(studentCourses)

  const enrolledSubjects = studentCourses.map(c => ({
    code: c.courseCode,
    title: c.courseTitle,
    credits: c.credits,
    type: c.credits >= 4 ? 'Core' : 'Elective'
  }))

  const attendanceRecord = studentCourses.map(c => {
    const att = attendanceList.find(a => a.courseCode === c.courseCode)
    const held = att ? att.held : 0
    const percent = att && att.percentage !== undefined ? Math.round(att.percentage) : 0
    const present = held > 0 ? Math.round((percent / 100) * held) : 0
    return {
      subject: c.courseTitle,
      total: held,
      attended: present,
      percentage: percent
    }
  })

  const internalMarks = studentCourses.map(c => ({
    subject: c.courseTitle,
    assessment: 'Internal Marks',
    marks: `${c.internalMarks}/50`
  }))

  const paginatedSubjects = enrolledSubjects.slice(
    (pages.subjects - 1) * PAGE_SIZE,
    pages.subjects * PAGE_SIZE
  )

  const paginatedAttendance = attendanceRecord.slice(
    (pages.attendance - 1) * PAGE_SIZE,
    pages.attendance * PAGE_SIZE
  )

  const paginatedInternals = internalMarks.slice(
    (pages.internals - 1) * PAGE_SIZE,
    pages.internals * PAGE_SIZE
  )

  const reversedLogs = logs.slice().reverse()
  const paginatedLogs = reversedLogs.slice(
    (pages.logs - 1) * PAGE_SIZE,
    pages.logs * PAGE_SIZE
  )

  return (
    <>
      <div className="mb-4">
        <Button as={Link} to="/faculty/students" variant="secondary" className="text-sm px-3 py-1">
          &larr; Back to Student List
        </Button>
      </div>
      
      <PageHeader 
        title={`Student Profile: ${student.regNo}`} 
        description="Official student profile audit with dynamic grade tables and real-time attendance logs."
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Left Column: Profile Info & Stats */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="bg-surface border-t-4 border-t-brand p-5">
            <div className="flex flex-col items-center text-center mb-4">
              <div className="grid size-20 place-items-center rounded-full border-4 border-accent/20 bg-brand-light text-2xl font-extrabold text-brand mb-3 overflow-hidden">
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
            <div className="mt-4 space-y-3 text-sm border-t border-border pt-4">
              <div className="flex justify-between">
                <span className="text-text-muted font-semibold">Semester / Section:</span>
                <span className="font-bold text-text">{student.semester} - {student.section}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted font-semibold">Status:</span>
                <span className="px-2 py-0.5 bg-[#486b5b]/10 text-[#486b5b] rounded text-xs font-bold">Active</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted font-semibold">Email:</span>
                <span className="text-text font-medium truncate max-w-[160px]" title={student.email}>{student.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted font-semibold">Phone:</span>
                <span className="text-text font-medium">{student.phone}</span>
              </div>
            </div>
          </Card>

          <Card className="bg-brand text-brand-light p-5">
            <h3 className="font-serif text-lg font-semibold text-accent mb-4">Academic Standing</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center border-b border-white/10 pb-3">
                <span className="text-sm font-semibold text-brand-light/80">Cumulative CGPA</span>
                <span className="text-xl font-bold text-white">{calculatedCgpa.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center pb-1">
                <span className="text-sm font-semibold text-brand-light/80">Total Attendance</span>
                <span className={`text-xl font-bold ${attendancePercentage < 85 ? 'text-error' : 'text-accent'}`}>{attendancePercentage}%</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Detailed Records */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Enrolled Subjects */}
          <Card className="p-5">
            <button
              onClick={() => setExpanded(prev => ({ ...prev, subjects: !prev.subjects }))}
              className="w-full flex justify-between items-center text-left focus:outline-none cursor-pointer"
            >
              <h3 className="font-serif text-lg font-semibold text-brand">Enrolled Subjects</h3>
              <span className="text-text-muted hover:text-brand transition-colors">
                {expanded.subjects ? (
                  <ChevronUp className="h-5 w-5" />
                ) : (
                  <ChevronDown className="h-5 w-5" />
                )}
              </span>
            </button>
            {expanded.subjects && (
              <div className="mt-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-surface-muted text-brand uppercase text-xs">
                        <th className="p-3 font-bold">Code</th>
                        <th className="p-3 font-bold">Subject</th>
                        <th className="p-3 font-bold">Credits</th>
                        <th className="p-3 font-bold">Type</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedSubjects.map(sub => (
                        <tr key={sub.code} className="border-b border-border">
                          <td className="p-3 font-semibold text-accent">{sub.code}</td>
                          <td className="p-3 text-text font-medium">{sub.title}</td>
                          <td className="p-3 text-text-muted">{sub.credits}</td>
                          <td className="p-3 text-text-muted">{sub.type}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pages.subjects}
                  totalItems={enrolledSubjects.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={(page) => setPages(p => ({ ...p, subjects: page }))}
                />
              </div>
            )}
          </Card>

          {/* Attendance Record */}
          <Card className="p-5">
            <button
              onClick={() => setExpanded(prev => ({ ...prev, attendance: !prev.attendance }))}
              className="w-full flex justify-between items-center text-left focus:outline-none cursor-pointer"
            >
              <h3 className="font-serif text-lg font-semibold text-brand">Attendance Record</h3>
              <span className="text-text-muted hover:text-brand transition-colors">
                {expanded.attendance ? (
                  <ChevronUp className="h-5 w-5" />
                ) : (
                  <ChevronDown className="h-5 w-5" />
                )}
              </span>
            </button>
            {expanded.attendance && (
              <div className="mt-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-surface-muted text-brand uppercase text-xs">
                        <th className="p-3 font-bold">Subject</th>
                        <th className="p-3 font-bold text-center">Attended / Total</th>
                        <th className="p-3 font-bold text-right">Percentage</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedAttendance.map(rec => (
                        <tr key={rec.subject} className="border-b border-border">
                          <td className="p-3 text-text font-medium">{rec.subject}</td>
                          <td className="p-3 text-center text-text-muted">{rec.attended} / {rec.total}</td>
                          <td className="p-3 text-right">
                            <span className={`font-bold ${rec.percentage < 85 ? 'text-error' : 'text-brand'}`}>
                              {rec.percentage}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pages.attendance}
                  totalItems={attendanceRecord.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={(page) => setPages(p => ({ ...p, attendance: page }))}
                />
              </div>
            )}
          </Card>

          {/* Internal Marks */}
          <Card className="p-5">
            <button
              onClick={() => setExpanded(prev => ({ ...prev, internals: !prev.internals }))}
              className="w-full flex justify-between items-center text-left focus:outline-none cursor-pointer"
            >
              <h3 className="font-serif text-lg font-semibold text-brand">Internal Assessments</h3>
              <span className="text-text-muted hover:text-brand transition-colors">
                {expanded.internals ? (
                  <ChevronUp className="h-5 w-5" />
                ) : (
                  <ChevronDown className="h-5 w-5" />
                )}
              </span>
            </button>
            {expanded.internals && (
              <div className="mt-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-surface-muted text-brand uppercase text-xs">
                        <th className="p-3 font-bold">Subject</th>
                        <th className="p-3 font-bold">Assessment</th>
                        <th className="p-3 font-bold text-right">Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedInternals.map((mark, i) => (
                        <tr key={i} className="border-b border-border">
                          <td className="p-3 text-text font-medium">{mark.subject}</td>
                          <td className="p-3 text-text-muted">{mark.assessment}</td>
                          <td className="p-3 text-right font-bold text-accent">{mark.marks}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pages.internals}
                  totalItems={internalMarks.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={(page) => setPages(p => ({ ...p, internals: page }))}
                />
              </div>
            )}
          </Card>

          {/* Daily Attendance Session Audit Logs */}
          <Card className="p-5">
            <button
              onClick={() => setExpanded(prev => ({ ...prev, logs: !prev.logs }))}
              className="w-full flex justify-between items-center text-left focus:outline-none cursor-pointer"
            >
              <h3 className="font-serif text-lg font-semibold text-brand">Daily Attendance Session Logs</h3>
              <span className="text-text-muted hover:text-brand transition-colors">
                {expanded.logs ? (
                  <ChevronUp className="h-5 w-5" />
                ) : (
                  <ChevronDown className="h-5 w-5" />
                )}
              </span>
            </button>
            {expanded.logs && (
              <div className="mt-4">
                {logs.length > 0 ? (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm border-collapse">
                        <thead>
                          <tr className="border-b border-border bg-surface-muted text-brand uppercase text-xs">
                            <th className="p-3 font-bold">Date</th>
                            <th className="p-3 font-bold">Slot</th>
                            <th className="p-3 font-bold">Subject</th>
                            <th className="p-3 font-bold">Status</th>
                            <th className="p-3 font-bold">Marked By</th>
                          </tr>
                        </thead>
                        <tbody>
                          {paginatedLogs.map(l => {
                            const course = studentCourses.find(c => c.courseCode === l.courseCode) || { courseTitle: l.courseCode };
                            return (
                              <tr key={l.id} className="border-b border-border hover:bg-brand-light">
                                <td className="p-3 font-semibold text-text">{l.date}</td>
                                <td className="p-3 text-text-muted text-xs">{l.timeSlot}</td>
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
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <TablePagination
                      currentPage={pages.logs}
                      totalItems={logs.length}
                      pageSize={PAGE_SIZE}
                      onPageChange={(page) => setPages(p => ({ ...p, logs: page }))}
                    />
                  </>
                ) : (
                  <div className="text-center py-6 text-text-muted">No attendance logs found.</div>
                )}
              </div>
            )}
          </Card>

        </div>
      </div>
    </>
  )
}
