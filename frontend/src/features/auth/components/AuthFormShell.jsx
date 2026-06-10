import { Link } from 'react-router'

export function AuthFormShell({ children, footer, subtitle, title }) {
  return (
    <section className="mx-auto grid min-h-[calc(100vh-96px)] max-w-6xl place-items-center px-4 py-10 sm:px-6">
      <div className="w-full max-w-md rounded-md border border-border bg-surface p-6 shadow-[0_12px_30px_rgba(23,50,77,0.08)]">
        <div className="mb-6">
          <p className="text-sm font-semibold text-text-muted">Campus Connect</p>
          <h1 className="mt-2 font-serif text-2xl font-semibold text-brand">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-text-muted">{subtitle}</p>
        </div>
        {children}
        {footer ? <p className="mt-6 text-center text-sm text-text-muted">{footer}</p> : null}
        <Link className="mt-4 block text-center text-sm font-semibold text-brand" to="/auth/login">
          Back to login
        </Link>
      </div>
    </section>
  )
}
