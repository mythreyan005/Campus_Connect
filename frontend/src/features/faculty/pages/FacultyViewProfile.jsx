import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../../components/common/Button.jsx'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { defaultFacultyProfile } from '../../../lib/facultyProfile.js'
import { User, Mail, Shield, Phone, MapPin, Briefcase, Award } from 'lucide-react'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'

export function FacultyViewProfile() {
  const { user } = useAuth()
  const { db } = useUniversity()

  const facultyRecord = (db?.facultyRecords || []).find(
    f => f.email?.toLowerCase() === user?.email?.toLowerCase()
  )

  const profile = {
    ...defaultFacultyProfile,
    ...user?.profile,
    employeeId: facultyRecord?.employee_id || user?.profile?.employeeId || defaultFacultyProfile.employeeId,
    department: facultyRecord?.department_id
      ? ((db?.departmentRecords || []).find(d => d.id === facultyRecord.department_id)?.name || defaultFacultyProfile.department)
      : (user?.profile?.department || defaultFacultyProfile.department),
    designation: facultyRecord?.designation || user?.profile?.designation || defaultFacultyProfile.designation
  }

  const [imgError, setImgError] = useState(false)

  useEffect(() => {
    setImgError(false)
  }, [user?.profile?.photo])

  return (
    <>
      <PageHeader
        actions={
          <div className="flex gap-3">
            <Button as={Link} to="/faculty" variant="secondary">
              Back to dashboard
            </Button>
          </div>
        }
        title="Faculty Profile"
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
              user?.name
                ?.split(' ')
                .map((part) => part[0])
                .join('')
                .slice(0, 2)
                .toUpperCase() || 'FA'
            )}
          </div>
          <h3 className="text-xl font-bold text-brand truncate w-full">{user?.name}</h3>
          <p className="text-sm font-semibold text-accent/80 tracking-wide uppercase mt-1">Faculty</p>
          <div className="w-full border-t border-border/80 my-4" />
          <div className="w-full space-y-3 text-left">
            <div className="flex items-center gap-3 text-text-muted">
              <Mail className="h-4 w-4 shrink-0 text-accent" />
              <span className="text-sm truncate">{user?.email}</span>
            </div>
            <div className="flex items-center gap-3 text-text-muted">
              <Award className="h-4 w-4 shrink-0 text-accent" />
              <span className="text-sm truncate">ID: {profile.employeeId}</span>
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
                  <span>{user?.name}</span>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted mb-1">Employee ID</p>
                <div className="flex items-center gap-2.5 text-text font-medium text-base py-2 px-3 bg-[#faf8f5] rounded-lg border border-border/40">
                  <Award className="h-4 w-4 text-brand-muted" />
                  <span>{profile.employeeId}</span>
                </div>
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted mb-1">Department</p>
                <div className="flex items-center gap-2.5 text-text font-medium text-base py-2 px-3 bg-[#faf8f5] rounded-lg border border-border/40">
                  <Briefcase className="h-4 w-4 text-brand-muted" />
                  <span>{profile.department}</span>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted mb-1">Designation</p>
                <div className="flex items-center gap-2.5 text-text font-medium text-base py-2 px-3 bg-[#faf8f5] rounded-lg border border-border/40">
                  <Shield className="h-4 w-4 text-brand-muted" />
                  <span>{profile.designation}</span>
                </div>
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted mb-1">University Email</p>
                <div className="flex items-center gap-2.5 text-text font-medium text-base py-2 px-3 bg-[#faf8f5] rounded-lg border border-border/40">
                  <Mail className="h-4 w-4 text-brand-muted" />
                  <span>{user?.email}</span>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted mb-1">Contact Phone</p>
                <div className="flex items-center gap-2.5 text-text font-medium text-base py-2 px-3 bg-[#faf8f5] rounded-lg border border-border/40">
                  <Phone className="h-4 w-4 text-brand-muted" />
                  <span>{profile.phone}</span>
                </div>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted mb-1">Office Location</p>
              <div className="flex items-start gap-2.5 text-text font-medium text-base py-2 px-3 bg-[#faf8f5] rounded-lg border border-border/40 min-h-[80px]">
                <MapPin className="h-4 w-4 text-brand-muted mt-1 shrink-0" />
                <span className="whitespace-pre-wrap">{profile.office}</span>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </>
  )
}
