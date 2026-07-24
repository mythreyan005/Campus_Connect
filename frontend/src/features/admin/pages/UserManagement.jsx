import { useState, useEffect } from 'react'
import { useLocation } from 'react-router'
import { StudentManagement } from './StudentManagement.jsx'
import { FacultyManagement } from './FacultyManagement.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'

export function UserManagement() {
  const location = useLocation()
  const [activeTab, setActiveTab] = useState('students') // 'students' | 'faculty'

  useEffect(() => {
    if (location.state?.autofillStudent) {
      setActiveTab('students')
    }
  }, [location.state])

  return (
    <>
      <PageHeader
        title="User Management"
        description="Manage student and faculty records, department and section assignments, and credential status."
      />

      {/* Tabs */}
      <div className="mt-5 flex flex-wrap gap-2 border-b border-border pb-4">
        <Button
          type="button"
          onClick={() => setActiveTab('students')}
          variant={activeTab === 'students' ? 'primary' : 'secondary'}
          className="cursor-pointer px-5"
        >
          Students
        </Button>
        <Button
          type="button"
          onClick={() => setActiveTab('faculty')}
          variant={activeTab === 'faculty' ? 'primary' : 'secondary'}
          className="cursor-pointer px-5"
        >
          Faculty
        </Button>
      </div>

      <div className="mt-6">
        {activeTab === 'students' ? (
          <StudentManagement hideHeader={true} />
        ) : (
          <FacultyManagement hideHeader={true} />
        )}
      </div>
    </>
  )
}
