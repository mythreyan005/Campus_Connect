import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { AdminManagementPage } from '../components/AdminManagementPage.jsx'

const fields = [
  { name: 'code', label: 'Department code', required: true },
  { name: 'name', label: 'Department name', required: true },
  { name: 'established_year', label: 'Established year', required: true, type: 'number' },
]

const columns = [
  {
    key: 'name',
    label: 'Department',
    render: (record) => (
      <div>
        <p className="font-semibold text-brand">{record.name}</p>
        <p className="text-xs text-text-muted">ID: {record.id}</p>
      </div>
    ),
  },
  { key: 'code', label: 'Code' },
  { key: 'established_year', label: 'Established Year' },
]

export function DepartmentManagement() {
  const { db, addDepartment, updateDepartment, deleteDepartment } = useUniversity()

  const handleSave = (record, mode) => {
    if (mode === 'edit') {
      updateDepartment(record.id, record)
    } else {
      addDepartment(record)
    }
  }

  const handleDelete = (record) => {
    deleteDepartment(record.id)
  }

  return (
    <AdminManagementPage
      columns={columns}
      createButtonLabel="New department"
      emptyRecord={{
        code: '',
        name: '',
        established_year: String(new Date().getFullYear()),
      }}
      fields={fields}
      filters={db.departmentRecords?.map(d => d.code) || []}
      getRecordLabel={(record) => record.name}
      records={db.departmentRecords || []}
      onSave={handleSave}
      onDelete={handleDelete}
      searchKeys={['id', 'code', 'name', 'established_year']}
      title="Department Management"
    />
  )
}
