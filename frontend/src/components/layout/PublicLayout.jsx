import { Outlet } from 'react-router'

export function PublicLayout() {
  return (
    <div className="min-h-svh bg-brand-light text-left text-text" dir="ltr">
      <Outlet />
    </div>
  )
}
