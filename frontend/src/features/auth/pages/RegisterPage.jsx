import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../../components/common/Button.jsx'
import { formControlClassName } from '../../../lib/formStyles.js'
import { isBlank, isValidAcademicCode, isValidEmail, isValidMobile, isValidName } from '../../../lib/validation.js'

export function RegisterPage() {
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const formData = new FormData(event.currentTarget)

    const name = String(formData.get('name') || '').trim()
    const regNo = String(formData.get('regNo') || '').trim()
    const email = String(formData.get('email') || '').trim()
    const phone = String(formData.get('phone') || '').trim()
    const department = String(formData.get('department') || '').trim()
    const semester = String(formData.get('semester') || '').trim()
    const section = String(formData.get('section') || '').trim()
    const address = String(formData.get('address') || '').trim()

    if (!isValidName(name)) {
      setError('Full Name must contain letters and spaces only.')
      setLoading(false)
      return
    }

    if (!isValidAcademicCode(regNo)) {
      setError('Registration number must contain letters with optional numbers or hyphens.')
      setLoading(false)
      return
    }

    if (!isValidEmail(email)) {
      setError('Please enter a valid university email address.')
      setLoading(false)
      return
    }

    if (!isValidMobile(phone)) {
      setError('Mobile number must contain exactly 10 digits.')
      setLoading(false)
      return
    }

    if ([department, semester, section, address].some(isBlank)) {
      setError('Department, semester, section, and local address are required.')
      setLoading(false)
      return
    }

    const payload = {
      fullName: name,
      regNo,
      department,
      semester,
      section,
      email: email,
      phone: phone,
      address,
    }

    try {
      const response = await fetch('http://localhost:8082/api/operations/public/request-access', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        throw new Error('Failed to submit access request. Please check that the server is online.')
      }

      setSuccess(true)
    } catch (err) {
      setError(err.message || 'Error sending request.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <section className="mx-auto grid min-h-[calc(100vh-82px)] max-w-xl place-items-center px-4 py-10 sm:px-6">
        <div className="w-full rounded-md border border-border bg-surface p-8 text-center shadow-[0_12px_30px_rgba(23,50,77,0.08)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#486B5B]/15 text-[#2f5546]">
            <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="mt-5 font-serif text-2xl font-semibold text-brand">Request Submitted!</h1>
          <p className="mt-3 text-sm leading-6 text-text-muted">
            Your account creation request has been sent to the administrator. You will be notified once it is approved.
          </p>
          <div className="mt-8">
            <Link to="/auth/login">
              <Button className="w-full">Back to Login</Button>
            </Link>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="mx-auto grid min-h-[calc(100vh-82px)] max-w-xl place-items-center px-4 py-10 sm:px-6">
      <form className="w-full rounded-md border border-border bg-surface p-7 shadow-[0_12px_30px_rgba(23,50,77,0.08)]" onSubmit={handleSubmit}>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-text-muted">Student access request</p>
        <h1 className="mt-3 font-serif text-3xl font-semibold text-brand">Create student access</h1>
        <p className="mt-2 text-sm leading-6 text-text-muted">This portal is limited to the student dashboard module.</p>
        
        {error ? (
          <p className="mt-4 rounded-md border border-error/40 bg-error/10 px-3 py-2 text-sm text-[#8B3A2A]" role="alert">
            {error}
          </p>
        ) : null}

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-text-muted block mb-1">Full Name</label>
            <input className={formControlClassName} name="name" placeholder="Enter full name" required />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Registration Number</label>
            <input className={formControlClassName} name="regNo" placeholder="e.g. STU001" required />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">University Email</label>
            <input className={formControlClassName} name="email" placeholder="name@university.edu" type="email" required />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Department</label>
            <select className={formControlClassName} name="department" required>
              <option value="Computer Science and Engineering">Computer Science and Engineering</option>
              <option value="Electrical Engineering">Electrical Engineering</option>
              <option value="Mechanical Engineering">Mechanical Engineering</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Semester & Section</label>
            <div className="grid grid-cols-2 gap-2">
              <select className={formControlClassName} name="semester" required>
                <option value="Semester I">Semester I</option>
                <option value="Semester II">Semester II</option>
                <option value="Semester III">Semester III</option>
                <option value="Semester IV">Semester IV</option>
                <option value="Semester V">Semester V</option>
                <option value="Semester VI">Semester VI</option>
                <option value="Semester VII">Semester VII</option>
                <option value="Semester VIII">Semester VIII</option>
              </select>
              <select className={formControlClassName} name="section" required>
                <option value="Sec A">Sec A</option>
                <option value="Sec B">Sec B</option>
                <option value="Sec C">Sec C</option>
              </select>
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-text-muted block mb-1">Contact Phone</label>
            <input className={formControlClassName} name="phone" placeholder="+91 XXXXX XXXXX" type="tel" required />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-text-muted block mb-1">Local Address</label>
            <textarea className={formControlClassName + " h-20 py-2 resize-none"} name="address" placeholder="Enter local address details" required></textarea>
          </div>
        </div>

        <Button className="mt-6 w-full" type="submit" disabled={loading}>
          {loading ? 'Submitting request...' : 'Request account creation'}
        </Button>
        <p className="mt-5 text-center text-sm text-text-muted">
          Already registered? <Link className="font-semibold text-brand" to="/auth/login">Login</Link>
        </p>
      </form>
    </section>
  )
}
