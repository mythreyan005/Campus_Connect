import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { useNavigate } from 'react-router'

function getSemesterAndYear(semesterTerm) {
  const term = String(semesterTerm || '').trim().toUpperCase();
  
  const mapping = {
    '1': { sem: 'I', year: '1st Year' },
    'I': { sem: 'I', year: '1st Year' },
    '2': { sem: 'II', year: '1st Year' },
    'II': { sem: 'II', year: '1st Year' },
    '3': { sem: 'III', year: '2nd Year' },
    'III': { sem: 'III', year: '2nd Year' },
    '4': { sem: 'IV', year: '2nd Year' },
    'IV': { sem: 'IV', year: '2nd Year' },
    '5': { sem: 'V', year: '3rd Year' },
    'V': { sem: 'V', year: '3rd Year' },
    '6': { sem: 'VI', year: '3rd Year' },
    'VI': { sem: 'VI', year: '3rd Year' },
    '7': { sem: 'VII', year: '4th Year' },
    'VII': { sem: 'VII', year: '4th Year' },
    '8': { sem: 'VIII', year: '4th Year' },
    'VIII': { sem: 'VIII', year: '4th Year' }
  };
  
  return mapping[term] || { sem: term || 'I', year: '1st Year' };
}

export function StudentCourses() {
  const { db } = useUniversity()
  const { user } = useAuth()

  const navigate = useNavigate()
  const student = db.students.find(
    s => s.email?.toLowerCase() === user?.email?.toLowerCase() ||
         s.regNo === user?.id
  )
  const courses = student ? db.courses.filter(c => c.studentRegNo === student.regNo) : []
  
  const studentSem = student?.semester || 'I'
  const { sem, year } = getSemesterAndYear(studentSem)

  return (
    <>
      <PageHeader description="Current semester learning plan and course details." title="My Courses" />
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-y border-border bg-surface-muted text-xs uppercase tracking-wide text-brand">
                <th className="px-3 py-3">Course Code</th>
                <th className="px-3 py-3">Course Name</th>
                <th className="px-3 py-3">Credits</th>
                <th className="px-3 py-3">Academic Period</th>
                <th className="px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {courses.length > 0 ? courses.map((course) => (
                <tr 
                  className="border-b border-border hover:bg-brand-light transition cursor-pointer" 
                  key={course.courseCode}
                  onClick={() => navigate(`/student/courses/${course.courseCode}`)}
                >
                  <td className="px-3 py-4 font-bold text-brand">{course.courseCode}</td>
                  <td className="px-3 py-4 font-semibold text-text">{course.courseTitle}</td>
                  <td className="px-3 py-4 text-text">{course.credits}</td>
                  <td className="px-3 py-4 text-text">Semester {sem} - {year}</td>
                  <td className="px-3 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <Button 
                      variant="ghost" 
                      className="h-8 min-h-0 text-xs text-brand font-bold"
                      onClick={() => navigate(`/student/courses/${course.courseCode}`)}
                    >
                      Study Materials
                    </Button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td className="px-3 py-8 text-center text-text-muted" colSpan="5">
                    No course enrollments found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
