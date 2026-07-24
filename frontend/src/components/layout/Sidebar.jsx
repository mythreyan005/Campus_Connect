import { useState } from 'react'
import { NavLink } from 'react-router'
import { sidebarNav } from '../../lib/constants.js'
import { cn } from '../../lib/utils.js'
import { LogoImage } from '../images/LogoImage.jsx'

export function Sidebar({ role }) {
  const [isOpen, setIsOpen] = useState(false)
  const navItems = sidebarNav[role] || []

  return (
    <aside className="border-b border-border bg-brand p-4 lg:sticky lg:top-0 lg:block lg:h-screen lg:w-[260px] lg:min-w-[260px] lg:border-b-0 lg:border-r lg:border-brand-hover lg:p-6">
      <div className="flex items-center justify-between lg:block">
        <LogoImage variant="light" />
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="group rounded p-2 hover:bg-white/10 focus:outline-none lg:hidden"
          aria-label="Toggle navigation menu"
        >
          {isOpen ? (
            <svg className="h-6 w-6 text-brand-light group-hover:text-accent transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="h-6 w-6 text-brand-light group-hover:text-accent transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      <nav
        className={cn(
          "mt-4 lg:mt-6 transition-all duration-300 ease-in-out",
          isOpen ? "block" : "hidden lg:block",
          "lg:space-y-4"
        )}
        aria-label="Role workflow"
      >
        <div className="flex flex-col gap-2 mt-2 lg:mt-0 lg:block lg:space-y-4">
          {navItems.map((item) => (
            <NavLink
              className={({ isActive }) =>
                cn(
                  'block shrink-0 rounded px-3 py-2 text-sm font-semibold transition lg:whitespace-normal',
                  isActive
                    ? 'bg-accent text-brand hover:bg-accent hover:text-brand'
                    : 'text-surface-muted hover:bg-white/10 hover:text-white',
                )
              }
              end={item.path.split('/').length === 2}
              key={item.path}
              to={item.path}
              onClick={() => setIsOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </aside>
  )
}
