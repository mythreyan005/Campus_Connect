import { Link, useNavigate } from 'react-router'
import { Button } from '../../../components/common/Button.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { formControlClassName } from '../../../lib/formStyles.js'
export function RegisterPage() {
  const { login } = useAuth()
  const navigate = useNavigate()

  function handleSubmit(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const redirectTo = login({
      email: String(formData.get('email') || '').trim(),
      name: String(formData.get('name') || '').trim() || 'Student',
    })

    navigate(redirectTo, { replace: true })
  }

  return (
    <section className="mx-auto grid min-h-[calc(100vh-82px)] max-w-3xl place-items-center px-4 py-10 sm:px-6">
      <form className="w-full rounded-md border border-border bg-surface p-7 shadow-[0_12px_30px_rgba(23,50,77,0.08)]" onSubmit={handleSubmit}>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-text-muted">Student access request</p>
        <h1 className="mt-3 font-serif text-3xl font-semibold text-brand">Create student access</h1>
        <p className="mt-2 text-sm leading-6 text-text-muted">This portal is limited to the student dashboard module.</p>
        <div className="mt-6 space-y-4">
          <input className={formControlClassName} name="name" placeholder="Full name" />
          <input className={formControlClassName} name="email" placeholder="University email" type="email" />
        </div>
        <Button className="mt-6 w-full" type="submit">
          Create student account
        </Button>
        <p className="mt-5 text-center text-sm text-text-muted">
          Already registered? <Link className="font-semibold text-brand" to="/auth/login">Login</Link>
        </p>
      </form>
    </section>
  )
}
