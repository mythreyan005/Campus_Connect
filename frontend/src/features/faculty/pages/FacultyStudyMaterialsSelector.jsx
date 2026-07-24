import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { useNavigate } from 'react-router'
import { useAuth } from '../../../hooks/useAuth.js'
import { BookOpen } from 'lucide-react'

export function FacultyStudyMaterialsSelector() {
  const { db } = useUniversity()
  const { user } = useAuth()
  const navigate = useNavigate()

  const facultyRecord = (db.facultyRecords || []).find(
    (f) => f.email?.toLowerCase() === user?.email?.toLowerCase()
  )

  const assignedSections = (db.sectionRecords || []).filter(
    (section) => Number(section.faculty_id) === Number(facultyRecord?.id)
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
      <PageHeader 
        title="Study Materials" 
        description="Select an assigned class to upload, manage, and share slides, notes, or practice resources with your students."
      />
      
      {classes.length === 0 ? (
        <Card className="mt-6 py-12 text-center flex flex-col items-center justify-center text-text-muted gap-3">
          <BookOpen className="h-10 w-10 text-accent" />
          <div>
            <p className="text-sm font-bold text-brand">No courses assigned</p>
            <p className="text-xs mt-1">You are currently not assigned to teach any courses in the system catalog.</p>
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mt-6">
          {classes.map(cls => (
            <Card key={cls.id} className="border-t-4 border-t-brand hover:shadow-md transition-all duration-300 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs font-bold text-accent tracking-wide uppercase">{cls.code}</p>
                    <h3 className="mt-1 font-serif text-xl font-semibold text-brand leading-tight">{cls.title}</h3>
                  </div>
                </div>
                <div className="mt-4 flex flex-col gap-2 text-sm text-text-muted">
                  <div className="flex justify-between">
                    <span>Assigned Sections:</span>
                    <span className="font-semibold text-text">{cls.section}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Credits:</span>
                    <span className="font-semibold text-text">{cls.credits} Credits</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Students:</span>
                    <span className="font-semibold text-text">{cls.students} Enrolled</span>
                  </div>
                </div>
              </div>
              <div className="mt-6">
                <Button 
                  className="w-full font-bold flex items-center justify-center gap-1.5" 
                  onClick={() => navigate(`/faculty/courses/${cls.code}/materials`)}
                >
                  <BookOpen className="h-4 w-4" />
                  Manage Materials
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
