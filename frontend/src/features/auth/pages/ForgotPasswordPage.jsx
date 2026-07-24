import { useState } from 'react'
import { Button } from '../../../components/common/Button.jsx'
import { formControlClassName } from '../../../lib/formStyles.js'
import { isValidEmail, passwordMessage } from '../../../lib/validation.js'

export function ForgotPasswordPage() {
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [passwordFeedback, setPasswordFeedback] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setStatus('')
    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') || '').trim()
    const newPassword = String(formData.get('newPassword') || '')
    const confirmPassword = String(formData.get('confirmPassword') || '')
    const message = passwordMessage(newPassword)

    if (!isValidEmail(email)) {
      setError('Please enter a valid university email address.')
      return
    }
    if (message) {
      setError(message)
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Confirm password must match the new password.')
      return
    }
    setStatus('Password reset validation passed. Submit this request to the auth service when reset delivery is enabled.')
  }

  return (
    <section className="mx-auto grid min-h-[calc(100vh-82px)] max-w-2xl place-items-center px-4 py-10 sm:px-6">
      <form className="w-full rounded-md border border-border bg-surface p-7 shadow-[0_12px_30px_rgba(23,50,77,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_rgba(23,50,77,0.12)]" onSubmit={handleSubmit}>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-text-muted">Student recovery</p>
        <h1 className="mt-3 font-serif text-3xl font-semibold text-brand">Forgot password</h1>
        <p className="mt-2 text-sm leading-6 text-text-muted">Enter your university email to begin student account recovery.</p>
        {error ? (
          <p className="mt-4 rounded-md border border-error/40 bg-error/10 px-3 py-2 text-sm text-[#8B3A2A]" role="alert">
            {error}
          </p>
        ) : null}
        {status ? (
          <p className="mt-4 rounded-md border border-[#486B5B]/35 bg-[#486B5B]/10 px-3 py-2 text-sm text-[#2f5546]" role="status">
            {status}
          </p>
        ) : null}
        <input className={`mt-6 ${formControlClassName}`} name="email" placeholder="University email" type="email" required />
        <input
          className={`mt-4 ${formControlClassName}`}
          name="newPassword"
          onChange={(event) => setPasswordFeedback(passwordMessage(event.target.value))}
          placeholder="New password"
          type="password"
          required
        />
        {passwordFeedback ? <p className="mt-2 text-xs font-semibold text-text-muted">{passwordFeedback}</p> : null}
        <input className={`mt-4 ${formControlClassName}`} name="confirmPassword" placeholder="Confirm new password" type="password" required />
        <Button className="mt-6 w-full" type="submit">
          Send reset link
        </Button>
      </form>
    </section>
  )
}
