import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { AdminManagementPage } from '../components/AdminManagementPage.jsx'

export function SectionManagement() {
  const { db, addSection, updateSection, deleteSection } = useUniversity()

  const semesterOptions = (db.semesterRecords || []).map(s => s.term)
  const courseOptions = (db.courseCatalog || []).map(c => c.course_code)
  const facultyOptions = (db.facultyRecords || []).map(f => f.email)
  const sectionChoices = ['A', 'B', 'C', 'D']

  const fields = [
    {
      name: 'section_name',
      label: 'Section Label',
      required: true,
      type: 'select',
      options: sectionChoices
    },
    {
      name: 'semester_term',
      label: 'Academic Semester / Term',
      required: true,
      type: 'select',
      options: semesterOptions
    },
    {
      name: 'course_code',
      label: 'Subject / Course Code',
      required: true,
      type: 'select',
      options: courseOptions
    },
    {
      name: 'faculty_email',
      label: 'Assigned Instructor',
      required: true,
      type: 'select',
      options: facultyOptions
    },
  ]

  const columns = [
    {
      key: 'section_name',
      label: 'Section Info',
      render: (record) => (
        <div>
          <p className="font-semibold text-brand">Section {record.section_name}</p>
          <p className="text-xs text-text-muted">Section ID: {record.id}</p>
        </div>
      ),
    },
    {
      key: 'course_code',
      label: 'Course / Code',
      render: (record) => (
        <div>
          <p className="font-semibold text-text">{record.course_title}</p>
          <p className="text-xs text-brand font-medium">{record.course_code}</p>
        </div>
      )
    },
    { key: 'semester_term', label: 'Semester' },
    { key: 'faculty_name', label: 'Faculty Instructor' },
  ]

  // Map raw section records to descriptive display labels
  const records = (db.sectionRecords || []).map(s => {
    const sem = db.semesterRecords?.find(sm => Number(sm.id) === Number(s.semester_id));
    const course = db.courseCatalog?.find(c => Number(c.id) === Number(s.course_id));
    const faculty = db.facultyRecords?.find(f => Number(f.id) === Number(s.faculty_id));

    return {
      ...s,
      semester_term: sem ? sem.term : 'N/A',
      course_code: course ? course.course_code : 'N/A',
      course_title: course ? course.title : 'N/A',
      faculty_email: faculty ? faculty.email : 'N/A',
      faculty_name: faculty ? faculty.name : 'N/A'
    }
  })

  const handleSave = (record, mode) => {
    const semObj = db.semesterRecords?.find(s => s.term === record.semester_term) || db.semesterRecords?.[0];
    const courseObj = db.courseCatalog?.find(c => c.course_code === record.course_code) || db.courseCatalog?.[0];
    const facultyObj = db.facultyRecords?.find(f => f.email === record.faculty_email) || db.facultyRecords?.[0];

    const payload = {
      id: record.id,
      section_name: record.section_name,
      semester_id: semObj ? semObj.id : 1,
      course_id: courseObj ? courseObj.id : 1,
      faculty_id: facultyObj ? facultyObj.id : 1
    }

    if (mode === 'edit') {
      updateSection(record.id, payload)
    } else {
      addSection(payload)
    }
  }

  const handleDelete = (record) => {
    deleteSection(record.id)
  }

  return (
    <AdminManagementPage
      columns={columns}
      createButtonLabel="New class section"
      emptyRecord={{
        section_name: sectionChoices[0],
        semester_term: semesterOptions[0] || '',
        course_code: courseOptions[0] || '',
        faculty_email: facultyOptions[0] || '',
      }}
      fields={fields}
      filters={semesterOptions}
      getRecordLabel={(record) => `Section ${record.section_name} - ${record.course_code}`}
      records={records}
      onSave={handleSave}
      onDelete={handleDelete}
      searchKeys={['id', 'section_name', 'course_code', 'semester_term', 'faculty_name']}
      title="Section Allocations"
    />
  )
}
