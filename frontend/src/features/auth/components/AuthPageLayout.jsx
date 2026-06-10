import { formControlClassName } from '../../../lib/formStyles.js'
import { LogoImage } from '../../../components/images/LogoImage.jsx'

export const authFieldClassName = `mt-2 ${formControlClassName}`

export function AuthPageLayout({ aside, children }) {
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative hidden overflow-hidden bg-brand text-surface-muted lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(200,155,60,0.22),transparent_45%),radial-gradient(circle_at_80%_0%,rgba(231,236,239,0.12),transparent_35%)]"
        />
        <div className="relative flex flex-1 flex-col justify-between p-10 xl:p-12">
          <LogoImage variant="light" />
          <div className="flex-1 my-10 rounded-2xl overflow-hidden relative shadow-2xl border border-white/10">
            <img 
              src="/kce.png?v=2" 
              alt="Campus Building" 
              className="absolute inset-0 w-full h-full object-cover" 
            />
          </div>
          {aside}
        </div>
        
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-6 lg:px-10">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  )
}
