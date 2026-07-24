import { useState } from 'react'
import { Button } from '../../../components/common/Button.jsx'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import {
  FILE_LIMITS,
  FILE_TYPES,
  isValidAcademicCode,
  isValidEmail,
  isValidName,
  isValidUsername,
  passwordMessage,
  validateFile,
} from '../../../lib/validation.js'

const fieldClassName =
  'mt-2 h-12 w-full rounded-md border border-border bg-white px-4 text-sm text-text outline-none transition focus:border-accent'

const textareaClassName =
  'mt-2 min-h-36 w-full rounded-md border border-border bg-white px-4 py-3 text-sm text-text outline-none transition focus:border-accent'

const uploadClassName =
  'mt-2 flex min-h-36 w-full items-center justify-center rounded-md border border-dashed border-border bg-white px-6 py-6 text-center text-sm text-text-muted'

function FormField({ children, label }) {
  return (
    <label className="block w-full">
      <span className="text-sm font-semibold text-text">{label}</span>
      {children}
    </label>
  )
}

export function CreateUserRecord() {
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    setStatus('')
    setError('')
    const formData = new FormData(event.currentTarget)
    const fullName = String(formData.get('fullName') || '').trim()
    const email = String(formData.get('email') || '').trim()
    const username = String(formData.get('username') || '').trim()
    const userId = String(formData.get('userId') || '').trim()
    const password = String(formData.get('password') || '')
    const reportingAuthority = String(formData.get('reportingAuthority') || '').trim()
    const identityDocument = formData.get('identityDocument')

    if (!isValidAcademicCode(userId)) {
      setError('User ID must contain letters with optional numbers or hyphens.')
      return
    }

    if (!isValidName(fullName)) {
      setError('Full name must contain letters and spaces only.')
      return
    }

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.')
      return
    }

    if (!isValidUsername(username)) {
      setError('Username must be 3-30 characters, start with a letter or number, and use only letters, numbers, dots, underscores, or hyphens.')
      return
    }

    const passwordError = passwordMessage(password)
    if (passwordError) {
      setError(passwordError)
      return
    }

    if (reportingAuthority && !isValidName(reportingAuthority)) {
      setError('Reporting authority must contain letters and spaces only.')
      return
    }

    const fileError = validateFile(identityDocument?.size ? identityDocument : null, {
      label: 'Identity document',
      extensions: FILE_TYPES.identityDocument,
      maxSizeBytes: FILE_LIMITS.identityDocument,
    })
    if (fileError) {
      setError(fileError)
      return
    }

    setStatus('User record saved in demo mode.')
  }

  return (
    <div className="w-full max-w-[1700px] mx-auto px-6 lg:px-10 py-8">
      <PageHeader
        title="Create User Record"
      />

      {error ? (
        <div className="mb-6 rounded-md border border-error/45 bg-error/10 px-4 py-3 text-sm font-semibold text-[#8B3A2A]">
          {error}
        </div>
      ) : null}

      {status ? (
        <div className="mb-6 rounded-md border border-[#486B5B]/35 bg-[#486B5B]/10 px-4 py-3 text-sm font-semibold text-[#2f5546]">
          {status}
        </div>
      ) : null}

      <div className="grid grid-cols-1 xl:grid-cols-[3fr_1fr] gap-8">
        <Card className="rounded-2xl bg-surface p-8 lg:p-10">
          <form className="space-y-10" onSubmit={handleSubmit}>
            <section>
              <div className="mb-6">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Account details</p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-brand">Identity and access</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                <FormField label="User ID">
                  <input className={fieldClassName} name="userId" placeholder="USR-1005" required />
                </FormField>
                <FormField label="Full name">
                  <input className={fieldClassName} name="fullName" placeholder="Enter full name" required />
                </FormField>
                <FormField label="University email">
                  <input className={fieldClassName} name="email" placeholder="name@university.edu" required type="email" />
                </FormField>
                <FormField label="Login username">
                  <input className={fieldClassName} name="username" placeholder="firstname.lastname" required />
                </FormField>
                <FormField label="Temporary password">
                  <input className={fieldClassName} name="password" placeholder="Set temporary password" required type="password" />
                </FormField>
                <FormField label="Credential status">
                  <select className={fieldClassName} defaultValue="Active" name="authStatus">
                    <option>Active</option>
                    <option>Blocked</option>
                  </select>
                </FormField>
              </div>
            </section>

            <section>
              <div className="mb-6">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Access assignment</p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-brand">Role and permission mapping</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                <FormField label="Role">
                  <select className={fieldClassName} defaultValue="Student" name="role">
                    <option>Student</option>
                    <option>Faculty</option>
                    <option>Admin</option>
                  </select>
                </FormField>
                <FormField label="Department">
                  <select className={fieldClassName} defaultValue="Computer Science and Engineering" name="department">
                    <option>Computer Science and Engineering</option>
                    <option>Electrical Engineering</option>
                    <option>Mechanical Engineering</option>
                  </select>
                </FormField>
                <FormField label="Semester">
                  <select className={fieldClassName} defaultValue="I" name="semester">
                    <option>N/A</option>
                    <option>I</option>
                    <option>II</option>
                    <option>III</option>
                    <option>IV</option>
                    <option>V</option>
                    <option>VI</option>
                    <option>VII</option>
                    <option>VIII</option>
                  </select>
                </FormField>
                <FormField label="Section">
                  <select className={fieldClassName} defaultValue="A" name="section">
                    <option>N/A</option>
                    <option>A</option>
                    <option>B</option>
                    <option>C</option>
                  </select>
                </FormField>
                <FormField label="Admission batch">
                  <input className={fieldClassName} name="batch" placeholder="2026-2030" />
                </FormField>
                <FormField label="Reporting authority">
                  <input className={fieldClassName} name="reportingAuthority" placeholder="Academic coordinator" />
                </FormField>
              </div>
            </section>

            <section>
              <div className="mb-6">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Record notes</p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-brand">Documents and remarks</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField label="Administrative remarks">
                  <textarea className={textareaClassName} name="remarks" placeholder="Add admin notes, credential instructions, or approval remarks." />
                </FormField>
                <FormField label="Upload identity document">
                  <div className={uploadClassName}>
                    <div>
                      <p className="font-semibold text-brand">Drop file here or choose document</p>
                      <p className="mt-1 text-xs">PDF, JPG, or PNG for demo record attachment</p>
                      <input
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="mt-4 w-full text-xs file:mr-3 file:rounded-md file:border-0 file:bg-brand file:px-3 file:py-2 file:text-xs file:font-bold file:text-white"
                        name="identityDocument"
                        type="file"
                      />
                    </div>
                  </div>
                </FormField>
              </div>
            </section>

            <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-6">
              <Button type="reset" variant="secondary">
                Clear form
              </Button>
              <Button type="submit">Create user record</Button>
            </div>
          </form>
        </Card>

        <aside className="space-y-6">
          <Card className="rounded-2xl bg-brand p-8 text-brand-light">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">Record summary</p>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-white">Before saving</h2>
            <div className="mt-6 space-y-4 text-sm leading-6">
              <p>Confirm role, department, and credential status before creating the account.</p>
              <p className="text-brand-light/80">The user can be edited later from User Management after the demo record is saved.</p>
            </div>
          </Card>

          <Card className="rounded-2xl bg-white p-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Required checks</p>
            <div className="mt-5 space-y-4 text-sm text-text-muted">
              <p className="border-b border-border pb-3">Unique user ID and university email</p>
              <p className="border-b border-border pb-3">Correct role and permission group</p>
              <p>Temporary credential assigned by admin office</p>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  )
}
