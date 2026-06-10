import { useEffect, useState } from 'react'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { getSchedules, createSchedule, updateSchedule, deleteSchedule } from '../../../services/scheduleService.js'
import { Loader2, AlertCircle, Calendar, Plus, Trash2, Edit } from 'lucide-react'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { defaultFacultyProfile } from '../../../lib/facultyProfile.js'

export function FacultySchedule() {
  const { token, user } = useAuth()
  const { db } = useUniversity()
  
  const profile = { ...defaultFacultyProfile, ...user?.profile }

  // Get assigned courses details for the logged-in faculty
  const facultyRecord = (db?.facultyRecords || []).find(
    f => f.email?.toLowerCase() === user?.email?.toLowerCase()
  )
  const assignedSections = (db?.sectionRecords || []).filter(
    s => s.faculty_id === facultyRecord?.id
  )
  const assignedCourses = []
  const seenCourseIds = new Set()
  assignedSections.forEach(sec => {
    if (!seenCourseIds.has(sec.course_id)) {
      seenCourseIds.add(sec.course_id)
      const course = (db?.courseCatalog || []).find(c => c.id === sec.course_id)
      if (course) {
        assignedCourses.push(course)
      }
    }
  })

  const departmentOptions = (db?.departmentRecords && db.departmentRecords.length > 0)
    ? db.departmentRecords.map(d => d.name)
    : [
        'Computer Science and Engineering',
        'Electrical Engineering',
        'Mechanical Engineering',
        'Information Technology',
        'Electronics and Communication Engineering'
      ]

  const [schedules, setSchedules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Form states
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState({
    subjectName: '',
    section: '',
    dept: '',
    yr: '',
    semester: '',
    roomNumber: '',
    timeSlot: '',
    startTime: '',
    endTime: '',
    lectureDate: '', // used for Day of Week name
    status: 'Scheduled'
  })

  // Table Filters
  const [filterDept, setFilterDept] = useState('All')
  const [filterYr, setFilterYr] = useState('All')
  const [filterSemester, setFilterSemester] = useState('All')

  const loadSchedules = async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const data = await getSchedules(token)
      // Sort by Day of Week, then by Start Time
      const daysOrder = {
        'Monday': 1,
        'Tuesday': 2,
        'Wednesday': 3,
        'Thursday': 4,
        'Friday': 5,
        'Saturday': 6,
        'Sunday': 7
      }
      data.sort((a, b) => {
        const dayA = daysOrder[a.lectureDate] || 99
        const dayB = daysOrder[b.lectureDate] || 99
        if (dayA !== dayB) return dayA - dayB
        return String(a.startTime).localeCompare(String(b.startTime))
      })
      setSchedules(data)
    } catch (err) {
      console.error(err)
      setError('Failed to load teaching schedules.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSchedules()
  }, [token])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const { subjectName, dept, yr, semester, roomNumber, timeSlot, lectureDate } = formData
    if (!subjectName.trim() || !dept.trim() || !yr.trim() || !semester.trim() || !roomNumber.trim() || !timeSlot || !lectureDate) {
      alert('Please fill out all fields.')
      return
    }

    const parts = timeSlot.split(' - ')
    if (parts.length !== 2) {
      alert('Invalid class time slot format.')
      return
    }

    const payload = {
      ...formData,
      startTime: parts[0],
      endTime: parts[1]
    }

    try {
      if (editingId) {
        await updateSchedule(editingId, payload, token)
        alert('Schedule updated successfully!')
      } else {
        await createSchedule(payload, token)
        alert('Schedule created successfully!')
      }
      setShowForm(false)
      setEditingId(null)
      setFormData({
        subjectName: '',
        section: '',
        dept: '',
        yr: '',
        semester: '',
        roomNumber: '',
        timeSlot: '',
        startTime: '',
        endTime: '',
        lectureDate: '',
        status: 'Scheduled'
      })
      loadSchedules()
    } catch (err) {
      alert('Failed to save schedule: ' + err.message)
    }
  }

  const handleEdit = (s) => {
    setEditingId(s.id)
    const slot = (s.startTime && s.endTime) ? `${s.startTime} - ${s.endTime}` : ''
    setFormData({
      subjectName: s.subjectName || '',
      section: s.section || '',
      dept: s.dept || '',
      yr: s.yr || '',
      semester: s.semester || '',
      roomNumber: s.roomNumber || '',
      timeSlot: slot,
      startTime: s.startTime || '',
      endTime: s.endTime || '',
      lectureDate: s.lectureDate || '',
      status: s.status || 'Scheduled'
    })
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this lecture schedule?')) return
    try {
      await deleteSchedule(id, token)
      alert('Schedule deleted successfully.')
      loadSchedules()
    } catch (err) {
      alert('Failed to delete schedule: ' + err.message)
    }
  }

  const handleCancel = () => {
    setShowForm(false)
    setEditingId(null)
    setFormData({
      subjectName: '',
      section: '',
      dept: '',
      yr: '',
      semester: '',
      roomNumber: '',
      timeSlot: '',
      startTime: '',
      endTime: '',
      lectureDate: '',
      status: 'Scheduled'
    })
  }

  const filteredSchedules = schedules.filter(s => {
    const matchDept = filterDept === 'All' || s.dept === filterDept
    const matchYr = filterYr === 'All' || s.yr === filterYr
    const matchSemester = filterSemester === 'All' || s.semester === filterSemester
    return matchDept && matchYr && matchSemester
  })

  return (
    <>
      <PageHeader 
        title="Lecture Schedules" 
        description="Plan, schedule, reschedule or cancel classes and lectures for your assigned sections."
      />

      {/* Faculty Info Banner at Top */}
      <div className="mt-6 bg-surface p-6 rounded-lg border border-border shadow-sm grid grid-cols-2 md:grid-cols-4 gap-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-text-muted">Faculty Member</span>
          <h2 className="text-lg font-bold text-brand mt-0.5">{user?.name || 'Faculty User'}</h2>
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-text-muted">Primary Department</span>
          <p className="text-sm font-semibold text-accent mt-0.5">{profile.department}</p>
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-text-muted">Designation</span>
          <p className="text-sm font-semibold text-text mt-0.5">{profile.designation}</p>
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-text-muted">Employee ID</span>
          <p className="text-sm font-semibold text-text font-mono mt-0.5">{profile.employeeId}</p>
        </div>
      </div>

      <div className="mt-6">
        <div className="flex justify-end mb-4">
          {!showForm && (
            <Button 
              onClick={() => setShowForm(true)} 
              className="flex items-center gap-1.5 font-bold"
            >
              <Plus className="h-4 w-4" />
              Schedule Lecture
            </Button>
          )}
        </div>

        {showForm && (
          <Card className="bg-surface mb-6 border-t-4 border-t-brand max-w-xl mx-auto">
            <h2 className="font-serif text-lg font-semibold text-brand mb-4">
              {editingId ? 'Edit Lecture Schedule' : 'Schedule New Lecture'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-text mb-1">Subject Name</label>
                  <select 
                    name="subjectName"
                    value={formData.subjectName}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent bg-white"
                  >
                    <option value="">-- Choose Subject --</option>
                    {assignedCourses.map(course => (
                      <option key={course.id} value={course.title}>
                        {course.course_code} - {course.title}
                      </option>
                    ))}
                    {assignedCourses.length === 0 && (
                      <option value="" disabled>No assigned subjects found</option>
                    )}
                  </select>
                </div>
                
                <div className="sm:col-span-2 grid gap-4 grid-cols-3">
                  <div>
                    <label className="block text-sm font-semibold text-text mb-1">Department</label>
                    <select 
                      name="dept"
                      value={formData.dept}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent bg-white"
                    >
                      <option value="">-- Select --</option>
                      {departmentOptions.map(dept => (
                        <option key={dept} value={dept}>{dept}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-text mb-1">Year</label>
                    <select 
                      name="yr"
                      value={formData.yr}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent bg-white"
                    >
                      <option value="">-- Select --</option>
                      <option value="1st Year">1st Year</option>
                      <option value="2nd Year">2nd Year</option>
                      <option value="3rd Year">3rd Year</option>
                      <option value="4th Year">4th Year</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-text mb-1">Semester</label>
                    <select 
                      name="semester"
                      value={formData.semester}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent bg-white"
                    >
                      <option value="">-- Select --</option>
                      <option value="I">I</option>
                      <option value="II">II</option>
                      <option value="III">III</option>
                      <option value="IV">IV</option>
                      <option value="V">V</option>
                      <option value="VI">VI</option>
                      <option value="VII">VII</option>
                      <option value="VIII">VIII</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-text mb-1">Room Number</label>
                  <input 
                    type="text" 
                    name="roomNumber"
                    value={formData.roomNumber}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent"
                    placeholder="e.g. C-204"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-text mb-1">Day of Week</label>
                  <select 
                    name="lectureDate"
                    value={formData.lectureDate}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent bg-white"
                  >
                    <option value="">-- Select Day --</option>
                    <option value="Monday">Monday</option>
                    <option value="Tuesday">Tuesday</option>
                    <option value="Wednesday">Wednesday</option>
                    <option value="Thursday">Thursday</option>
                    <option value="Friday">Friday</option>
                    <option value="Saturday">Saturday</option>
                  </select>
                </div>
              </div>

              <div className="pt-1">
                <label className="block text-sm font-semibold text-text mb-1">Class Time Slot</label>
                <select 
                  name="timeSlot"
                  value={formData.timeSlot}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent bg-white"
                >
                  <option value="">-- Choose class time slot --</option>
                  <option value="09:00 AM - 10:00 AM">09:00 AM - 10:00 AM</option>
                  <option value="10:00 AM - 11:00 AM">10:00 AM - 11:00 AM</option>
                  <option value="11:15 AM - 12:15 PM">11:15 AM - 12:15 PM</option>
                  <option value="01:00 PM - 02:00 PM">01:00 PM - 02:00 PM</option>
                  <option value="02:00 PM - 03:00 PM">02:00 PM - 03:00 PM</option>
                  <option value="03:00 PM - 04:00 PM">03:00 PM - 04:00 PM</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button 
                  type="button" 
                  variant="secondary"
                  onClick={handleCancel}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {editingId ? 'Update Schedule' : 'Schedule Lecture'}
                </Button>
              </div>
            </form>
          </Card>
        )}

        <Card>
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-border pb-4 mb-4 gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-brand" />
              <div>
                <h2 className="font-serif text-lg font-semibold text-brand">Schedules</h2>
                <p className="text-xs text-text-muted">A timeline of your weekly booked lectures and locations.</p>
              </div>
            </div>

            {/* Timetable Filters */}
            <div className="flex flex-wrap gap-3">
              <select 
                value={filterDept} 
                onChange={e => setFilterDept(e.target.value)}
                className="px-2 py-1.5 border border-border rounded bg-white text-xs text-text focus:border-accent outline-none"
              >
                <option value="All">All Departments</option>
                {departmentOptions.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
              
              <select 
                value={filterYr} 
                onChange={e => setFilterYr(e.target.value)}
                className="px-2 py-1.5 border border-border rounded bg-white text-xs text-text focus:border-accent outline-none"
              >
                <option value="All">All Years</option>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </select>

              <select 
                value={filterSemester} 
                onChange={e => setFilterSemester(e.target.value)}
                className="px-2 py-1.5 border border-border rounded bg-white text-xs text-text focus:border-accent outline-none"
              >
                <option value="All">All Semesters</option>
                <option value="I">I</option>
                <option value="II">II</option>
                <option value="III">III</option>
                <option value="IV">IV</option>
                <option value="V">V</option>
                <option value="VI">VI</option>
                <option value="VII">VII</option>
                <option value="VIII">VIII</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-text-muted gap-2">
              <Loader2 className="h-8 w-8 animate-spin text-brand" />
              <span className="text-sm font-semibold">Loading Schedules...</span>
            </div>
          ) : error ? (
            <div className="py-8 flex items-center justify-center text-error gap-2">
              <AlertCircle className="h-5 w-5 text-[#8B3A2A]" />
              <span className="text-sm font-semibold">{error}</span>
            </div>
          ) : filteredSchedules.length === 0 ? (
            <div className="text-center py-8 text-text-muted font-medium bg-white rounded-lg border border-border">
              {schedules.length === 0 ? 'No lecture schedules configured.' : 'No schedules match active filters.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface-muted text-brand uppercase text-xs">
                    <th className="p-3 font-bold">Day</th>
                    <th className="p-3 font-bold">Time Slot</th>
                    <th className="p-3 font-bold">Subject</th>
                    <th className="p-3 font-bold">Dept</th>
                    <th className="p-3 font-bold">Year</th>
                    <th className="p-3 font-bold">Semester</th>
                    <th className="p-3 font-bold">Room</th>
                    <th className="p-3 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSchedules.map((s) => (
                    <tr className="border-b border-border hover:bg-brand-light last:border-0" key={s.id}>
                      <td className="p-3 font-semibold text-brand">
                        {s.lectureDate || '-'}
                      </td>
                      <td className="p-3 text-accent font-medium">{s.startTime} - {s.endTime}</td>
                      <td className="p-3 font-bold text-text-heading">{s.subjectName}</td>
                      <td className="p-3 text-text font-medium text-xs max-w-[150px] truncate" title={s.dept}>{s.dept || '-'}</td>
                      <td className="p-3 text-text font-medium text-xs">{s.yr || '-'}</td>
                      <td className="p-3 text-text font-medium text-xs">{s.semester || '-'}</td>
                      <td className="p-3 text-text-muted font-mono">{s.roomNumber}</td>
                       <td className="p-3 text-right">
                        <div className="flex justify-end gap-1">
                          <button 
                            className="p-1.5 rounded-md hover:bg-surface-muted text-brand transition-colors flex items-center justify-center"
                            onClick={() => handleEdit(s)}
                            aria-label="Edit schedule"
                            title="Edit schedule"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button 
                            className="p-1.5 rounded-md hover:bg-surface-muted text-[#8B3A2A] transition-colors flex items-center justify-center"
                            onClick={() => handleDelete(s.id)}
                            aria-label="Delete schedule"
                            title="Delete schedule"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  )
}
