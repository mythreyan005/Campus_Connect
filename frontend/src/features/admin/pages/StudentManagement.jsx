import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { AdminManagementPage } from '../components/AdminManagementPage.jsx'

export function StudentManagement({ hideHeader = false }) {
  const { db, addStudent, deleteStudent, updateStudentDetail } = useUniversity()

  const deptCodes = (db.departmentRecords || []).map(d => d.code)
  const semesterTerms = (db.semesterRecords || []).map(s => s.term)
  const uniqueSections = ['A', 'B', 'C']

  const fields = [
    { name: 'reg_no', label: 'Register Number', required: true },
    { name: 'name', label: 'Full name', required: true },
    { name: 'email', label: 'University email', required: true, type: 'email' },
    { name: 'phone', label: 'Phone number' },
    { name: 'address', label: 'Local address', type: 'textarea' },
    {
      name: 'department_code',
      label: 'Department',
      required: true,
      type: 'select',
      options: deptCodes
    },
    {
      name: 'semester_term',
      label: 'Semester',
      required: true,
      type: 'select',
      options: semesterTerms
    },
    {
      name: 'section_name',
      label: 'Section',
      required: true,
      type: 'select',
      options: uniqueSections
    },
    { name: 'username', label: 'Login username', required: true },
    { name: 'authStatus', label: 'Credential status', required: true, type: 'select', options: ['Active', 'Blocked'] },
  ]

  const columns = [
    {
      key: 'name',
      label: 'Student',
      render: (record) => (
        <div>
          <p className="font-semibold text-brand">{record.name}</p>
          <p className="text-xs text-text-muted">{record.email} | {record.reg_no}</p>
        </div>
      ),
    },
    { key: 'department_code', label: 'Department' },
    { key: 'semester_term', label: 'Semester' },
    { key: 'section_name', label: 'Section' },
    { key: 'username', label: 'Username' },
    { key: 'authStatus', label: 'Credentials', isStatus: true },
  ]

  // Map raw student records to matching fields including credentials
  const records = (db.studentRecords || []).map(s => {
    const dept = db.departmentRecords?.find(d => Number(d.id) === Number(s.department_id));
    const sem = db.semesterRecords?.find(sm => Number(sm.id) === Number(s.semester_id));
    const sec = db.sectionRecords?.find(sc => Number(sc.id) === Number(s.section_id));
    const cred = db.user_credentials?.find(c => c.registration_no === s.reg_no || c.email === s.email);

    return {
      ...s,
      department_code: dept ? dept.code : 'N/A',
      semester_term: sem ? sem.term : 'N/A',
      section_name: sec ? sec.section_name : 'N/A',
      username: cred?.email?.split('@')[0] || s.email?.split('@')[0] || '',
      authStatus: cred ? (cred.authStatus || 'Active') : 'Active'
    }
  })

  const handleSave = (record, mode) => {
    const deptObj = db.departmentRecords?.find(d => d.code === record.department_code) || db.departmentRecords?.[0];
    const semObj = db.semesterRecords?.find(s => s.term === record.semester_term) || db.semesterRecords?.[0];
    const secObj = db.sectionRecords?.find(s => s.section_name === record.section_name && Number(s.semester_id) === Number(semObj?.id)) || db.sectionRecords?.[0];

    const payload = {
      id: record.id,
      reg_no: record.reg_no,
      name: record.name,
      email: record.email,
      phone: record.phone || '',
      address: record.address || '',
      department_id: deptObj ? deptObj.id : 1,
      semester_id: semObj ? semObj.id : 1,
      section_id: secObj ? secObj.id : 1,
    }

    if (mode === 'edit') {
      updateStudentDetail(record.id, payload)
    } else {
      // Use central context method to also build enrollments
      addStudent({
        regNo: record.reg_no,
        name: record.name,
        email: record.email,
        phone: record.phone,
        address: record.address,
        department: deptObj ? deptObj.name : '',
        semester: semObj ? semObj.term : '',
        section: secObj ? secObj.section_name : '',
      })
    }
  }

  const handleDelete = (record) => {
    deleteStudent(record.email)
  }

  return (
    <AdminManagementPage
      columns={columns}
      createButtonLabel="New student"
      emptyRecord={{
        reg_no: '',
        name: '',
        email: '',
        phone: '',
        address: '',
        department_code: deptCodes[0] || '',
        semester_term: semesterTerms[0] || '',
        section_name: uniqueSections[0],
        username: '',
        authStatus: 'Active',
      }}
      fields={fields}
      filters={['Active', 'Blocked', ...deptCodes]}
      formPanelVariant="wide"
      getRecordLabel={(record) => record.name}
      records={records}
      onSave={handleSave}
      onDelete={handleDelete}
      searchKeys={['reg_no', 'name', 'email', 'department_code', 'username']}
      title="Student Management"
      hideHeader={hideHeader}
    />
  )
}
