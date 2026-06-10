import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { getDashboardData } from '../../../services/facultyService.js'
import { Loader2, AlertCircle } from 'lucide-react'

const statPaths = {
  'Assigned Classes': '/faculty/classes',
  'Total Students': '/faculty/students',
  'Pending Marks': '/faculty/marks',
  'Upcoming Lectures': '/faculty/schedule'
}

export function FacultyDashboard() {
  const { token } = useAuth()
  const [dashboardData, setDashboardData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) return
    let active = true
    const loadDashboard = async () => {
      setLoading(true)
      setError('')
      try {
        const data = await getDashboardData(token)
        if (active) {
          setDashboardData(data)
        }
      } catch (err) {
        console.error('Failed to load faculty dashboard:', err)
        if (active) {
          setError('Failed to load Dashboard data. Please verify backend connection.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }
    loadDashboard()
    return () => {
      active = false
    }
  }, [token])

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center text-text-muted gap-2">
        <Loader2 className="h-8 w-8 animate-spin text-brand" />
        <span className="text-sm font-semibold">Loading Dashboard...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="py-12 flex flex-col items-center justify-center text-error gap-2">
        <AlertCircle className="h-8 w-8 text-[#8B3A2A]" />
        <span className="text-sm font-semibold">{error}</span>
      </div>
    )
  }

  const stats = dashboardData?.stats || []
  const todaySchedule = dashboardData?.todaySchedule || []
  const recentAnnouncements = dashboardData?.recentAnnouncements || []
  const academicCalendar = dashboardData?.academicCalendar || []

  return (
    <>
      <PageHeader 
        title="Teacher Dashboard" 
      />
      <section className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="relative border-l-4 border-l-accent bg-surface pb-12">
            <p className="text-sm font-semibold text-text-muted">{stat.label}</p>
            <p className="mt-2 font-serif text-3xl font-bold text-brand">{stat.value}</p>
            <p className="mt-1 text-xs text-text-muted">{stat.note}</p>
            {statPaths[stat.label] && (
              <Button
                as={Link}
                to={statPaths[stat.label]}
                variant="secondary"
                className="absolute bottom-4 right-4 !min-h-8 h-8 px-3 text-xs"
              >
                View
              </Button>
            )}
          </Card>
        ))}
      </section>

      <section className="mt-8">
        <Card>
          <h2 className="font-serif text-xl font-semibold text-brand">Today's Schedule</h2>
          <div className="mt-5 space-y-4">
            {todaySchedule.length === 0 ? (
              <div className="text-center py-6 text-text-muted font-medium bg-white rounded-lg border border-border">
                No lectures scheduled for today.
              </div>
            ) : (
              todaySchedule.map((s) => (
                <div key={s.id} className="rounded-md border border-border bg-white p-4">
                  <div className="flex justify-between">
                    <span className="font-bold text-text-heading">{s.subjectName}</span>
                    <span className="text-sm text-accent">{s.startTime} - {s.endTime}</span>
                  </div>
                  <p className="mt-1 text-sm text-text-muted">Room {s.roomNumber} • {s.section}</p>
                  {s.status && (
                    <span className="mt-2 inline-block rounded-md border border-accent/20 bg-accent/5 px-2 py-0.5 text-[10px] font-bold text-brand uppercase">
                      {s.status}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      </section>

      <section className="mt-8 max-w-full">
        <Card className="bg-surface">
          <h2 className="font-serif text-xl font-semibold text-brand">Academic Calendar</h2>
          <div className="mt-5 space-y-3">
            {academicCalendar.length === 0 ? (
              <div className="text-center py-6 text-text-muted font-medium bg-white rounded-lg border border-border">
                No calendar events.
              </div>
            ) : (
              academicCalendar.map((item) => (
                <article className="rounded-md border border-border bg-white p-4" key={item.id}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-accent">{item.eventDate || item.date}</p>
                      <h3 className="mt-1 font-semibold text-text-heading">{item.title}</h3>
                      <p className="mt-1 text-xs text-text-muted">{item.description}</p>
                    </div>
                    <span className="rounded-md border border-accent/40 bg-accent/10 px-2 py-1 text-xs font-semibold text-brand">
                      {item.eventType || item.type}
                    </span>
                  </div>
                </article>
              ))
            )}
          </div>
        </Card>
      </section>
    </>
  )
}
