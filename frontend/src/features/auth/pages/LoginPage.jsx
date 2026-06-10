import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Button } from '../../../components/common/Button.jsx'
import { LogoImage } from '../../../components/images/LogoImage.jsx'
import { getPostLoginPath } from '../../../lib/navigation.js'
import { useAuth } from '../../../hooks/useAuth.js'
import { AuthPageLayout, authFieldClassName } from '../components/AuthPageLayout.jsx'

export function LoginPage() {
  const { login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const formData = new FormData(event.currentTarget)
    const identifier = String(formData.get('identifier') || '').trim()
    const password = String(formData.get('password') || '')

    try {
      const dashboardPath = await login({
        email: identifier,
        password: password,
      })
      navigate(getPostLoginPath(location.state?.from, dashboardPath), { replace: true })
    } catch (err) {
      setError(err.message || 'Failed to sign in. Please verify your connection to auth-service.')
    }
  }

  return (
    <AuthPageLayout
      aside={
        <div className="mt-auto space-y-8 pb-4">
          <div>
            <h2 className="max-w-md font-serif text-3xl font-semibold leading-tight text-white">
              One portal for attendance, courses, fees, and exams.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-7 text-border">
              Student and faculty sign-in. Use your campus email to open your workspace.
            </p>
          </div>

          <div className="max-w-md rounded-md border border-accent/35 bg-white/5 p-5 backdrop-blur-sm">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Campus notice</p>
            <p className="mt-3 text-sm leading-6 text-surface-muted">
              Semester VI attendance review closes on <span className="font-semibold text-white">24 May 2026</span>.
            </p>
          </div>
        </div>
      }
    >
      <form
        className="rounded-lg border border-border bg-surface p-7 shadow-[0_16px_40px_rgba(23,50,77,0.1)] sm:p-8"
        onSubmit={handleSubmit}
      >
        <div className="lg:hidden">
          <LogoImage />
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.18em] text-text-muted">Sign in</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-brand">Campus Connect Academic Management Portal</h1>

        {error ? (
          <p className="mt-4 rounded-md border border-error/40 bg-error/10 px-3 py-2 text-sm text-[#8B3A2A]" role="alert">
            {error}
          </p>
        ) : null}

        <label className="mt-6 block text-sm font-semibold text-text" htmlFor="login-identifier">
          Email
          <input
            autoComplete="username"
            className={authFieldClassName}
            id="login-identifier"
            name="identifier"
            placeholder="Enter your email"
            required
            type="text"
          />
        </label>

        <label className="mt-4 block text-sm font-semibold text-text" htmlFor="login-password">
          Password
          <input
            autoComplete="current-password"
            className={authFieldClassName}
            id="login-password"
            name="password"
            placeholder="Enter your password"
            required
            type="password"
          />
        </label>

        <div className="mt-4 flex justify-end text-sm">
          <Link className="font-semibold text-brand hover:underline" to="/auth/forgot-password">
            Forgot password?
          </Link>
        </div>

        <Button className="mt-6 w-full !bg-[#1a2e44] !text-white" type="submit">
  Sign in
</Button>



        <p className="mt-5 text-center text-sm text-text-muted">
          New student?{' '}
          <Link className="font-semibold text-brand hover:underline" to="/auth/register">
            Request access
          </Link>
        </p>
      </form>
    </AuthPageLayout>
  )
}
