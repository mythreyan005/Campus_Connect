import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '../../../components/common/Button.jsx'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { authFieldClassName } from '../../auth/components/AuthPageLayout.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { validateProfileFields } from '../../../lib/validation.js'

export function StudentUpdateProfile() {
  const { user, updateProfile: updateAuthProfile } = useAuth()
  const { db, updateProfile: updateCentralProfile } = useUniversity()
  const navigate = useNavigate()
  const [error, setError] = useState('')

  // Find dynamic student record
  const student = db.students.find(
    s => s.email?.toLowerCase() === user?.email?.toLowerCase() || 
         s.name?.toLowerCase() === user?.name?.toLowerCase()
  )

  if (!student) {
    return (
      <>
        <PageHeader title="Update Profile" />
        <Card>
          <p className="text-sm font-semibold text-text-muted">No student profile was returned by the operations API.</p>
        </Card>
      </>
    )
  }

  function handleSubmit(event) {
    event.preventDefault()
    setError('')
    const formData = new FormData(event.currentTarget)

    const name = String(formData.get('name') || '').trim()
    const email = String(formData.get('email') || '').trim()
    const registerNumber = String(formData.get('registerNumber') || '').trim()
    const program = String(formData.get('program') || '').trim()
    const phone = String(formData.get('phone') || '').trim()
    const address = String(formData.get('address') || '').trim()

    const validationMessage = validateProfileFields({
      name,
      email,
      phone,
      code: registerNumber,
      codeLabel: 'Register number',
      department: program,
      address,
    })
    if (validationMessage) {
      setError(validationMessage)
      return
    }

    // 1. Update Auth context session
    updateAuthProfile({
      name,
      email,
      profile: {
        registerNumber,
        program,
        phone,
        address,
      },
    })

    // 2. Update University store database
    updateCentralProfile(student.regNo, {
      name,
      email,
      regNo: registerNumber,
      department: program,
      phone,
      address
    })

    navigate('/student')
  }

  return (
    <>
      <PageHeader
        actions={
          <Button as={Link} to="/student" variant="secondary">
            Back to dashboard
          </Button>
        }
        description="Edit and save your student profile details. Changes appear on your dashboard after saving."
        title="Update Profile"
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

            <label className="block text-sm font-semibold text-text" htmlFor="profile-name">
              Full name
              <input
                className={authFieldClassName}
                defaultValue={student.name || ''}
                id="profile-name"
                name="name"
                required
                type="text"
              />
            </label>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="block text-sm font-semibold text-text" htmlFor="profile-register">
                Register number
                <input
                  className={authFieldClassName}
                  defaultValue={student.regNo}
                  id="profile-register"
                  name="registerNumber"
                  required
                  type="text"
                />
              </label>

              <label className="block text-sm font-semibold text-text" htmlFor="profile-email">
                University email
                <input
                  className={authFieldClassName}
                  defaultValue={student.email || ''}
                  id="profile-email"
                  name="email"
                  required
                  type="email"
                />
              </label>
            </div>

            <label className="block text-sm font-semibold text-text" htmlFor="profile-program">
              Department / Program
              <input
                className={authFieldClassName}
                defaultValue={student.department}
                id="profile-program"
                name="program"
                required
                type="text"
              />
            </label>
          </fieldset>

          <fieldset className="space-y-4 border-t border-border pt-6">
            <legend className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Contact</legend>

            <label className="block text-sm font-semibold text-text" htmlFor="profile-phone">
              Phone
              <input
                className={authFieldClassName}
                defaultValue={student.phone}
                id="profile-phone"
                name="phone"
                required
                type="tel"
              />
            </label>

            <label className="block text-sm font-semibold text-text" htmlFor="profile-address">
              Local address
              <textarea
                className={`${authFieldClassName} min-h-24 resize-y`}
                defaultValue={student.address}
                id="profile-address"
                name="address"
                required
              />
            </label>
          </fieldset>

          <div className="flex flex-wrap gap-3 border-t border-border pt-6">
            <Button type="submit">Save profile</Button>
            <Button as={Link} to="/student" type="button" variant="secondary">
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </>
  )
}
