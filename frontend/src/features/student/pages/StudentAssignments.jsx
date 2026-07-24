import { useState, useEffect } from 'react'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { formControlClassName } from '../../../lib/formStyles.js'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { Upload, CheckCircle2, Clock, Award, Info, Download, X } from 'lucide-react'
import { FILE_LIMITS, FILE_TYPES, isBeforeToday, validateFile } from '../../../lib/validation.js'

const getScoreColorInfo = (marks) => {
  if (marks === null || marks === undefined) {
    return {
      text: 'text-text-muted',
      bg: 'bg-surface-muted border-border',
      border: 'border-border',
      label: 'Pending'
    }
  }
  const score = Number(marks)
  if (score >= 90) {
    return {
      text: 'text-[#2f5546]',
      bg: 'bg-[#486B5B]/10',
      border: 'border-[#486B5B]/30',
      label: 'Excellent'
    }
  }
  if (score >= 75) {
    return {
      text: 'text-[#1b365d]',
      bg: 'bg-[#1b365d]/10',
      border: 'border-[#1b365d]/30',
      label: 'Good'
    }
  }
  if (score >= 50) {
    return {
      text: 'text-[#8c520a]',
      bg: 'bg-[#8c520a]/10',
      border: 'border-[#8c520a]/30',
      label: 'Average'
    }
  }
  return {
    text: 'text-[#8B3A2A]',
    bg: 'bg-[#8B3A2A]/10',
    border: 'border-[#8B3A2A]/30',
    label: 'Needs Improvement'
  }
}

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
  const [selectedFeedbackAsm, setSelectedFeedbackAsm] = useState(null)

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
    const assignment = studentAssignments.find((item) => String(item.id) === String(id))
    if (assignment?.dueDate && isBeforeToday(assignment.dueDate)) {
      showToast('Submission deadline has passed for this assignment.', 'error')
      event.target.value = ''
      return
    }
    const fileError = validateFile(file, {
      label: 'Assignment submission',
      required: true,
      extensions: FILE_TYPES.pdf,
      maxSizeBytes: FILE_LIMITS.assignmentPdf,
    })
    if (fileError) {
      showToast(fileError, 'error')
      event.target.value = ''
      return
    }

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
      feedback: submission ? submission.feedback : '',
      content: submission ? submission.content : null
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
          <table className="w-full border-collapse text-left text-sm">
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
                    <td className="px-3 py-4 font-semibold text-text">
                      {asm.questionFileName ? (
                        <a
                          href="#"
                          onClick={(e) => {
                            e.preventDefault()
                            handleDownload(asm.questionFileName, asm.questionContent)
                          }}
                          className="text-brand hover:underline inline-flex items-center gap-1.5 cursor-pointer"
                          title={`Click to download questions: ${asm.questionFileName}`}
                        >
                          <Download className="h-4 w-4 shrink-0 text-brand" />
                          <span>{asm.title}</span>
                        </a>
                      ) : (
                        <span>{asm.title}</span>
                      )}
                    </td>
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
                        (() => {
                          const scoreColor = getScoreColorInfo(asm.marks)
                          return (
                            <div className="flex flex-col items-start gap-1">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold border ${scoreColor.bg} ${scoreColor.text} ${scoreColor.border}`}>
                                <Award className="h-3.5 w-3.5" />
                                {asm.marks} / 100
                              </span>
                              <button
                                type="button"
                                onClick={() => setSelectedFeedbackAsm(asm)}
                                className="text-[10px] text-brand hover:underline font-bold mt-0.5 text-left inline-flex items-center gap-0.5 cursor-pointer"
                              >
                                View Feedback &rarr;
                              </button>
                            </div>
                          )
                        })()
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
                              as={asm.status === 'Graded' ? 'span' : 'label'}
                              variant="secondary"
                              className={`h-7 min-h-0 px-2.5 text-[11px] font-bold inline-flex items-center ${
                                asm.status === 'Graded' 
                                  ? 'opacity-40 cursor-not-allowed bg-[#e7ecef]/50 border-border text-text-muted pointer-events-none' 
                                  : 'cursor-pointer'
                              }`}
                            >
                              Update PDF
                              {asm.status !== 'Graded' && (
                                <input 
                                  type="file" 
                                  accept=".pdf" 
                                  className="hidden" 
                                  onChange={(e) => handleFileUpload(asm.id, e)}
                                />
                              )}
                            </Button>
                            <Button 
                              variant="secondary"
                              className={`h-7 min-h-0 px-2.5 text-[11px] font-bold ${
                                asm.status === 'Graded' 
                                  ? 'opacity-40 cursor-not-allowed bg-[#e7ecef]/50 border-border text-text-muted pointer-events-none' 
                                  : 'border-[#8B3A2A]/30 text-[#8B3A2A] hover:bg-[#8B3A2A]/10 hover:text-[#8B3A2A]'
                              }`}
                              onClick={asm.status === 'Graded' ? undefined : () => setDeleteConfirmId(asm.id)}
                              disabled={asm.status === 'Graded'}
                            >
                              Delete PDF
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Button 
                            as={asm.status === 'Graded' ? 'span' : 'label'}
                            variant="secondary"
                            className={`h-7 min-h-0 px-2.5 text-[11px] font-bold inline-flex items-center ${
                              asm.status === 'Graded' 
                                ? 'opacity-40 cursor-not-allowed bg-[#e7ecef]/50 border-border text-text-muted pointer-events-none' 
                                : 'cursor-pointer'
                            }`}
                          >
                            Upload PDF
                            {asm.status !== 'Graded' && (
                              <input 
                                type="file" 
                                accept=".pdf" 
                                className="hidden" 
                                onChange={(e) => handleFileUpload(asm.id, e)}
                              />
                            )}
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
                Cancel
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

      {/* Grade & Feedback Side Drawer */}
      {selectedFeedbackAsm && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop overlay */}
          <div 
            className="fixed inset-0 bg-brand/50 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => setSelectedFeedbackAsm(null)}
          />
          
          {/* Drawer content panel (slides in from right) */}
          <div className="relative z-10 w-full max-w-md bg-white h-screen shadow-2xl border-l border-border p-6 flex flex-col justify-between overflow-y-auto transform transition-transform duration-300 translate-x-0 animate-drawer-slide-in">
            <div>
              {/* Top Row: Close Action */}
              <div className="flex items-center justify-between border-b border-border pb-4 mb-4">
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-accent">Grade & Feedback Details</span>
                <button 
                  onClick={() => setSelectedFeedbackAsm(null)}
                  type="button" 
                  className="rounded-full p-1 text-text-muted hover:bg-brand-light hover:text-brand transition cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Assignment Title */}
              <h2 className="font-serif text-xl font-bold text-brand">{selectedFeedbackAsm.title}</h2>
              <p className="text-xs text-text-muted mt-1 mb-6">{selectedFeedbackAsm.courseCode} — {selectedFeedbackAsm.courseTitle}</p>

              {/* Score Display Panel */}
              {(() => {
                const scoreColor = getScoreColorInfo(selectedFeedbackAsm.marks)
                return (
                  <div className="flex items-center gap-3 bg-surface-muted p-4 rounded-md border border-border mb-6">
                    <Award className={`h-8 w-8 ${scoreColor.text}`} />
                    <div>
                      <p className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Obtained Score</p>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-brand">{selectedFeedbackAsm.marks} / 100</span>
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold border ${scoreColor.bg} ${scoreColor.text} ${scoreColor.border}`}>
                          {scoreColor.label}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })()}

              {/* Metadata details list */}
              <div className="space-y-3.5 border-t border-border pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-xs font-semibold text-text-muted">Status</span>
                  <span className="inline-flex px-2 py-0.5 rounded bg-[#486b5b]/10 text-[#486b5b] text-xs font-bold">
                    {selectedFeedbackAsm.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs font-semibold text-text-muted">Evaluated By</span>
                  <span className="font-bold text-text truncate max-w-[220px]">{selectedFeedbackAsm.createdBy || 'Course Faculty'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs font-semibold text-text-muted">Evaluation Date</span>
                  <span className="font-semibold text-text">{selectedFeedbackAsm.submittedAt || 'N/A'}</span>
                </div>
              </div>

              {/* Attachments / Submission Info */}
              {selectedFeedbackAsm.fileName && (
                <div className="border-t border-border pt-4 mt-4 text-sm">
                  <span className="block text-xs font-semibold text-text-muted mb-2">Submitted Attachment</span>
                  <div className="flex items-center justify-between bg-surface-muted/60 p-2.5 rounded border border-border">
                    <span className="text-xs font-semibold text-text truncate max-w-[200px]">{selectedFeedbackAsm.fileName}</span>
                    {selectedFeedbackAsm.content && (
                      <button
                        type="button"
                        onClick={() => handleDownload(selectedFeedbackAsm.fileName, selectedFeedbackAsm.content)}
                        className="text-xs text-brand hover:underline inline-flex items-center gap-1 cursor-pointer font-bold shrink-0"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Faculty Feedback Section */}
              <div className="border-t border-border pt-4 mt-4 text-sm">
                <span className="block text-xs font-semibold text-text-muted mb-2">Faculty Feedback</span>
                {selectedFeedbackAsm.feedback ? (
                  <div className="bg-brand-light/30 border border-brand/10 p-4 rounded-md text-text text-sm leading-relaxed whitespace-pre-wrap">
                    {selectedFeedbackAsm.feedback}
                  </div>
                ) : (
                  <p className="text-xs text-text-muted italic">No written comment provided.</p>
                )}
              </div>
            </div>

            {/* Bottom Row Close Button */}
            <div className="border-t border-border pt-4 mt-6">
              <Button 
                onClick={() => setSelectedFeedbackAsm(null)} 
                type="button" 
                variant="primary" 
                className="w-full"
              >
                Close Details
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
