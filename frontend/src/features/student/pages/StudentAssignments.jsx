import { useState, useEffect } from 'react'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { formControlClassName } from '../../../lib/formStyles.js'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { Upload, CheckCircle2, Clock, Award, Info } from 'lucide-react'

export function StudentAssignments() {
  const { db, submitAssignment, deleteSubmission, refreshAssignments } = useUniversity()
  const { user } = useAuth()

  useEffect(() => {
    if (refreshAssignments) {
      refreshAssignments();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const student = db.students.find(
    s => s.email?.toLowerCase() === user?.email?.toLowerCase() || 
         s.name?.toLowerCase() === user?.name?.toLowerCase()
  )

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [appliedStatus, setAppliedStatus] = useState('All statuses')
  
  const [toast, setToast] = useState(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState(null)

  const showToast = (message, type) => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  if (!student) {
    return (
      <>
        <PageHeader
          title="Assignments Submission"
          description="Submit assignment reports, view due dates, and track academic submission statuses."
        />
        <Card>
          <p className="text-sm font-semibold text-text-muted">No student assignment profile was returned by the operations API.</p>
        </Card>
      </>
    )
  }

  const studentCourseCodes = new Set(
    db.courses
      .filter(course => course.studentRegNo === student?.regNo)
      .map(course => course.courseCode)
  )

  // Show every faculty-published assignment that belongs to the student's enrolled section/course.
  const studentAssignments = db.assignments.filter((asm) => {
    const sameSection = asm.section?.toLowerCase() === student?.section?.toLowerCase()
    const sameCourse = studentCourseCodes.size === 0 || studentCourseCodes.has(asm.courseCode)
    return sameSection && sameCourse
  })

  const handleFileUpload = async (id, event) => {
    const file = event.target.files[0]
    if (!file) return

    const readFileAsBase64 = (file) => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = (err) => reject(err);
        reader.readAsDataURL(file);
      });
    };

    try {
      const base64Data = await readFileAsBase64(file);
      await submitAssignment({
        assignmentId: id,
        fileName: file.name,
        content: base64Data
      });
      event.target.value = ''
      showToast(`Successfully submitted ${file.name}!`, 'success');
    } catch (err) {
      console.error('Failed to read file:', err);
      showToast(err.message || 'Failed to upload assignment.', 'error');
    }
  }

  const handleDeleteSubmission = async (id) => {
    try {
      await deleteSubmission(id)
      setDeleteConfirmId(null)
      showToast('Submission deleted successfully!', 'success')
    } catch (err) {
      console.error('Failed to delete submission:', err)
      showToast(err.message || 'Failed to delete submission.', 'error')
    }
  }

  const applyFilters = () => {
    setAppliedSearch(searchTerm)
    setAppliedStatus(statusFilter)
  }

  // Build the list of assignments with submission status joined
  const assignmentsList = studentAssignments.map(asm => {
    const submission = db.assignmentSubmissions.find(
      s => s.assignmentId === asm.id && s.studentRegNo === student?.regNo
    )
    
    // Resolve Course Title
    const course = db.courses.find(c => c.courseCode === asm.courseCode)
    const courseTitle = course ? course.courseTitle : asm.courseCode

    return {
      ...asm,
      courseTitle,
      status: submission ? submission.status : 'Pending',
      fileName: submission ? submission.fileName : null,
      submittedAt: submission ? submission.submittedAt : null,
      marks: submission ? submission.marks : null,
      feedback: submission ? submission.feedback : ''
    }
  })

  const filtered = assignmentsList.filter(asm => {
    const matchesSearch = 
      asm.courseCode.toLowerCase().includes(appliedSearch.toLowerCase()) ||
      asm.courseTitle.toLowerCase().includes(appliedSearch.toLowerCase()) ||
      asm.title.toLowerCase().includes(appliedSearch.toLowerCase())
    
    const matchesStatus = 
      appliedStatus === 'All statuses' || 
      asm.status.toLowerCase() === appliedStatus.toLowerCase()

    return matchesSearch && matchesStatus
  })

  return (
    <>
      <PageHeader 
        title="Assignments Submission" 
        description="Submit assignment reports, view due dates, and track academic submission statuses."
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
      
      <Card>
        {/* Search & Filter Controls (matching existing style) */}
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <input
            className={formControlClassName}
            placeholder="Search assignments by subject or title..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
          <select 
            className={formControlClassName}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="All statuses">All statuses</option>
            <option value="Pending">Pending</option>
            <option value="Submitted">Submitted</option>
            <option value="Graded">Graded</option>
            <option value="Late">Late</option>
          </select>
          <Button onClick={applyFilters} type="button">Apply Filter</Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-y border-border bg-surface-muted text-xs uppercase tracking-wide text-brand">
                <th className="px-3 py-3 font-bold">Subject</th>
                <th className="px-3 py-3 font-bold">Assignment Title</th>
                <th className="px-3 py-3 font-bold">Due Date</th>
                <th className="px-3 py-3 font-bold">Status</th>
                <th className="px-3 py-3 font-bold">Grade Details</th>
                <th className="px-3 py-3 font-bold">Attachment / Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length > 0 ? (
                filtered.map((asm) => (
                  <tr className="border-b border-border hover:bg-brand-light transition" key={asm.id}>
                    <td className="px-3 py-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-brand">{asm.courseCode}</span>
                        <span className="text-[11px] text-text-muted capitalize">{asm.courseTitle}</span>
                        {asm.createdBy && (
                          <span className="text-[11px] text-text-muted">Faculty: {asm.createdBy}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-4 font-semibold text-text">{asm.title}</td>
                    <td className="px-3 py-4 text-text-muted font-medium">{asm.dueDate}</td>
                    <td className="px-3 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold ${
                        asm.status === 'Graded' || asm.status === 'Submitted' 
                          ? 'bg-[#486b5b]/10 text-[#486b5b]' 
                          : asm.status === 'Late' 
                          ? 'bg-[#8B3A2A]/10 text-[#8B3A2A]' 
                          : 'bg-accent/15 text-brand'
                      }`}>
                        {asm.status}
                      </span>
                    </td>
                    <td className="px-3 py-4">
                      {asm.status === 'Graded' ? (
                        <div className="flex flex-col gap-1">
                          <span className="text-xs font-bold text-brand flex items-center gap-1">
                            <Award className="h-3.5 w-3.5" />
                            {asm.marks} / 100
                          </span>
                          {asm.feedback && (
                            <span className="text-[10px] text-text-muted max-w-[180px] leading-relaxed italic border-l-2 border-brand/20 pl-1">
                              "{asm.feedback}"
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-text-muted flex items-center gap-1 font-medium">
                          <Info className="h-3 w-3" />
                          Not graded yet
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-4">
                      {asm.fileName ? (
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1 text-xs text-text font-semibold">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#486b5b]" />
                            <span className="truncate max-w-[150px]">{asm.fileName}</span>
                          </div>
                          <span className="text-[10px] text-text-muted flex items-center gap-0.5 mb-1">
                            <Clock className="h-3 w-3" /> {asm.submittedAt}
                          </span>
                          <div className="flex items-center gap-2 mt-1">
                            <Button 
                              as="label"
                              variant="secondary"
                              className="h-7 min-h-0 px-2.5 text-[11px] font-bold cursor-pointer inline-flex items-center"
                            >
                              Update PDF
                              <input 
                                type="file" 
                                accept=".pdf" 
                                className="hidden" 
                                onChange={(e) => handleFileUpload(asm.id, e)}
                              />
                            </Button>
                            <Button 
                              variant="secondary"
                              className="h-7 min-h-0 px-2.5 text-[11px] font-bold border-[#8B3A2A]/30 text-[#8B3A2A] hover:bg-[#8B3A2A]/10 hover:text-[#8B3A2A]"
                              onClick={() => setDeleteConfirmId(asm.id)}
                            >
                              Delete PDF
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Button 
                            as="label"
                            variant="secondary"
                            className="h-7 min-h-0 px-2.5 text-[11px] font-bold cursor-pointer inline-flex items-center"
                          >
                            Upload PDF
                            <input 
                              type="file" 
                              accept=".pdf" 
                              className="hidden" 
                              onChange={(e) => handleFileUpload(asm.id, e)}
                            />
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-text-muted font-medium">
                    No assignments found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
      {deleteConfirmId && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-brand/55 px-4">
          <div className="w-full max-w-md rounded-md border border-border bg-surface p-6 shadow-[0_22px_60px_rgba(16,38,61,0.28)]">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8B3A2A]">Confirm Delete</p>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-brand">Remove this submission?</h2>
            <p className="mt-3 text-sm leading-6 text-text-muted">
              Are you sure you want to delete your submission for <span className="font-semibold text-text">
                {assignmentsList.find(a => a.id === deleteConfirmId)?.title}
              </span>? This will remove the PDF.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button onClick={() => setDeleteConfirmId(null)} type="button" variant="secondary">
                Not Make Changes
              </Button>
              <Button 
                className="bg-[#8B3A2A] hover:bg-[#722F22] text-white" 
                onClick={() => handleDeleteSubmission(deleteConfirmId)} 
                type="button"
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
