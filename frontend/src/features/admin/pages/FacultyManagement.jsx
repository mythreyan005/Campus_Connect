import { useState } from 'react'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { AdminManagementPage } from '../components/AdminManagementPage.jsx'
import { Button } from '../../../components/common/Button.jsx'

export function FacultyManagement({ hideHeader = false }) {
  const { db, addFacultyMember, updateFacultyMember, deleteFacultyMember, assignFacultyCourses } = useUniversity()
  
  const [selectedFaculty, setSelectedFaculty] = useState(null)
  const [facultyCourses, setFacultyCourses] = useState([])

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
    { name: 'authStatus', label: 'Credential status', required: true, type: 'select', options: ['Active', 'Blocked'] },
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

  const handleManageCourses = (facultyRecord) => {
    // Find all course IDs currently assigned to this faculty
    const assignedIds = db.sectionRecords
      .filter(s => Number(s.faculty_id) === Number(facultyRecord.id))
      .map(s => Number(s.course_id))
    setFacultyCourses([...new Set(assignedIds)])
    setSelectedFaculty(facultyRecord)
  }

  return (
    <>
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
        filters={['Active', 'Blocked', ...deptCodes]}
        formPanelVariant="wide"
        getRecordLabel={(record) => record.name}
        records={records}
        onSave={handleSave}
        onDelete={handleDelete}
        onManageCourses={handleManageCourses}
        searchKeys={['employee_id', 'name', 'email', 'department_code', 'username']}
        title="Faculty Management"
        hideHeader={hideHeader}
      />

      {selectedFaculty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white rounded-lg p-6 shadow-xl border border-border">
            <h3 className="font-serif text-lg font-semibold text-brand mb-4">Manage Course Allocations</h3>
            <p className="text-sm text-text-muted mb-4">
              Assign subjects to <strong>{selectedFaculty.name}</strong>. Once assigned, they can manage attendance, marks, and upload study/exam materials for these subjects.
            </p>
            
            <div className="space-y-3 max-h-60 overflow-y-auto border border-border/60 p-3 rounded-md mb-6">
              {db.courseCatalog
                .filter(c => Number(c.department_id) === Number(selectedFaculty.department_id) || Number(c.department_id) === 1)
                .map(course => {
                  const assigned = facultyCourses.includes(Number(course.id))
                  return (
                    <label key={course.id} className="flex items-start gap-3 text-sm font-medium text-text cursor-pointer hover:bg-brand-light p-2 rounded-md">
                      <input
                        type="checkbox"
                        checked={assigned}
                        onChange={() => {
                          if (assigned) {
                            setFacultyCourses(facultyCourses.filter(id => Number(id) !== Number(course.id)))
                          } else {
                            setFacultyCourses([...facultyCourses, Number(course.id)])
                          }
                        }}
                        className="mt-1 rounded border-border text-brand focus:ring-brand size-4"
                      />
                      <div>
                        <p className="font-semibold text-brand">{course.course_code} - {course.title}</p>
                        <p className="text-xs text-text-muted">{course.credits} Credits • Semester {course.semester}</p>
                      </div>
                    </label>
                  )
                })}
            </div>

            <div className="flex justify-end gap-3">
              <Button onClick={() => setSelectedFaculty(null)} variant="secondary" className="text-sm px-4">
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  await assignFacultyCourses(selectedFaculty.id, facultyCourses)
                  setSelectedFaculty(null)
                }}
                variant="primary"
                className="text-sm px-4"
              >
                Save Allocations
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
