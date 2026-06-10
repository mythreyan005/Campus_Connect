import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { AdminManagementPage } from '../components/AdminManagementPage.jsx'

const fields = [
  { name: 'academic_year', label: 'Academic Year (e.g. 2025-2026)', required: true },
  { name: 'term', label: 'Term Name (e.g. I, IV, VI)', required: true },
  { name: 'status', label: 'Semester status', required: true, type: 'select', options: ['Active', 'Inactive'] },
]

const columns = [
  {
    key: 'term',
    label: 'Term / Semester',
    render: (record) => (
      <div>
        <p className="font-semibold text-brand">Semester {record.term}</p>
        <p className="text-xs text-text-muted">ID: {record.id}</p>
      </div>
    ),
  },
  { key: 'academic_year', label: 'Academic Year' },
  { key: 'status', label: 'Status', isStatus: true },
]

export function SemesterManagement() {
  const { db, addSemester, updateSemester, deleteSemester } = useUniversity()

  const records = db.semesterRecords || []

  const handleSave = (record, mode) => {
    const payload = {
      id: record.id,
      academic_year: record.academic_year,
      term: record.term,
      status: record.status || 'Active'
    }

    if (mode === 'edit') {
      updateSemester(record.id, payload)
    } else {
      addSemester(payload)
    }
  }

  const handleDelete = (record) => {
    deleteSemester(record.id)
  }

  return (
    <AdminManagementPage
      columns={columns}
      createButtonLabel="New semester term"
      emptyRecord={{
        academic_year: '2025-2026',
        term: '',
        status: 'Active',
      }}
      fields={fields}
      filters={['Active', 'Inactive']}
      getRecordLabel={(record) => `Semester ${record.term} (${record.academic_year})`}
      records={records}
      onSave={handleSave}
      onDelete={handleDelete}
      searchKeys={['id', 'academic_year', 'term', 'status']}
      title="Semester Management"
    />
  )
}
