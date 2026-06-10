import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { AdminManagementPage } from '../components/AdminManagementPage.jsx'

export function EnrollmentManagement() {
  const { db, addEnrollment, updateEnrollment, deleteEnrollment } = useUniversity()

  // Generate options lists
  const studentChoices = (db.studentRecords || []).map(s => {
    return `${s.id} - ${s.name} (${s.reg_no})`;
  })

  const sectionChoices = (db.sectionRecords || []).map(s => {
    const course = db.courseCatalog?.find(c => Number(c.id) === Number(s.course_id));
    const term = db.semesterRecords?.find(sm => Number(sm.id) === Number(s.semester_id));
    return `${s.id} - Sec ${s.section_name} - ${course?.course_code || ''} (${course?.title || ''})`;
  })

  const fields = [
    {
      name: 'student_display',
      label: 'Student Enrolling',
      required: true,
      type: 'select',
      options: studentChoices
    },
    {
      name: 'section_display',
      label: 'Allocated Class Section',
      required: true,
      type: 'select',
      options: sectionChoices
    },
    { name: 'cia1', label: 'CIA 1 Score (Max 20)', type: 'number' },
    { name: 'cia2', label: 'CIA 2 Score (Max 20)', type: 'number' },
    { name: 'assignment', label: 'Assignment Score (Max 10)', type: 'number' },
    { name: 'end_term', label: 'End Term Score (Max 50)', type: 'number' },
  ]

  const columns = [
    {
      key: 'student_display',
      label: 'Student',
      render: (record) => {
        const parts = record.student_display?.split(' - ') || []
        const studentInfo = parts.slice(1).join(' - ')
        return (
          <div>
            <p className="font-semibold text-brand">{studentInfo}</p>
            <p className="text-xs text-text-muted">Student ID: {parts[0]}</p>
          </div>
        )
      }
    },
    {
      key: 'section_display',
      label: 'Class Allocation Section',
      render: (record) => {
        const parts = record.section_display?.split(' - ') || []
        const secInfo = parts.slice(1).join(' - ')
        return (
          <div>
            <p className="font-semibold text-text">{secInfo}</p>
            <p className="text-xs text-text-muted">Section ID: {parts[0]}</p>
          </div>
        )
      }
    },
    {
      key: 'cia_sum',
      label: 'Internals (Max 50)',
      render: (record) => {
        const totalInternals = (Number(record.cia1 || 0) + Number(record.cia2 || 0) + Number(record.assignment || 0));
        return (
          <span className="font-semibold text-brand">
            {totalInternals} marks
          </span>
        )
      }
    },
    {
      key: 'end_term',
      label: 'End Term (Max 50)',
      render: (record) => `${record.end_term ?? 0} marks`
    },
    {
      key: 'total',
      label: 'Overall Grade',
      render: (record) => {
        const gradeObj = db.gradeRecords?.find(g => Number(g.id) === Number(record.grade_id));
        return (
          <div>
            <p className="font-bold text-accent">{record.total ?? 0} / 100</p>
            <span className="inline-block rounded bg-brand-light px-2 py-0.5 text-xs font-bold text-brand uppercase mt-0.5">
              Grade {gradeObj ? gradeObj.letter : 'F'}
            </span>
          </div>
        )
      }
    },
  ]

  const records = (db.enrollmentRecords || []).map(e => {
    const student = db.studentRecords?.find(s => Number(s.id) === Number(e.student_id));
    const section = db.sectionRecords?.find(s => Number(s.id) === Number(e.section_id));
    const course = section ? db.courseCatalog?.find(c => Number(c.id) === Number(section.course_id)) : null;

    return {
      ...e,
      student_display: student 
        ? `${e.student_id} - ${student.name} (${student.reg_no})` 
        : `Student ID: ${e.student_id}`,
      section_display: section 
        ? `${e.section_id} - Sec ${section.section_name} - ${course?.course_code || ''} (${course?.title || ''})` 
        : `Section ID: ${e.section_id}`,
    }
  })

  const handleSave = (record, mode) => {
    let student_id = record.student_display;
    if (typeof student_id === 'string' && student_id.includes(' - ')) {
      student_id = student_id.split(' - ')[0];
    }

    let section_id = record.section_display;
    if (typeof section_id === 'string' && section_id.includes(' - ')) {
      section_id = section_id.split(' - ')[0];
    }

    const payload = {
      id: record.id,
      student_id: Number(student_id),
      section_id: Number(section_id),
      cia1: Number(record.cia1 || 0),
      cia2: Number(record.cia2 || 0),
      assignment: Number(record.assignment || 0),
      end_term: Number(record.end_term || 0),
    }

    if (mode === 'edit') {
      updateEnrollment(record.id, payload)
    } else {
      addEnrollment(payload)
    }
  }

  const handleDelete = (record) => {
    deleteEnrollment(record.id)
  }

  return (
    <AdminManagementPage
      columns={columns}
      createButtonLabel="Add course registration"
      emptyRecord={{
        student_display: studentChoices[0] || '',
        section_display: sectionChoices[0] || '',
        cia1: '0',
        cia2: '0',
        assignment: '0',
        end_term: '0',
      }}
      fields={fields}
      filters={[]}
      getRecordLabel={(record) => `Enrollment ID: ${record.id}`}
      records={records}
      onSave={handleSave}
      onDelete={handleDelete}
      searchKeys={['id', 'student_display', 'section_display', 'total']}
      title="Course Registrations"
    />
  )
}
