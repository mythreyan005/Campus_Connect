import { useContext, useEffect, useState } from 'react'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { NotificationContext } from '../../../contexts/notificationContext.js'
import { useAuth } from '../../../hooks/useAuth.js'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { getAnnouncements, createAnnouncement, deleteAnnouncement } from '../../../services/announcementService.js'
import { Loader2, AlertCircle, Trash2 } from 'lucide-react'

export function FacultyAnnouncements() {
  const { addNotification } = useContext(NotificationContext)
  const { token, user } = useAuth()
  const { db } = useUniversity()
  
  const [targetType, setTargetType] = useState('all') // 'all', 'course', 'section', 'student'
  const [courseCode, setCourseCode] = useState('')
  const [sectionName, setSectionName] = useState('')
  const [studentTarget, setStudentTarget] = useState('')
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')

  const facultyRecord = (db.facultyRecords || []).find(
    (f) => f.email?.toLowerCase() === user?.email?.toLowerCase()
  )

  const assignedSections = (db.sectionRecords || []).filter(
    (sec) => Number(sec.faculty_id) === Number(facultyRecord?.id)
  )

  const assignedCourses = []
  const seenCourseIds = new Set()
  assignedSections.forEach(sec => {
    if (!seenCourseIds.has(sec.course_id)) {
      seenCourseIds.add(sec.course_id)
      const course = (db.courseCatalog || []).find(c => c.id === sec.course_id)
      if (course) {
        assignedCourses.push(course)
      }
    }
  })

  // Get sections assigned to the faculty for the currently selected course
  const selectedCourseObj = assignedCourses.find(c => c.course_code === courseCode)
  const sectionsForSelectedCourse = selectedCourseObj
    ? assignedSections.filter(sec => sec.course_id === selectedCourseObj.id)
    : []

  useEffect(() => {
    if (assignedCourses.length > 0) {
      const hasSelected = assignedCourses.some(c => c.course_code === courseCode)
      if (!hasSelected) {
        const firstCourse = assignedCourses[0]
        setCourseCode(firstCourse.course_code)
        const firstSec = assignedSections.find(s => s.course_id === firstCourse.id)
        if (firstSec) {
          setSectionName(firstSec.section_name)
        }
      }
    }
  }, [assignedCourses, courseCode, assignedSections])
  
  const [pastAnnouncements, setPastAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadAnnouncements = async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const data = await getAnnouncements(token)
      // Sort by id desc (newest first)
      data.sort((a, b) => b.id - a.id)
      setPastAnnouncements(data)
    } catch (err) {
      console.error(err)
      setError('Failed to load announcements.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAnnouncements()
  }, [token])

  const handlePost = async (e) => {
    e.preventDefault()
    if (!title.trim() || !message.trim()) {
      alert('Please fill out the title and message fields.')
      return
    }

    if (targetType === 'student' && !studentTarget.trim()) {
      alert('Please provide a student email or registration number.')
      return
    }

    setSubmitting(true)
    let targetLabel = 'All Students'
    if (targetType === 'student') targetLabel = `Student: ${studentTarget}`
    if (targetType === 'course') targetLabel = `Course: ${courseCode}`
    if (targetType === 'section') targetLabel = `Section: ${courseCode} - ${sectionName}`

    try {
      // 1. Post to MongoDB Announcements collection
      const payload = {
        title: title.trim(),
        description: message.trim(),
        department: targetLabel
      }
      await createAnnouncement(payload, token)

      // 2. Also send real-time notification to students
      const notifPayload = {
        recipientEmail: targetType === 'student' ? studentTarget.trim() : null,
        courseCode: targetType === 'course' || targetType === 'section' ? courseCode : null,
        sectionName: targetType === 'section' ? sectionName : null,
        title: title.trim(),
        description: message.trim(),
        type: 'announcement'
      }
      try {
        await addNotification(notifPayload)
      } catch (notifErr) {
        console.warn('Real-time notification delivery skipped/failed:', notifErr.message)
      }
      
      setTitle('')
      setMessage('')
      setStudentTarget('')
      alert('Announcement posted successfully!')
      loadAnnouncements()
    } catch (err) {
      alert('Failed to post announcement: ' + err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this announcement?')) return
    try {
      await deleteAnnouncement(id, token)
      alert('Announcement deleted successfully.')
      loadAnnouncements()
    } catch (err) {
      alert('Failed to delete announcement: ' + err.message)
    }
  }

  return (
    <>
      <PageHeader 
        title="Course Announcements" 
        description="Broadcast notifications, alerts, and instructions to enrolled classes or individual students."
      />
      
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <Card className="bg-surface">
            <h2 className="font-serif text-lg font-semibold text-brand mb-4">Post New Notice</h2>
            <form onSubmit={handlePost} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-text mb-1">Target Audience</label>
                <select 
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent"
                  disabled={submitting}
                >
                  <option value="all">All Enrolled Students</option> 
                  <option value="course">Specific Course</option>
                  <option value="section">Specific Class Section</option>
                  <option value="student">Individual Student</option>
                </select>
              </div>

              {(targetType === 'course' || targetType === 'section') && (
                <div>
                  <label className="block text-sm font-semibold text-text mb-1">Course Code</label>
                  <select 
                    value={courseCode}
                    onChange={(e) => {
                      const code = e.target.value
                      setCourseCode(code)
                      const selectedCourseObj = assignedCourses.find(c => c.course_code === code)
                      const firstSec = selectedCourseObj ? assignedSections.find(s => s.course_id === selectedCourseObj.id) : null
                      if (firstSec) {
                        setSectionName(firstSec.section_name)
                      }
                    }}
                    className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent"
                    disabled={submitting}
                  >
                    {assignedCourses.length === 0 ? (
                      <option value="">No courses assigned</option>
                    ) : (
                      assignedCourses.map(course => (
                        <option key={course.id} value={course.course_code}>
                          {course.course_code} ({course.title})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              {targetType === 'section' && (
                <div>
                  <label className="block text-sm font-semibold text-text mb-1">Section Name</label>
                  <select 
                    value={sectionName}
                    onChange={(e) => setSectionName(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent"
                    disabled={submitting}
                  >
                    {sectionsForSelectedCourse.length === 0 ? (
                      <option value="">No sections available</option>
                    ) : (
                      sectionsForSelectedCourse.map(sec => (
                        <option key={sec.id} value={sec.section_name}>
                          Section {sec.section_name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              {targetType === 'student' && (
                <div>
                  <label className="block text-sm font-semibold text-text mb-1">Student Email or Reg No</label>
                  <input 
                    type="text" 
                    value={studentTarget}
                    onChange={(e) => setStudentTarget(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent"
                    placeholder="e.g. sajahan@campus.edu or 21CS046"
                    disabled={submitting}
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-text mb-1">Title</label>
                <input 
                  type="text" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent" 
                  placeholder="Announcement subject" 
                  disabled={submitting}
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-text mb-1">Message</label>
                <textarea 
                  rows="4" 
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent" 
                  placeholder="Write your announcement here..."
                  disabled={submitting}
                />
              </div>
              <Button type="submit" className="w-full mt-2" disabled={submitting}>
                {submitting ? 'Posting...' : 'Post Announcement'}
              </Button>
            </form>
          </Card>
        </div>
        
        <div className="lg:col-span-2 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-brand px-2">Past Announcements</h2>
          
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-text-muted gap-2 bg-white rounded-lg border border-border">
              <Loader2 className="h-8 w-8 animate-spin text-brand" />
              <span className="text-sm font-semibold">Loading Announcements...</span>
            </div>
          ) : error ? (
            <div className="py-8 flex items-center justify-center text-error gap-2 bg-white rounded-lg border border-border">
              <AlertCircle className="h-5 w-5 text-[#8B3A2A]" />
              <span className="text-sm font-semibold">{error}</span>
            </div>
          ) : pastAnnouncements.length === 0 ? (
            <div className="text-center py-8 text-text-muted font-medium bg-white rounded-lg border border-border">
              No announcements posted yet.
            </div>
          ) : (
            pastAnnouncements.map(a => {
              const formattedDate = a.createdAt
                ? new Date(a.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric'
                  })
                : 'Recent'
              return (
                <Card key={a.id} className="border-l-4 border-l-brand bg-white">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs font-bold text-accent tracking-wide uppercase">{a.department}</p>
                      <h3 className="mt-1 font-serif text-lg font-semibold text-text">{a.title}</h3>
                    </div>
                    <span className="text-xs text-text-muted">{formattedDate}</span>
                  </div>
                  <p className="mt-3 text-sm text-text-muted leading-relaxed">{a.description}</p>
                  <div className="mt-4 flex gap-3">
                    <button 
                      onClick={() => handleDelete(a.id)}
                      className="text-xs font-semibold text-[#8B3A2A] hover:underline flex items-center gap-1 py-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </Card>
              )
            })
          )}
        </div>
      </div>
    </>
  )
}
