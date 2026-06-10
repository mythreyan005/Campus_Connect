import { useState } from 'react'
import { Link } from 'react-router'
import * as XLSX from 'xlsx'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'

export function FacultyStudents() {
  const { db } = useUniversity()
  const [sectionFilter, setSectionFilter] = useState('All')

  const filteredStudents = db.students.filter(student => {
    if (sectionFilter === 'All') return true
    return student.section === sectionFilter
  })

  const handleExport = () => {
    const dataToExport = filteredStudents.map(student => ({
      'Register No.': student.regNo,
      'Name': student.name,
      'Section': `Section ${student.section}`,
      'Semester': `Semester ${student.semester}`,
      'Status': 'Active'
    }))

    const ws = XLSX.utils.json_to_sheet(dataToExport)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Students')
    
    const fileName = sectionFilter === 'All' 
      ? 'student_list_all_sections.xlsx' 
      : `student_list_section_${sectionFilter}.xlsx`
    XLSX.writeFile(wb, fileName)
  }

  return (
    <>
      <PageHeader 
        title="Student List Management" 
        description="Monitor, view academic transcripts, and manage subject standings for enrolled students."
      />
      <Card className="mt-6">
        <div className="mb-6 flex gap-4">
          <select 
            value={sectionFilter} 
            onChange={(e) => setSectionFilter(e.target.value)}
            className="px-3 py-2 border border-border rounded-md text-sm text-text w-full max-w-xs focus:outline-none focus:border-accent bg-white"
          >
            <option value="All">All Sections</option>
            <option value="A">Section A (Cryptography)</option>
            <option value="B">Section B (Agile Software)</option>
          </select>
          <Button onClick={handleExport} variant="secondary">Export List</Button>
        </div>
        
        {filteredStudents.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-border bg-surface-muted text-brand uppercase text-xs">
                  <th className="p-3 font-bold">Register No.</th>
                  <th className="p-3 font-bold">Name</th>
                  <th className="p-3 font-bold">Section</th>
                  <th className="p-3 font-bold">Semester</th>
                  <th className="p-3 font-bold">Status</th>
                  <th className="p-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map(student => (
                  <tr key={student.regNo} className="border-b border-border hover:bg-brand-light">
                    <td className="p-3 font-semibold text-brand">{student.regNo}</td>
                    <td className="p-3 text-text font-medium">{student.name}</td>
                    <td className="p-3 text-text-muted">Section {student.section}</td>
                    <td className="p-3 text-text-muted">Semester {student.semester}</td>
                    <td className="p-3">
                      <span className="px-2 py-1 bg-[#486b5b]/10 text-[#486b5b] rounded-md font-bold text-xs">
                        Active
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <Button as={Link} to={`/faculty/students/${student.regNo}`} variant="primary" className="text-xs px-2 py-1">
                        View Student
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-text-muted font-medium">
            No students found matching selection criteria.
          </div>
        )}
      </Card>
    </>
  )
}
