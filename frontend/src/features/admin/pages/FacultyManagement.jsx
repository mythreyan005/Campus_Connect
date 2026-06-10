import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { AdminManagementPage } from '../components/AdminManagementPage.jsx'

export function FacultyManagement() {
  const { db, addFacultyMember, updateFacultyMember, deleteFacultyMember } = useUniversity()

  const deptCodes = (db.departmentRecords || []).map(d => d.code)

  const fields = [
    { name: 'employee_id', label: 'Faculty Employee ID', required: true },
    { name: 'name', label: 'Full name', required: true },
    { name: 'email', label: 'University email', required: true, type: 'email' },
    { name: 'phone', label: 'Phone number' },
    { name: 'designation', label: 'Designation', required: true },
    {
      name: 'department_code',
      label: 'Department',
      required: true,
      type: 'select',
      options: deptCodes
    },
    { name: 'username', label: 'Login username', required: true },
    { name: 'authStatus', label: 'Credential status', required: true, type: 'select', options: ['Active', 'Password reset due', 'Blocked'] },
  ]

  const columns = [
    {
      key: 'name',
      label: 'Faculty Member',
      render: (record) => (
        <div>
          <p className="font-semibold text-brand">{record.name}</p>
          <p className="text-xs text-text-muted">{record.email}</p>
        </div>
      ),
    },
    { key: 'employee_id', label: 'Employee ID' },
    { key: 'designation', label: 'Designation' },
    { key: 'department_code', label: 'Department' },
    { key: 'phone', label: 'Phone' },
    { key: 'authStatus', label: 'Credentials', isStatus: true },
  ]

  // Map raw faculty records to matching fields including credential info
  const records = (db.facultyRecords || []).map(f => {
    const dept = db.departmentRecords?.find(d => Number(d.id) === Number(f.department_id));
    const cred = db.user_credentials?.find(c => c.registration_no === f.employee_id || c.email === f.email);
    return {
      ...f,
      department_code: dept ? dept.code : 'N/A',
      username: cred?.email?.split('@')[0] || f.email?.split('@')[0] || '',
      authStatus: cred ? (cred.authStatus || 'Active') : 'Active'
    }
  })

  const handleSave = (record, mode) => {
    const deptObj = db.departmentRecords?.find(d => d.code === record.department_code);
    const department_id = deptObj ? deptObj.id : 1;

    const payload = {
      id: record.id,
      employee_id: record.employee_id,
      name: record.name,
      email: record.email,
      phone: record.phone || '',
      designation: record.designation || 'Professor',
      department_id
    }

    if (mode === 'edit') {
      updateFacultyMember(record.id, payload)
    } else {
      addFacultyMember(payload)
    }
  }

  const handleDelete = (record) => {
    deleteFacultyMember(record.id)
  }

  return (
    <AdminManagementPage
      columns={columns}
      createButtonLabel="New faculty"
      emptyRecord={{
        employee_id: '',
        name: '',
        email: '',
        phone: '',
        designation: 'Professor',
        department_code: deptCodes[0] || '',
        username: '',
        authStatus: 'Active',
      }}
      fields={fields}
      filters={['Active', 'Password reset due', 'Blocked', ...deptCodes]}
      formPanelVariant="wide"
      getRecordLabel={(record) => record.name}
      records={records}
      onSave={handleSave}
      onDelete={handleDelete}
      searchKeys={['employee_id', 'name', 'email', 'department_code', 'username']}
      title="Faculty Management"
    />
  )
}
