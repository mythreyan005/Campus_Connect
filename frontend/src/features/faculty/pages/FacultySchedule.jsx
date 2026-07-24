import { useEffect, useState } from 'react'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { getSchedules, createSchedule, updateSchedule, deleteSchedule } from '../../../services/scheduleService.js'
import { Loader2, AlertCircle, Calendar, Plus, Trash2, Edit } from 'lucide-react'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { defaultFacultyProfile } from '../../../lib/facultyProfile.js'

const TIME_SLOTS = [
  '09:00 AM - 10:00 AM',
  '10:00 AM - 11:00 AM',
  '11:15 AM - 12:15 PM',
  '01:00 PM - 02:00 PM',
  '02:00 PM - 03:00 PM',
  '03:00 PM - 04:00 PM'
]

const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
]

const SEMESTERS_BY_YEAR = {
  '1st Year': ['I', 'II'],
  '2nd Year': ['I', 'II', 'III', 'IV'],
  '3rd Year': ['I', 'II', 'III', 'IV', 'V', 'VI'],
  '4th Year': ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
}

export function FacultySchedule() {
  const { token, user } = useAuth()
  const { db, refresh } = useUniversity()
  // Get assigned courses details for the logged-in faculty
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

  // Form states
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

  const assignedSections = (db?.sectionRecords || []).filter(
    s => Number(s.faculty_id) === Number(facultyRecord?.id)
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

  const selectedCourse = assignedCourses.find(c => c.title === formData.subjectName)
  const sectionsForCourse = selectedCourse
    ? assignedSections.filter(sec => sec.course_id === selectedCourse.id)
    : []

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
  const [viewMode, setViewMode] = useState('grid')

  // Form states
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)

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
    setFormData((prev) => {
      const nextData = { ...prev, [name]: value }
      if (name === 'yr') {
        nextData.semester = ''
      }
      if (name === 'subjectName') {
        const course = assignedCourses.find(c => c.title === value)
        const courseSecs = course ? assignedSections.filter(sec => sec.course_id === course.id) : []
        nextData.section = courseSecs.length > 0 ? courseSecs[0].section_name : ''
      }
      return nextData
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const { subjectName, section, dept, yr, semester, roomNumber, timeSlot, lectureDate } = formData
    if (!subjectName.trim() || !section.trim() || !dept.trim() || !yr.trim() || !semester.trim() || !roomNumber.trim() || !timeSlot || !lectureDate) {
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
      if (refresh) {
        await refresh()
      }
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
      if (refresh) {
        await refresh()
      }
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
                    <option value="" disabled hidden>-- Choose Subject --</option>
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
                
                <div className="sm:col-span-2 grid gap-4 grid-cols-4">
                  <div>
                    <label className="block text-sm font-semibold text-text mb-1">Department</label>
                    <select 
                      name="dept"
                      value={formData.dept}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent bg-white"
                    >
                      <option value="" disabled hidden>-- Select --</option>
                      {departmentOptions.map(dept => (
                        <option key={dept} value={dept}>{dept}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-text mb-1">Section</label>
                    <select 
                      name="section"
                      value={formData.section}
                      onChange={handleInputChange}
                      disabled={!formData.subjectName}
                      className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <option value="" disabled hidden>-- Select --</option>
                      {sectionsForCourse.map(sec => (
                        <option key={sec.id} value={sec.section_name}>
                          Section {sec.section_name}
                        </option>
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
                      <option value="" disabled hidden>-- Select --</option>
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
                      disabled={!formData.yr}
                      className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <option value="" disabled hidden>-- Select --</option>
                      {formData.yr && (SEMESTERS_BY_YEAR[formData.yr] || []).map(sem => (
                        <option key={sem} value={sem}>{sem}</option>
                      ))}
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
                    <option value="" disabled hidden>-- Select Day --</option>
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
                  <option value="" disabled hidden>-- Choose class time slot --</option>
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

        {/* View mode toggle */}
        <div className="flex border-b border-border mb-4">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-4 py-2 text-sm font-semibold border-b-2 transition ${
                viewMode === 'grid'
                  ? 'border-brand text-brand'
                  : 'border-transparent text-text-muted hover:text-brand'
              }`}
            >
              Timetable Grid
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-4 py-2 text-sm font-semibold border-b-2 transition ${
                viewMode === 'list'
                  ? 'border-brand text-brand'
                  : 'border-transparent text-text-muted hover:text-brand'
              }`}
            >
              Schedules List
            </button>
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
          ) : viewMode === 'grid' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-center text-sm border-collapse border border-border">
                <thead>
                  <tr className="border-b border-border bg-surface-muted text-brand uppercase text-xs">
                    <th className="p-3 font-bold border-r border-border text-left w-24">Day</th>
                    {TIME_SLOTS.map((slot) => (
                      <th key={slot} className="p-3 font-bold border-r border-border text-center text-xxs tracking-wider w-1/6">
                        {slot}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DAYS_OF_WEEK.map((day) => (
                    <tr key={day} className="border-b border-border hover:bg-brand-light/30">
                      <td className="p-3 font-semibold text-brand bg-surface-muted/50 border-r border-border text-left">
                        {day}
                      </td>
                      {TIME_SLOTS.map((slot) => {
                        // Find schedule for this day and slot
                        const match = filteredSchedules.find(
                          (s) => s.lectureDate === day && `${s.startTime} - ${s.endTime}` === slot
                        )
                        return (
                          <td key={slot} className="p-2 border-r border-border text-center align-middle relative min-h-[80px]">
                            {match ? (
                              <div className="bg-white border-l-4 border-l-brand rounded shadow-sm p-2 text-left relative group">
                                <div className="font-bold text-text-heading text-xs truncate" title={match.subjectName}>
                                  {match.subjectName}
                                </div>
                                <div className="text-[10px] text-text-muted mt-0.5 truncate">
                                  {match.dept?.split(' ')[0]} | {match.semester} ({match.section || 'A'})
                                </div>
                                <div className="text-[10px] text-accent font-semibold mt-1">
                                  Room {match.roomNumber}
                                </div>
                                
                                {/* Hover actions */}
                                <div className="absolute right-1 top-1 hidden group-hover:flex bg-white/90 rounded border shadow p-0.5 gap-0.5">
                                  <button
                                    onClick={() => handleEdit(match)}
                                    className="text-brand hover:text-accent p-0.5"
                                    title="Edit"
                                  >
                                    <Edit className="h-3 w-3" />
                                  </button>
                                  <button
                                    onClick={() => handleDelete(match.id)}
                                    className="text-red-600 hover:text-red-800 p-0.5"
                                    title="Delete"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  setFormData({
                                    subjectName: '',
                                    section: '',
                                    dept: filterDept !== 'All' ? filterDept : (profile.department || departmentOptions[0] || ''),
                                    yr: filterYr !== 'All' ? filterYr : '1st Year',
                                    semester: filterSemester !== 'All' ? filterSemester : 'I',
                                    roomNumber: '',
                                    timeSlot: slot,
                                    startTime: slot.split(' - ')[0],
                                    endTime: slot.split(' - ')[1],
                                    lectureDate: day,
                                    status: 'Scheduled'
                                  })
                                  setShowForm(true)
                                }}
                                className="opacity-0 hover:opacity-100 w-full h-full absolute inset-0 flex items-center justify-center text-accent transition-opacity duration-200"
                                title={`Schedule class for ${day} at ${slot}`}
                              >
                                <Plus className="h-5 w-5 bg-brand-light p-1 rounded-full border border-accent/20" />
                              </button>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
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
