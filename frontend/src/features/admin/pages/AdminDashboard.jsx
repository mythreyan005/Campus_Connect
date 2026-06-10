import { Link } from 'react-router'
import { Button } from '../../../components/common/Button.jsx'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { adminTasks } from '../data/adminDemoData.js'

const managementAreas = [
  {
    title: 'Student Management',
    description: 'Create and update student records, semester details, and section assignments.',
    path: '/admin/students',
    action: 'Manage students',
  },
  {
    title: 'Faculty Management',
    description: 'Create and update faculty records, departments, and credentials.',
    path: '/admin/faculty',
    action: 'Manage faculty',
  },
  {
    title: 'Course Management',
    description: 'Maintain course records, credits, department details, and assigned staff.',
    path: '/admin/courses',
    action: 'Manage courses',
  },
  {
    title: 'Department Records',
    description: 'Maintain department codes, names, and established years.',
    path: '/admin/departments',
    action: 'Manage departments',
  },
]

export function AdminDashboard() {
  const { db } = useUniversity()
  const roleCount = new Set((db.user_credentials || []).map((user) => user.role)).size

  const dynamicSummary = [
    { label: 'Active students', value: String(db.students.length), note: 'Verified enrolled profiles' },
    { label: 'Courses offered', value: String(db.courseCatalog?.length || 0), note: 'Active subject catalog' },
    { label: 'Departments', value: String(db.departmentRecords?.length || 0), note: 'Subject departments' },
    { label: 'Permission groups', value: String(roleCount), note: 'Values present in credential roles' },
  ]

  return (
    <>
      <PageHeader
        actions={
          <div className="flex gap-2">
            <Button as={Link} to="/admin/students">
              Students
            </Button>
            <Button as={Link} to="/admin/faculty" variant="secondary">
              Faculty
            </Button>
          </div>
        }
        title="Admin Dashboard"
      />

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {dynamicSummary.map((item) => (
          <Card className="border-l-4 border-l-accent bg-white" key={item.label}>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-text-muted">{item.label}</p>
            <p className="mt-3 font-serif text-3xl font-bold text-brand">{item.value}</p>
            <p className="mt-1 text-sm text-text-muted">{item.note}</p>
          </Card>
        ))}
      </section>

      <section className="mt-6 grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <div className="flex flex-col gap-1">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Management modules</p>
            <h2 className="font-serif text-xl font-semibold text-brand">Student and faculty administration</h2>
          </div>
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {managementAreas.map((area) => (
              <article className="rounded-md border border-border bg-white p-4" key={area.title}>
                <h3 className="font-serif text-lg font-semibold text-brand">{area.title}</h3>
                <p className="mt-2 min-h-12 text-sm leading-6 text-text-muted">{area.description}</p>
                <Button as={Link} className="mt-4 min-h-9 px-3" to={area.path} variant="primary">
                  {area.action}
                </Button>
              </article>
            ))}
          </div>
        </Card>

        <Card>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Admin queue</p>
          <h2 className="mt-1 font-serif text-xl font-semibold text-brand">Pending admin actions</h2>
          <div className="mt-5 space-y-3">
            {adminTasks.map((task) => (
              <article className="rounded-md border border-border bg-white p-4" key={task.item}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-text-heading">{task.item}</h3>
                    <p className="mt-1 text-xs text-text-muted">{task.owner}</p>
                  </div>
                  <span className="rounded-md border border-border px-2 py-1 text-xs font-bold text-text-muted">
                    {task.due}
                  </span>
                </div>
                <p className="mt-3 text-sm text-text-muted">{task.status}</p>
              </article>
            ))}
          </div>
        </Card>
      </section>
    </>
  )
}
