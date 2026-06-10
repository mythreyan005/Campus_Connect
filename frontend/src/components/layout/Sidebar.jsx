import { NavLink } from 'react-router'
import { sidebarNav } from '../../lib/constants.js'
import { cn } from '../../lib/utils.js'
import { LogoImage } from '../images/LogoImage.jsx'

export function Sidebar({ role }) {
  const navItems = sidebarNav[role] || []

  return (
    <aside className="border-b border-border bg-brand p-4 lg:sticky lg:top-0 lg:block lg:h-screen lg:w-[260px] lg:min-w-[260px] lg:border-b-0 lg:border-r lg:border-brand-hover lg:p-6">
      <LogoImage variant="light" />
      <nav className="mt-6 flex gap-2 overflow-x-auto lg:block lg:space-y-4 lg:overflow-visible" aria-label="Role workflow">
        {navItems.map((item) => (
          <NavLink
            className={({ isActive }) =>
              cn(
                'block shrink-0 whitespace-nowrap rounded px-3 py-2 text-sm font-semibold transition lg:whitespace-normal',
                isActive
                  ? 'bg-accent text-brand hover:bg-accent hover:text-brand'
                  : 'text-surface-muted hover:bg-white/10 hover:text-white',
              )
            }
            end={item.path.split('/').length === 2}
            key={item.path}
            to={item.path}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
