import { Button } from '../../../components/common/Button.jsx'
import { formControlClassName } from '../../../lib/formStyles.js'

export function ForgotPasswordPage() {
  return (
    <section className="mx-auto grid min-h-[calc(100vh-82px)] max-w-2xl place-items-center px-4 py-10 sm:px-6">
      <form className="w-full rounded-md border border-border bg-surface p-7 shadow-[0_12px_30px_rgba(23,50,77,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_rgba(23,50,77,0.12)]">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-text-muted">Student recovery</p>
        <h1 className="mt-3 font-serif text-3xl font-semibold text-brand">Forgot password</h1>
        <p className="mt-2 text-sm leading-6 text-text-muted">Enter your university email to begin student account recovery.</p>
        <input className={`mt-6 ${formControlClassName}`} placeholder="University email" type="email" />
        <Button className="mt-6 w-full" type="button">
          Send reset link
        </Button>
      </form>
    </section>
  )
}
