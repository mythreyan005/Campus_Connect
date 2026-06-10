import { useState, useEffect } from 'react'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { formControlClassName } from '../../../lib/formStyles.js'
import { FileText, Plus, Clock, Award, ChevronRight, X, Download } from 'lucide-react'

export function FacultySubmissions() {
  const { db, createAssignment, gradeSubmission, refreshAssignments } = useUniversity()
  const { user } = useAuth()

  useEffect(() => {
    if (refreshAssignments) {
      refreshAssignments();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDownload = (fileName, base64Content) => {
    let url;
    if (base64Content) {
      url = base64Content;
    } else {
      return;
    }

    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Creation form state
  const [title, setTitle] = useState('')
  const [courseCode, setCourseCode] = useState('AI-501')
  const [section, setSection] = useState('A')
  const [dueDate, setDueDate] = useState('')
  
  // Active review state
  const [selectedAssignment, setSelectedAssignment] = useState(null)
  const [gradingSubmission, setGradingSubmission] = useState(null) // submission currently being graded
  const [gradeMarks, setGradeMarks] = useState('')
  const [gradeFeedback, setGradeFeedback] = useState('')

  // Filter and Pagination state
  const [filterSubject, setFilterSubject] = useState('All')
  const [currentPage, setCurrentPage] = useState(1)

  const [toast, setToast] = useState(null)

  const showToast = (message, type) => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  // Filter assignments created by this faculty
  const facultyEmail = user?.email || ''
  const assignments = db.assignments.filter(a => a.createdBy === facultyEmail)

  // Get unique courses in the assignments list
  const uniqueCourseCodes = Array.from(new Set(assignments.map(a => a.courseCode)))

  // Apply course filter
  const filteredAssignments = assignments.filter(a => {
    return filterSubject === 'All' || a.courseCode === filterSubject
  })

  // Apply pagination (6 per page)
  const itemsPerPage = 6
  const totalPages = Math.ceil(filteredAssignments.length / itemsPerPage) || 1
  const paginatedAssignments = filteredAssignments.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!title.trim() || !dueDate) {
      showToast('Please fill in all assignment fields.', 'error')
      return
    }

    try {
      await createAssignment({
        title,
        courseCode,
        dueDate,
        section,
        facultyEmail
      })

      setTitle('')
      setDueDate('')
      showToast('Assignment created successfully!', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to create assignment.', 'error')
    }
  }

  const handleGradeSubmit = async (e) => {
    e.preventDefault()
    if (gradeMarks === '') {
      showToast('Please enter a valid mark.', 'error')
      return
    }

    const numericMarks = Number(gradeMarks)
    if (isNaN(numericMarks) || numericMarks < 0 || numericMarks > 100) {
      showToast('Marks must be between 0 and 100.', 'error')
      return
    }

    try {
      await gradeSubmission({
        submissionId: gradingSubmission.id,
        status: 'Graded',
        marks: numericMarks,
        feedback: gradeFeedback
      })

      setGradingSubmission(null)
      setGradeMarks('')
      setGradeFeedback('')
      showToast('Grade and feedback submitted successfully!', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to save grade.', 'error')
    }
  }

  // Get submissions for the active assignment
  const getSubmissionsForSelected = () => {
    if (!selectedAssignment) return []

    // 1. Get all students enrolled in this assignment's course/section
    const enrolledRegNos = db.courses
      .filter(c => c.courseCode === selectedAssignment.courseCode)
      .map(c => c.studentRegNo)

    const studentsInSection = db.students.filter(
      s => enrolledRegNos.includes(s.regNo) && s.section === selectedAssignment.section
    )

    // 2. Map their submissions
    return studentsInSection.map(student => {
      const submission = db.assignmentSubmissions.find(
        sub => sub.assignmentId === selectedAssignment.id && sub.studentRegNo === student.regNo
      )

      return {
        student,
        submission: submission || null
      }
    })
  }

  const selectedSubmissions = getSubmissionsForSelected()

  return (
    <>
      <PageHeader 
        title="Assignments Workspace" 
        description="Create coursework tasks, monitor student upload rates, and publish grades and feedback."
      />

      {toast && (
        <div className={`fixed top-20 right-8 z-50 rounded-md px-4 py-2.5 text-sm font-bold shadow-lg transition-all duration-300 ${
          toast.type === 'success' 
            ? 'bg-[#486b5b] text-white' 
            : 'bg-[#8B3A2A] text-white'
        }`}>
          {toast.message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Side: Create Assignment Form */}
        <div className="lg:col-span-1">
          <Card>
            <h3 className="mb-4 text-base font-bold text-brand flex items-center gap-1.5 border-b border-border pb-2">
              <Plus className="h-4.5 w-4.5" />
              Create Assignment
            </h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand">
                  Course
                </label>
                <select
                  className={formControlClassName}
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value)}
                >
                  <option value="AI-501">AI-501: Artificial Intelligence part- 01</option>
                  <option value="ASW-502">ASW-502: Agile Software</option>
                  <option value="DS-503">DS-503: Data Structures</option>
                  <option value="GC-504">GC-504: Green Computing</option>
                  <option value="MERN-505">MERN-505: MERN Stack</option>
                  <option value="TOC-506">TOC-506: Theory of Computation</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand">
                  Section
                </label>
                <select
                  className={formControlClassName}
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                >
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand">
                  Assignment Title
                </label>
                <input
                  type="text"
                  className={formControlClassName}
                  placeholder="e.g., Normalization Worksheet"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand">
                  Due Date
                </label>
                <input
                  type="date"
                  className={formControlClassName}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>

              <Button type="submit" className="w-full">
                Publish Assignment
              </Button>
            </form>
          </Card>
        </div>

        {/* Right Side: Active Assignments List */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-border pb-3 mb-4 gap-3">
              <h3 className="text-base font-bold text-brand flex items-center gap-1.5">
                <FileText className="h-4.5 w-4.5" />
                Assigned Courseworks
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-text-muted uppercase">Filter Course:</span>
                <select
                  value={filterSubject}
                  onChange={(e) => {
                    setFilterSubject(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="px-2 py-1.5 border border-border rounded bg-white text-xs text-text focus:border-accent outline-none font-semibold"
                >
                  <option value="All">All Courses</option>
                  {uniqueCourseCodes.map(code => (
                    <option key={code} value={code}>{code}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-y border-border bg-surface-muted text-xs uppercase tracking-wide text-brand">
                    <th className="px-3 py-3 font-bold">Course</th>
                    <th className="px-3 py-3 font-bold">Title</th>
                    <th className="px-3 py-3 font-bold">Sec</th>
                    <th className="px-3 py-3 font-bold">Due Date</th>
                    <th className="px-3 py-3 font-bold">Submissions</th>
                    <th className="px-3 py-3 font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedAssignments.length > 0 ? (
                    paginatedAssignments.map((asm) => {
                      const allSubs = db.assignmentSubmissions.filter(s => s.assignmentId === asm.id)
                      return (
                        <tr 
                          key={asm.id} 
                          className={`border-b border-border hover:bg-brand-light transition ${
                            selectedAssignment?.id === asm.id ? 'bg-brand-light/70' : ''
                          }`}
                        >
                          <td className="px-3 py-3.5 font-bold text-brand">{asm.courseCode}</td>
                          <td className="px-3 py-3.5 font-semibold text-text">{asm.title}</td>
                          <td className="px-3 py-3.5 text-text-muted font-medium">{asm.section}</td>
                          <td className="px-3 py-3.5 text-text-muted font-medium">{asm.dueDate}</td>
                          <td className="px-3 py-3.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-brand-light text-brand">
                              {allSubs.length} submitted
                            </span>
                          </td>
                          <td className="px-3 py-3.5">
                            <button
                              onClick={() => {
                                setSelectedAssignment(asm)
                                setGradingSubmission(null)
                              }}
                              className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                            >
                              Review <ChevronRight className="h-3 w-3" />
                            </button>
                          </td>
                        </tr>
                      )
                    })
                  ) : (
                    <tr>
                      <td colSpan="6" className="py-8 text-center text-text-muted font-medium">
                        No assignments assigned yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                <span className="text-xs text-text-muted font-medium">
                  Showing {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredAssignments.length)} of {filteredAssignments.length} assignments
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    className="!min-h-8 h-8 px-3 text-xs"
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    className="!min-h-8 h-8 px-3 text-xs"
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* Submissions Review Card */}
          {selectedAssignment && (
            <Card>
              <div className="flex items-center justify-between border-b border-border pb-2 mb-4">
                <h3 className="text-base font-bold text-brand flex items-center gap-1.5">
                  <Award className="h-4.5 w-4.5" />
                  Submissions: {selectedAssignment.title} ({selectedAssignment.courseCode} - Sec {selectedAssignment.section})
                </h3>
                <button 
                  onClick={() => {
                    setSelectedAssignment(null)
                    setGradingSubmission(null)
                  }}
                  className="text-text-muted hover:text-brand transition"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              {gradingSubmission && (
                <div className="mb-6 rounded-lg border border-accent/20 bg-brand-light/20 p-4">
                  <h4 className="mb-3 text-sm font-bold text-brand">
                    Grading: {db.students.find(s => s.regNo === gradingSubmission.studentRegNo)?.name} ({gradingSubmission.studentRegNo})
                  </h4>
                  <form onSubmit={handleGradeSubmit} className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-1">
                        <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-brand">
                          Score (out of 100)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          className={formControlClassName}
                          placeholder="0-100"
                          value={gradeMarks}
                          onChange={(e) => setGradeMarks(e.target.value)}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-brand">
                          Faculty Feedback
                        </label>
                        <input
                          type="text"
                          className={formControlClassName}
                          placeholder="Enter feedback comments..."
                          value={gradeFeedback}
                          onChange={(e) => setGradeFeedback(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="flex gap-2 justify-end">
                      <Button 
                        type="button" 
                        variant="secondary" 
                        onClick={() => setGradingSubmission(null)}
                      >
                        Cancel
                      </Button>
                      <Button type="submit">
                        Submit Grade
                      </Button>
                    </div>
                  </form>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-y border-border bg-surface-muted text-xs uppercase tracking-wide text-brand">
                      <th className="px-3 py-3 font-bold">Reg No</th>
                      <th className="px-3 py-3 font-bold">Student Name</th>
                      <th className="px-3 py-3 font-bold">Status</th>
                      <th className="px-3 py-3 font-bold">Attachment</th>
                      <th className="px-3 py-3 font-bold">Score</th>
                      <th className="px-3 py-3 font-bold">Feedback</th>
                      <th className="px-3 py-3 font-bold">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedSubmissions.length > 0 ? (
                      selectedSubmissions.map(({ student, submission }) => (
                        <tr key={student.regNo} className="border-b border-border hover:bg-brand-light transition">
                          <td className="px-3 py-3.5 font-bold text-brand">{student.regNo}</td>
                          <td className="px-3 py-3.5 font-semibold text-text">{student.name}</td>
                          <td className="px-3 py-3.5">
                            {submission ? (
                              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold ${
                                submission.status === 'Graded'
                                  ? 'bg-[#486b5b]/10 text-[#486b5b]'
                                  : 'bg-accent/15 text-brand'
                              }`}>
                                {submission.status}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold bg-[#8B3A2A]/10 text-[#8B3A2A]">
                                Pending
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3.5 text-text-muted font-medium">
                            {submission?.fileName ? (
                              <div className="flex flex-col gap-0.5">
                                <a
                                  href="#"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    handleDownload(submission.fileName, submission.content);
                                  }}
                                  className="truncate max-w-[150px] font-semibold text-brand hover:text-accent transition hover:underline text-xs flex items-center gap-1"
                                >
                                  <Download className="h-3 w-3 shrink-0" />
                                  {submission.fileName}
                                </a>
                                <span className="text-[10px] text-text-muted flex items-center gap-0.5 mt-0.5">
                                  <Clock className="h-2.5 w-2.5" /> {submission.submittedAt}
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs text-text-muted">No attachment</span>
                            )}
                          </td>
                          <td className="px-3 py-3.5 font-bold text-brand">
                            {submission?.marks !== null && submission?.marks !== undefined 
                              ? `${submission.marks} / 100` 
                              : '-'}
                          </td>
                          <td className="px-3 py-3.5 text-xs text-text-muted font-medium max-w-[150px] truncate">
                            {submission?.feedback || '-'}
                          </td>
                          <td className="px-3 py-3.5">
                            {submission ? (
                              <button
                                onClick={() => {
                                  setGradingSubmission(submission)
                                  setGradeMarks(submission.marks !== null ? String(submission.marks) : '')
                                  setGradeFeedback(submission.feedback || '')
                                }}
                                className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                              >
                                {submission.status === 'Graded' ? 'Edit Grade' : 'Grade'}
                              </button>
                            ) : (
                              <span className="text-xs text-text-muted font-medium">Cannot Grade</span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="py-8 text-center text-text-muted font-medium">
                          No students enrolled in this section/course.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      </div>
    </>
  )
}
