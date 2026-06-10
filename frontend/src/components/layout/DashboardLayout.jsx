import { Outlet } from 'react-router'
import { useAuth } from '../../hooks/useAuth.js'
import { Sidebar } from './Sidebar.jsx'
import { Topbar } from './Topbar.jsx'

export function DashboardLayout() {
  const { role } = useAuth()

  return (
    <div className="min-h-screen bg-[#f5f1e8] text-left text-text lg:flex" dir="ltr">
      <Sidebar role={role} />
      <div className="min-w-0 flex-1 overflow-x-hidden">
        <Topbar />
        <main className="mx-auto w-full max-w-[1700px] px-6 py-8 lg:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
