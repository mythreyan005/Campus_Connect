import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { useNavigate } from 'react-router'
import { useAuth } from '../../../hooks/useAuth.js'

export function FacultyClasses() {
  const { db } = useUniversity()
  const { user } = useAuth()
  const navigate = useNavigate()

  const facultyRecord = (db.facultyRecords || []).find(
    (f) => f.email?.toLowerCase() === user?.email?.toLowerCase()
  )

  const assignedSections = (db.sectionRecords || []).filter(
    (section) => section.faculty_id === facultyRecord?.id
  )

  const coursesGrouped = {}
  assignedSections.forEach((section) => {
    const courseId = section.course_id
    if (!coursesGrouped[courseId]) {
      coursesGrouped[courseId] = {
        courseId,
        sections: [],
        totalStudents: 0,
      }
    }
    const semester = (db.semesterRecords || []).find((item) => item.id === section.semester_id)
    const sectionName = `${semester?.term || ''}-${section.section_name}`.replace(/^-|-$/g, '')
    coursesGrouped[courseId].sections.push(sectionName)

    const studentsInSection = (db.enrollmentRecords || [])
      .filter((enrollment) => enrollment.section_id === section.id)
      .map((enrollment) => enrollment.student_id)
    coursesGrouped[courseId].totalStudents += new Set(studentsInSection).size
  })

  const classes = Object.values(coursesGrouped)
    .map((group) => {
      const course = (db.courseCatalog || []).find((item) => item.id === group.courseId)
      if (!course) return null
      return {
        id: group.courseId,
        code: course.course_code,
        title: course.title,
        section: group.sections.join(', '),
        credits: course.credits,
        students: group.totalStudents,
      }
    })
    .filter(Boolean)

  return (
    <>
      <PageHeader title="Assigned Classes" />
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mt-6">
        {classes.map(cls => (
          <Card key={cls.id} className="border-t-4 border-t-brand hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-bold text-accent tracking-wide uppercase">{cls.code}</p>
                <h3 className="mt-1 font-serif text-xl font-semibold text-brand">{cls.title}</h3>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2 text-sm text-text-muted">
              <div className="flex justify-between">
                <span>Section:</span>
                <span className="font-semibold text-text">{cls.section}</span>
              </div>
              <div className="flex justify-between">
                <span>Credits:</span>
                <span className="font-semibold text-text">{cls.credits}</span>
              </div>
              <div className="flex justify-between">
                <span>Enrolled Students:</span>
                <span className="font-semibold text-text">{cls.students}</span>
              </div>
            </div>
            <div className="mt-6">
              <Button 
                className="w-full" 
                variant="secondary"
                onClick={() => alert('Section details view is currently API-only. Please manage course assets using the Study Materials tab.')}
              >
                View Details
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </>
  )
}
