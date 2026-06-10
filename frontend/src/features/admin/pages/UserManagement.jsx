import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { AdminManagementPage } from '../components/AdminManagementPage.jsx'

const fields = [
  { name: 'email', label: 'University email', required: true, type: 'email' },
  { name: 'role', label: 'Role', required: true, type: 'select', options: ['Student', 'Faculty', 'Admin'] },
  { name: 'registration_no', label: 'Registration / Employee ID', required: true },
  { name: 'authStatus', label: 'Credential status', required: true, type: 'select', options: ['Active', 'Password reset due', 'Blocked'] },
]

const columns = [
  {
    key: 'email',
    label: 'User Account',
    render: (record) => (
      <div>
        <p className="font-semibold text-brand">{record.email}</p>
        <p className="text-xs text-text-muted">Account ID: {record.id}</p>
      </div>
    ),
  },
  {
    key: 'role',
    label: 'Role',
    render: (record) => (
      <span className="font-semibold capitalize">{record.role}</span>
    )
  },
  { key: 'registration_no', label: 'Reg/Employee ID' },
  { key: 'authStatus', label: 'Credentials', isStatus: true },
]

export function UserManagement() {
  const { db, addUserCredential, updateUserCredential, deleteUserCredential } = useUniversity()

  // Bind to centralized credentials list
  const records = (db.user_credentials || []).map(c => ({
    ...c,
    authStatus: c.authStatus || 'Active'
  }))

  const handleSave = (record, mode) => {
    const payload = {
      id: record.id,
      email: record.email,
      role: String(record.role).toLowerCase(),
      registration_no: record.registration_no,
      authStatus: record.authStatus || 'Active'
    }

    if (mode === 'edit') {
      updateUserCredential(record.id, payload)
    } else {
      addUserCredential(payload)
    }
  }

  const handleDelete = (record) => {
    deleteUserCredential(record.id)
  }

  return (
    <AdminManagementPage
      columns={columns}
      createButtonLabel="New user credential"
      emptyRecord={{
        email: '',
        role: 'Student',
        registration_no: '',
        authStatus: 'Active',
      }}
      fields={fields}
      filters={['student', 'faculty', 'admin', 'Active', 'Password reset due', 'Blocked']}
      formPanelVariant="wide"
      getRecordLabel={(record) => record.email}
      records={records}
      onSave={handleSave}
      onDelete={handleDelete}
      searchKeys={['id', 'email', 'role', 'registration_no', 'authStatus']}
      title="User Management"
    />
  )
}
