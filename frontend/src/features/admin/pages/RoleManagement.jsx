import { AdminManagementPage } from '../components/AdminManagementPage.jsx'
import { adminRoles } from '../data/adminDemoData.js'

const fields = [
  { name: 'id', label: 'Role ID', required: true },
  { name: 'name', label: 'Role name', required: true },
  { name: 'scope', label: 'Access scope', required: true },
  { name: 'users', label: 'Assigned users', required: true, type: 'number' },
  { name: 'permissions', label: 'Permissions', required: true, type: 'textarea', full: true },
  { name: 'status', label: 'Status', required: true, type: 'select', options: ['Active', 'Inactive'] },
]

const columns = [
  {
    key: 'name',
    label: 'Role',
    render: (record) => (
      <div>
        <p className="font-semibold text-brand">{record.name}</p>
        <p className="text-xs text-text-muted">{record.scope}</p>
      </div>
    ),
  },
  { key: 'users', label: 'Users' },
  { key: 'permissions', label: 'Permissions' },
  { key: 'status', label: 'Status', isStatus: true },
]

export function RoleManagement() {
  return (
    <AdminManagementPage
      columns={columns}
      createButtonLabel="New role"
      emptyRecord={{
        id: '',
        name: '',
        scope: '',
        users: '',
        permissions: '',
        status: 'Active',
      }}
      fields={fields}
      filters={['Active', 'Inactive', 'Full management access', 'Student and faculty records', 'Teaching workspace', 'Student workspace']}
      getRecordLabel={(record) => record.name}
      initialRecords={adminRoles}
      searchKeys={['id', 'name', 'scope', 'permissions', 'status']}
      title="Permission Management"
    />
  )
}
