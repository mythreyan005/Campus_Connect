import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '../../../components/common/Button.jsx'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { authFieldClassName } from '../../auth/components/AuthPageLayout.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { defaultFacultyProfile } from '../../../lib/facultyProfile.js'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { validateProfileFields } from '../../../lib/validation.js'

export function FacultyProfile() {
  const { user, updateProfile } = useAuth()
  const navigate = useNavigate()
  const { db } = useUniversity()
  const [error, setError] = useState('')

  const facultyRecord = (db?.facultyRecords || []).find(
    f => f.email?.toLowerCase() === user?.email?.toLowerCase()
  )

  const profile = {
    ...defaultFacultyProfile,
    ...user?.profile,
    employeeId: facultyRecord?.employee_id || user?.profile?.employeeId || defaultFacultyProfile.employeeId,
    department: facultyRecord?.department_id
      ? ((db?.departmentRecords || []).find(d => d.id === facultyRecord.department_id)?.name || defaultFacultyProfile.department)
      : (user?.profile?.department || defaultFacultyProfile.department),
    designation: facultyRecord?.designation || user?.profile?.designation || defaultFacultyProfile.designation
  }

  function handleSubmit(event) {
    event.preventDefault()
    setError('')
    const formData = new FormData(event.currentTarget)

    const name = String(formData.get('name') || '').trim()
    const email = String(formData.get('email') || '').trim()
    const phone = String(formData.get('phone') || '').trim()
    const employeeId = String(formData.get('employeeId') || '').trim()
    const department = String(formData.get('department') || '').trim()
    const office = String(formData.get('office') || '').trim()

    const validationMessage = validateProfileFields({
      name,
      email,
      phone,
      code: employeeId,
      codeLabel: 'Employee ID',
      department,
      address: office,
    })
    if (validationMessage) {
      setError(validationMessage)
      return
    }

    updateProfile({
      name,
      email,
      profile: {
        employeeId,
        department,
        designation: String(formData.get('designation') || '').trim(),
        phone,
        office,
      },
    })

    navigate('/faculty')
  }

  return (
    <>
      <PageHeader
        actions={
          <Button as={Link} to="/faculty" variant="secondary">
            Back to dashboard
          </Button>
        }
        title="Profile"
      />

      <Card className="max-w-3xl bg-surface">
        <form className="space-y-6" onSubmit={handleSubmit}>
          {error ? (
            <div className="rounded-md border border-error/45 bg-error/10 px-4 py-3 text-sm font-semibold text-[#8B3A2A]" role="alert">
              {error}
            </div>
          ) : null}
          <fieldset className="space-y-4">
            <legend className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Personal details</legend>

            <label className="block text-sm font-semibold text-text" htmlFor="faculty-name">
              Full name
              <input
                className={authFieldClassName}
                defaultValue={user?.name || ''}
                id="faculty-name"
                name="name"
                required
                type="text"
              />
            </label>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="block text-sm font-semibold text-text" htmlFor="faculty-employee-id">
                Employee ID
                <input
                  className={authFieldClassName}
                  defaultValue={profile.employeeId}
                  id="faculty-employee-id"
                  name="employeeId"
                  required
                  type="text"
                />
              </label>

              <label className="block text-sm font-semibold text-text" htmlFor="faculty-email">
                University email
                <input
                  className={authFieldClassName}
                  defaultValue={user?.email || ''}
                  id="faculty-email"
                  name="email"
                  required
                  type="email"
                />
              </label>
            </div>

            <label className="block text-sm font-semibold text-text" htmlFor="faculty-department">
              Department
              <input
                className={authFieldClassName}
                defaultValue={profile.department}
                id="faculty-department"
                name="department"
                required
                type="text"
              />
            </label>

            <label className="block text-sm font-semibold text-text" htmlFor="faculty-designation">
              Designation
              <input
                className={authFieldClassName}
                defaultValue={profile.designation}
                id="faculty-designation"
                name="designation"
                required
                type="text"
              />
            </label>
          </fieldset>

          <fieldset className="space-y-4 border-t border-border pt-6">
            <legend className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Contact</legend>

            <label className="block text-sm font-semibold text-text" htmlFor="faculty-phone">
              Phone
              <input
                className={authFieldClassName}
                defaultValue={profile.phone}
                id="faculty-phone"
                name="phone"
                required
                type="tel"
              />
            </label>

            <label className="block text-sm font-semibold text-text" htmlFor="faculty-office">
              Office location
              <textarea
                className={`${authFieldClassName} min-h-24 resize-y`}
                defaultValue={profile.office}
                id="faculty-office"
                name="office"
                required
              />
            </label>
          </fieldset>

          <div className="flex flex-wrap gap-3 border-t border-border pt-6">
            <Button type="submit">Save profile</Button>
            <Button as={Link} to="/faculty" type="button" variant="secondary">
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </>
  )
}
