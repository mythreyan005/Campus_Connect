import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../../components/common/Button.jsx'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { User, Mail, Calendar, Phone, MapPin, Award } from 'lucide-react'

export function StudentViewProfile() {
  const { user } = useAuth()
  const { db } = useUniversity()
  const [imgError, setImgError] = useState(false)

  useEffect(() => {
    setImgError(false)
  }, [user?.profile?.photo])

  const student = db.students.find(
    s => s.email?.toLowerCase() === user?.email?.toLowerCase() || 
         s.name?.toLowerCase() === user?.name?.toLowerCase()
  )

  if (!student) {
    return (
      <>
        <PageHeader
          actions={<Button as={Link} to="/student" variant="secondary">Back to dashboard</Button>}
          description="View your official student credentials, enrollment program, and registration details."
          title="Student Profile"
        />
        <Card>
          <p className="text-sm font-semibold text-text-muted">No student profile was returned by the operations API.</p>
        </Card>
      </>
    )
  }

  return (
    <>
      <PageHeader
        actions={
          <div className="flex gap-3">
            <Button as={Link} to="/student" variant="secondary">
              Back to dashboard
            </Button>
          </div>
        }
        description="View your official student credentials, enrollment program, and registration details."
        title="Student Profile"
      />

      <div className="grid gap-6 md:grid-cols-3 max-w-5xl">
        {/* Left Column: Avatar & Summary Card */}
        <Card className="bg-surface flex flex-col items-center p-6 text-center border border-border shadow-sm">
          <div className="grid size-24 place-items-center rounded-full border-4 border-accent/20 bg-brand-light text-3xl font-extrabold text-brand mb-4 shadow-inner overflow-hidden">
            {user?.profile?.photo && !imgError ? (
              <img
                src={user.profile.photo}
                alt="Avatar"
                className="size-full object-cover"
                onError={() => setImgError(true)}
              />
            ) : (
              student.name
                ?.split(' ')
                .map((part) => part[0])
                .join('')
                .slice(0, 2)
                .toUpperCase() || 'ST'
            )}
          </div>
          <h3 className="text-xl font-bold text-brand truncate w-full">{student.name}</h3>
          <p className="text-sm font-semibold text-accent/80 tracking-wide uppercase mt-1">Student</p>
          <div className="w-full border-t border-border/80 my-4" />
          <div className="w-full space-y-3 text-left">
            <div className="flex items-center gap-3 text-text-muted">
              <Mail className="h-4 w-4 shrink-0 text-accent" />
              <span className="text-sm truncate">{student.email}</span>
            </div>
            <div className="flex items-center gap-3 text-text-muted">
              <Award className="h-4 w-4 shrink-0 text-accent" />
              <span className="text-sm truncate">Reg: {student.regNo}</span>
            </div>
          </div>
        </Card>

        {/* Right Column: Detailed Info Fields */}
        <Card className="md:col-span-2 bg-surface border border-border shadow-sm">
          <div className="px-6 py-4 border-b border-border/80">
            <h4 className="text-lg font-bold text-brand">Profile Details</h4>
          </div>
          
          <div className="p-6 space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted mb-1">Full Name</p>
                <div className="flex items-center gap-2.5 text-text font-medium text-base py-2 px-3 bg-[#faf8f5] rounded-lg border border-border/40">
                  <User className="h-4 w-4 text-brand-muted" />
                  <span>{student.name}</span>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted mb-1">Registration Number</p>
                <div className="flex items-center gap-2.5 text-text font-medium text-base py-2 px-3 bg-[#faf8f5] rounded-lg border border-border/40">
                  <Award className="h-4 w-4 text-brand-muted" />
                  <span>{student.regNo}</span>
                </div>
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted mb-1">Department / Semester</p>
                <div className="flex items-center gap-2.5 text-text font-medium text-base py-2 px-3 bg-[#faf8f5] rounded-lg border border-border/40">
                  <Calendar className="h-4 w-4 text-brand-muted" />
                  <span>{student.department} (Semester {student.semester}, Sec {student.section})</span>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted mb-1">University Email</p>
                <div className="flex items-center gap-2.5 text-text font-medium text-base py-2 px-3 bg-[#faf8f5] rounded-lg border border-border/40">
                  <Mail className="h-4 w-4 text-brand-muted" />
                  <span>{student.email}</span>
                </div>
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted mb-1">Contact Phone</p>
                <div className="flex items-center gap-2.5 text-text font-medium text-base py-2 px-3 bg-[#faf8f5] rounded-lg border border-border/40">
                  <Phone className="h-4 w-4 text-brand-muted" />
                  <span>{student.phone}</span>
                </div>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted mb-1">Local Address</p>
              <div className="flex items-start gap-2.5 text-text font-medium text-base py-2 px-3 bg-[#faf8f5] rounded-lg border border-border/40 min-h-[80px]">
                <MapPin className="h-4 w-4 text-brand-muted mt-1 shrink-0" />
                <span className="whitespace-pre-wrap">{student.address}</span>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </>
  )
}
