import { useEffect } from 'react'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { connectWebSocket } from '../../../services/websocketService.js'

export function StudentAttendance() {
  const { db, refresh } = useUniversity()
  const { user } = useAuth()

  const student = db.students.find(
    s => s.email?.toLowerCase() === user?.email?.toLowerCase() || 
         s.name?.toLowerCase() === user?.name?.toLowerCase()
  )

  useEffect(() => {
    if (!student?.regNo) return
    const disconnect = connectWebSocket(student.regNo, (payload) => {
      if (payload.type === 'ATTENDANCE_UPDATED') {
        console.log('Real-time attendance update received for: ' + student.regNo)
        refresh()
      }
    })
    return () => disconnect()
  }, [student?.regNo, refresh])

  if (!student) {
    return (
      <>
        <PageHeader description="Subject-wise attendance summary with eligibility thresholds and session counts." title="Attendance" />
        <Card>
          <p className="text-sm font-semibold text-text-muted">No attendance profile was returned by the operations API.</p>
        </Card>
      </>
    )
  }

  const studentCourses = db.courses.filter(c => c.studentRegNo === student.regNo);
  
  const attendanceList = db.attendance.filter(a => a.studentRegNo === student.regNo);

  const overallPercent = (() => {
    let totalHeld = 0;
    let totalPresent = 0;
    attendanceList.forEach(a => {
      totalHeld += a.held;
      const pct = a.percentage !== undefined ? a.percentage : 0;
      totalPresent += a.held > 0 ? Math.round((pct / 100) * a.held) : 0;
    });
    return totalHeld > 0 ? Math.round((totalPresent / totalHeld) * 100) : 0;
  })();

  // Find subject under closest watch (lowest attendance percentage)
  let lowestSubject = 'None';
  let lowestPercent = 100;
  
  studentCourses.forEach(c => {
    const att = attendanceList.find(a => a.courseCode === c.courseCode);
    const pct = att && att.percentage !== undefined ? att.percentage : 100;
    
    if (pct < lowestPercent && att && att.held > 0) {
      lowestPercent = pct;
      lowestSubject = c.courseTitle;
    }
  });

  return (
    <>
      <PageHeader description="Subject-wise attendance summary with eligibility thresholds and session counts." title="Attendance" />
      <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
        <Card className="bg-brand text-brand-light">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Overall attendance</p>
          <p className="mt-5 text-6xl font-bold text-black">{overallPercent}%</p>
          <p className="mt-3 text-sm leading-6 text-black">
            Minimum required attendance is 85%.{' '}
            {lowestSubject !== 'None' ? `${lowestSubject} needs the closest watch this week.` : 'All subjects are on track.'}
          </p>
        </Card>
        <Card>
          <div className="space-y-5">
            {studentCourses.map((course) => {
              const att = attendanceList.find(a => a.courseCode === course.courseCode);
              const held = att ? att.held : 0;
              const percent = att && att.percentage !== undefined ? Math.round(att.percentage) : 0;
              const present = held > 0 ? Math.round((percent / 100) * held) : 0;
              return (
                <div key={course.courseCode}>
                  <div className="mb-2 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-text">{course.courseTitle}</p>
                      <p className="text-xs text-text-muted">{present} present of {held} sessions</p>
                    </div>
                    <p className={percent < 85 ? 'font-bold text-error' : 'font-bold text-brand'}>{percent}%</p>
                  </div>
                  <div className="h-3 rounded-full border border-border bg-surface-muted">
                    <div className={percent < 85 ? 'h-full rounded-full bg-error' : 'h-full rounded-full bg-text-muted'} style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

    </>
  )
}
