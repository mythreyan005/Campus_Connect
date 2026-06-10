import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { AdminManagementPage } from '../components/AdminManagementPage.jsx'

export function CourseManagement() {
  const { db, addCourse, updateCourse, deleteCourse } = useUniversity()

  const deptCodes = (db.departmentRecords || []).map(d => d.code)

  const fields = [
    { name: 'course_code', label: 'Course code', required: true },
    { name: 'title', label: 'Course title', required: true },
    { name: 'credits', label: 'Credits', required: true, type: 'number' },
    {
      name: 'department_code',
      label: 'Department',
      required: true,
      type: 'select',
      options: deptCodes
    },
    {
      name: 'semester',
      label: 'Semester',
      required: true,
      type: 'select',
      options: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
    },
  ]

  const columns = [
    {
      key: 'title',
      label: 'Course',
      render: (record) => (
        <div>
          <p className="font-semibold text-brand">{record.title}</p>
          <p className="text-xs text-text-muted">{record.course_code}</p>
        </div>
      ),
    },
    { key: 'id', label: 'ID' },
    { key: 'credits', label: 'Credits' },
    {
      key: 'semester',
      label: 'Semester',
      render: (record) => record.semester ? `Semester ${record.semester}` : 'Semester I'
    },
    {
      key: 'department_code',
      label: 'Department',
      render: (record) => {
        const dept = db.departmentRecords?.find(d => d.code === record.department_code);
        return dept ? `${dept.code} - ${dept.name}` : record.department_code;
      }
    },
  ]

  const records = (db.courseCatalog || []).map(c => {
    const dept = db.departmentRecords?.find(d => Number(d.id) === Number(c.department_id));
    return {
      ...c,
      department_code: dept ? dept.code : 'N/A',
      semester: c.semester || 'I'
    }
  })

  const handleSave = (record, mode) => {
    const deptObj = db.departmentRecords?.find(d => d.code === record.department_code);
    const departmentId = deptObj ? deptObj.id : 1;

    const payload = {
      courseCode: record.course_code,
      title: record.title,
      credits: Number(record.credits),
      departmentId,
      semester: record.semester || 'I'
    }

    if (mode === 'edit') {
      updateCourse(record.id, payload)
    } else {
      addCourse(payload)
    }
  }

  const handleDelete = (record) => {
    deleteCourse(record.id)
  }

  return (
    <AdminManagementPage
      columns={columns}
      createButtonLabel="New course"
      emptyRecord={{
        course_code: '',
        title: '',
        credits: '3',
        department_code: deptCodes[0] || '',
        semester: 'I',
      }}
      fields={fields}
      filters={deptCodes}
      getRecordLabel={(record) => record.title}
      records={records}
      onSave={handleSave}
      onDelete={handleDelete}
      searchKeys={['id', 'course_code', 'title', 'credits', 'department_code', 'semester']}
      title="Course Management"
    />
  )
}

