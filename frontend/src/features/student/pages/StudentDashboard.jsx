import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router'
import { Button } from '../../../components/common/Button.jsx'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { getStudentGrades } from '../../../services/gradeService.js'
import { connectWebSocket } from '../../../services/websocketService.js'
import { GradesTable } from '../../../components/GradesTable.jsx'

function ProfileField({ label, value }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-text-muted">{label}</p>
      <p className="mt-1 text-sm font-semibold text-text">{value}</p>
    </div>
  )
}

export function StudentDashboard() {
  const { db, refresh } = useUniversity()
  const { user, token } = useAuth()
  const [gradesCourses, setGradesCourses] = useState([])
  const [loadingGrades, setLoadingGrades] = useState(true)

  const student = db.students.find(
    s => s.email?.toLowerCase() === user?.email?.toLowerCase() || 
         s.name?.toLowerCase() === user?.name?.toLowerCase()
  )

  const fetchGrades = useCallback(async () => {
    if (!student?.regNo || !token) return
    try {
      const data = await getStudentGrades(student.regNo, token)
      setGradesCourses(data.courses || [])
    } catch (err) {
      console.error('Error fetching grades from API:', err)
    } finally {
      setLoadingGrades(false)
    }
  }, [student?.regNo, token])

  useEffect(() => {
    fetchGrades()
  }, [fetchGrades])

  useEffect(() => {
    if (!student?.regNo) return
    const disconnect = connectWebSocket(student.regNo, (payload) => {
      if (payload.type === 'GRADE_UPDATED') {
        console.log('Real-time grade update received for: ' + student.regNo)
        fetchGrades()
      } else if (payload.type === 'ATTENDANCE_UPDATED') {
        console.log('Real-time attendance update received for: ' + student.regNo)
        refresh()
      }
    })
    return () => disconnect()
  }, [student?.regNo, fetchGrades, refresh])

  if (!student) {
    return (
      <>
        <PageHeader title="Student Dashboard" />
        <Card>
          <p className="text-sm font-semibold text-text-muted">No student profile was returned by the operations API.</p>
        </Card>
      </>
    )
  }

  const studentCourses = db.courses.filter(c => c.studentRegNo === student.regNo);
  const attendanceList = db.attendance.filter(a => a.studentRegNo === student.regNo);

  const totalCredits = studentCourses.reduce((sum, c) => sum + c.credits, 0);
  
  const attendancePercentage = (() => {
    let totalHeld = 0;
    let totalPresent = 0;
    attendanceList.forEach(a => {
      totalHeld += a.held;
      const pct = a.percentage !== undefined ? a.percentage : 0;
      totalPresent += a.held > 0 ? Math.round((pct / 100) * a.held) : 0;
    });
    return totalHeld > 0 ? Math.round((totalPresent / totalHeld) * 100) : 0;
  })();

  // Clean Academic Standing card: keep ONLY these 2 fields (removed CGPA as requested)
  const metrics = [
    { label: 'Enrolled Courses', value: `${studentCourses.length} Courses`, note: `${totalCredits} credits load`, accent: '#17324D' },
    { label: 'Cumulative Attendance', value: `${attendancePercentage}%`, note: 'Above 85% requirement', accent: '#C89B3C' },
  ];

  const calendar = db.calendarEvents || []

  return (
    <>
      <PageHeader
        title="Student Dashboard"
      />

      <section className="grid gap-5 lg:grid-cols-[1.5fr_0.85fr]">
        <Card className="bg-surface">
          <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Student profile</p>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-brand">{student.name}</h2>
              <p className="mt-1 text-sm text-text-muted">{student.department} (Semester {student.semester}, Section {student.section})</p>
            </div>
            <span className="w-fit rounded-md border border-accent/40 bg-accent/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand">
              Active enrollment
            </span>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <ProfileField label="Register number" value={student.regNo} />
            <ProfileField label="University email" value={student.email} />
            <ProfileField label="Phone" value={student.phone} />
            <div className="md:col-span-2">
              <ProfileField label="Local address" value={student.address} />
            </div>
          </div>
        </Card>

        <Card className="bg-surface-muted">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Academic standing</p>
          <div className="mt-5 space-y-4">
            {metrics.map((item) => (
              <div className="flex items-center justify-between border-b border-border pb-3 last:border-b-0 last:pb-0" key={item.label}>
                <div>
                  <p className="text-sm font-semibold text-text">{item.label}</p>
                  <p className="text-xs text-text-muted">{item.note}</p>
                </div>
                <p className="text-2xl font-bold" style={{ color: item.accent }}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_0.95fr]">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-brand">Enrolled Courses and Grades</h2>
            </div>
            <Button as={Link} to="/student/courses" variant="secondary">View all courses</Button>
          </div>

          <div className="mt-5">
            {loadingGrades ? (
              <p className="text-sm font-semibold text-text-muted py-4 text-center">Loading grades...</p>
            ) : (
              <GradesTable courses={gradesCourses} />
            )}
          </div>
        </Card>

        <Card>
          <h2 className="font-serif text-xl font-semibold text-brand">Attendance Monitor</h2>
          <p className="mt-1 text-sm text-text-muted">Subject-wise attendance against university eligibility thresholds.</p>
          <div className="mt-5 space-y-4">
            {studentCourses.map((course) => {
              const att = attendanceList.find(a => a.courseCode === course.courseCode);
              const held = att ? att.held : 0;
              const percent = att && att.percentage !== undefined ? Math.round(att.percentage) : 0;
              const present = held > 0 ? Math.round((percent / 100) * held) : 0;
              return (
                <div key={course.courseCode}>
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold text-text">{course.courseTitle}</span>
                    <span className={percent < 85 ? 'font-bold text-error' : 'font-bold text-brand'}>
                      {percent}%
                    </span>
                  </div>
                  <div className="h-3 rounded-full border border-border bg-surface-muted">
                    <div
                      className={percent < 85 ? 'h-full rounded-full bg-error' : 'h-full rounded-full bg-brand'}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-text-muted">
                    {present} present of {held} sessions
                  </p>
                </div>
              );
            })}
          </div>
        </Card>
      </section>

      <section className="mt-5 max-w-full">
        <Card className="bg-surface">
          <h2 className="font-serif text-xl font-semibold text-brand">Academic Calendar</h2>
          <div className="mt-5 space-y-3">
            {calendar.map((item) => (
              <article className="rounded-md border border-border bg-white p-4" key={item.label}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-accent">{item.date}</p>
                    <h3 className="mt-1 font-semibold text-text-heading">{item.label}</h3>
                  </div>
                  <span className="rounded-md border border-accent/40 bg-accent/10 px-2 py-1 text-xs font-semibold text-brand">
                    {item.type}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </Card>
      </section>
    </>
  )
}
