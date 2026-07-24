import { useState, useEffect, useRef } from 'react'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { formControlClassName } from '../../../lib/formStyles.js'
import { FileText, Plus, Clock, Award, ChevronRight, X, Download, Sparkles, Trash2, Pencil, MoreVertical, Eye, Upload } from 'lucide-react'
import { FILE_LIMITS, FILE_TYPES, isBeforeToday, validateFile } from '../../../lib/validation.js'

const getYearForSemester = (term) => {
  const t = String(term || '').toUpperCase().trim();
  if (t === 'I' || t === 'II') return '1st Year';
  if (t === 'III' || t === 'IV') return '2nd Year';
  if (t === 'V' || t === 'VI') return '3rd Year';
  if (t === 'VII' || t === 'VIII') return '4th Year';
  return '';
}

export function FacultySubmissions() {
  const { db, createAssignment, gradeSubmission, refreshAssignments, uploadAssignmentQuestions, deleteAssignmentQuestions, deleteAssignment, updateAssignment, evaluateSubmission } = useUniversity()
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
  const [courseCode, setCourseCode] = useState('')
  const [section, setSection] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [questionFile, setQuestionFile] = useState(null)
  const [editingAssignment, setEditingAssignment] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [activeMenuId, setActiveMenuId] = useState(null)

  const getDueDateBadge = (dueDateStr) => {
    if (!dueDateStr) return null;
    try {
      const [year, month, day] = dueDateStr.split('-').map(Number);
      const dueDateObj = new Date(year, month - 1, day);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      dueDateObj.setHours(0, 0, 0, 0);
      const diffTime = dueDateObj.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 0) {
        return {
          label: 'Due Today',
          className: 'bg-rose-50 text-rose-600 border border-rose-100 px-2.5 py-0.5 rounded-full text-xs font-bold'
        };
      } else if (diffDays === 1) {
        return {
          label: 'Due Tomorrow',
          className: 'bg-amber-50 text-amber-600 border border-amber-200 px-2.5 py-0.5 rounded-full text-xs font-bold'
        };
      } else if (diffDays < 0) {
        return {
          label: 'Past Due',
          className: 'bg-surface-muted text-text-muted border border-border px-2.5 py-0.5 rounded-full text-xs font-semibold'
        };
      } else {
        const formattedDate = dueDateObj.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric'
        });
        return {
          label: `Due ${formattedDate}`,
          className: 'bg-brand-light text-brand border border-brand/20 px-2.5 py-0.5 rounded-full text-xs font-bold'
        };
      }
    } catch (e) {
      return {
        label: `Due ${dueDateStr}`,
        className: 'bg-brand-light text-brand border border-brand/20 px-2.5 py-0.5 rounded-full text-xs font-bold'
      };
    }
  };

  const getSubmissionsInfo = (asm) => {
    if (!asm) return { submitted: 0, total: 0 };
    const allSubs = (db.assignmentSubmissions || []).filter(s => s.assignmentId === asm.id)
    const enrolledRegNos = (db.courses || [])
      .filter(c => c.courseCode === asm.courseCode)
      .map(c => c.studentRegNo)
    const totalStudents = (db.students || []).filter(
      s => enrolledRegNos.includes(s.regNo) && s.section === asm.section
    ).length
    return {
      submitted: allSubs.length,
      total: totalStudents
    };
  };

  const readFileAsBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  }
  
  // Active review state
  const [selectedAssignment, setSelectedAssignment] = useState(null)
  const [gradingSubmission, setGradingSubmission] = useState(null) // submission currently being graded
  const [gradeMarks, setGradeMarks] = useState('')
  const [gradeFeedback, setGradeFeedback] = useState('')
  const [isEvaluating, setIsEvaluating] = useState(false)

  const handleAIEvaluate = async () => {
    if (!gradingSubmission) return
    setIsEvaluating(true)
    try {
      const result = await evaluateSubmission(gradingSubmission.id)
      if (result) {
        setGradeMarks(String(result.marks))
        setGradeFeedback(result.feedback)
        showToast('AI evaluation complete!', 'success')
      }
    } catch (err) {
      showToast(err.message || 'AI evaluation failed.', 'error')
    } finally {
      setIsEvaluating(false)
    }
  }

  // Filter and Pagination state
  const [filterSubject, setFilterSubject] = useState('All')
  const [currentPage, setCurrentPage] = useState(1)

  const [toast, setToast] = useState(null)

  const submissionsRef = useRef(null)

  useEffect(() => {
    if (selectedAssignment && submissionsRef.current) {
      submissionsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [selectedAssignment]);

  const showToast = (message, type) => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const validateQuestionPdf = (file) => validateFile(file, {
    label: 'Assignment questions PDF',
    required: true,
    extensions: FILE_TYPES.pdf,
    maxSizeBytes: FILE_LIMITS.assignmentPdf,
  })

  const handleQuestionFileChange = (event) => {
    const file = event.target.files[0]
    if (!file) {
      setQuestionFile(null)
      return
    }
    const fileError = validateQuestionPdf(file)
    if (fileError) {
      showToast(fileError, 'error')
      setQuestionFile(null)
      event.target.value = ''
      return
    }
    setQuestionFile(file)
  }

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
          setSection(firstSec.section_name)
        }
      }
    }
  }, [assignedCourses, courseCode, assignedSections])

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
    if (!courseCode) {
      showToast('Please select a course.', 'error')
      return
    }
    if (!section) {
      showToast('Please select a class & section.', 'error')
      return
    }
    if (!title.trim()) {
      showToast('Please enter an assignment title.', 'error')
      return
    }
    if (!dueDate) {
      showToast('Please select a due date.', 'error')
      return
    }
    if (isBeforeToday(dueDate)) {
      showToast('Assignment due date must be today or a future date.', 'error')
      return
    }
    if (!editingAssignment && !questionFile) {
      showToast('Please upload the assignment questions PDF.', 'error')
      return
    }
    if (questionFile) {
      const fileError = validateQuestionPdf(questionFile)
      if (fileError) {
        showToast(fileError, 'error')
        return
      }
    }

    try {
      let questionFileName = null
      let questionContent = null
      if (questionFile) {
        questionFileName = questionFile.name
        questionContent = await readFileAsBase64(questionFile)
      }

      if (editingAssignment) {
        await updateAssignment(editingAssignment.id, {
          title,
          courseCode,
          dueDate,
          section,
          questionFileName,
          questionContent
        })
        showToast('Assignment updated successfully!', 'success')
        setEditingAssignment(null)
      } else {
        await createAssignment({
          title,
          courseCode,
          dueDate,
          section,
          questionFileName,
          questionContent
        })
        showToast('Assignment created successfully!', 'success')
      }

      setTitle('')
      setDueDate('')
      setQuestionFile(null)
      const fileInput = document.getElementById('question-file-input')
      if (fileInput) fileInput.value = ''
      setIsModalOpen(false)
    } catch (err) {
      showToast(err.message || 'Failed to save assignment.', 'error')
    }
  }

  const handleQuestionFileUpload = async (id, event) => {
    const file = event.target.files[0]
    if (!file) return
    const fileError = validateQuestionPdf(file)
    if (fileError) {
      showToast(fileError, 'error')
      event.target.value = ''
      return
    }

    const assignment = db.assignments.find(a => String(a.id) === String(id))
    const isUpdate = assignment && assignment.questionFileName

    if (isUpdate) {
      if (!window.confirm(`Are you sure you want to update the questions for "${assignment.title}"? This will overwrite the existing file: ${assignment.questionFileName}`)) {
        event.target.value = ''
        return
      }
    }

    try {
      const base64Data = await readFileAsBase64(file)
      await uploadAssignmentQuestions(id, {
        questionFileName: file.name,
        questionContent: base64Data
      })
      event.target.value = ''
      showToast(`Successfully uploaded ${file.name}!`, 'success')
    } catch (err) {
      console.error('Failed to read file:', err)
      showToast(err.message || 'Failed to upload assignment questions.', 'error')
    }
  }

  const handleQuestionFileDelete = async (id) => {
    const assignment = db.assignments.find(a => String(a.id) === String(id))
    const fileName = assignment ? assignment.questionFileName : ''

    if (!window.confirm(`Are you sure you want to delete the question paper file "${fileName}"? This will permanently remove the questions for this assignment.`)) {
      return
    }

    try {
      await deleteAssignmentQuestions(id)
      showToast('Assignment questions deleted successfully!', 'success')
    } catch (err) {
      console.error('Failed to delete questions:', err)
      showToast(err.message || 'Failed to delete assignment questions.', 'error')
    }
  }

  const handleAssignmentDelete = async (id) => {
    const assignment = db.assignments.find(a => String(a.id) === String(id))
    const title = assignment ? assignment.title : ''

    if (!window.confirm(`Are you sure you want to permanently delete the assignment "${title}"? All student submissions and grades for this assignment will also be permanently deleted. This action cannot be undone.`)) {
      return
    }

    try {
      await deleteAssignment(id)
      if (selectedAssignment?.id === id) {
        setSelectedAssignment(null)
        setGradingSubmission(null)
      }
      showToast('Assignment deleted successfully!', 'success')
    } catch (err) {
      console.error('Failed to delete assignment:', err)
      showToast(err.message || 'Failed to delete assignment.', 'error')
    }
  }

  const startEditAssignment = (asm) => {
    setTitle(asm.title)
    setCourseCode(asm.courseCode)
    setDueDate(asm.dueDate)
    setSection(asm.section)
    setQuestionFile(null)
    setEditingAssignment(asm)
    setIsModalOpen(true)
    const fileInput = document.getElementById('question-file-input')
    if (fileInput) fileInput.value = ''
  }

  const handleCancelEdit = () => {
    setTitle('')
    setDueDate('')
    setQuestionFile(null)
    setEditingAssignment(null)
    setIsModalOpen(false)
    const fileInput = document.getElementById('question-file-input')
    if (fileInput) fileInput.value = ''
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
    if (!gradeFeedback.trim()) {
      showToast('Feedback is required before publishing a grade.', 'error')
      return
    }

    try {
      await gradeSubmission({
        submissionId: gradingSubmission.id,
        status: 'Graded',
        marks: numericMarks,
        feedback: gradeFeedback.trim()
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
        actions={
          <Button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 font-bold"
          >
            <Plus className="h-4 w-4" />
            <span>Create Assignment</span>
          </Button>
        }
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

      {/* Create/Edit Assignment Modal Overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm transition-opacity duration-300">
          <div className="w-full max-w-md transform overflow-hidden rounded-lg bg-white p-6 shadow-2xl transition-all duration-300 scale-100 border border-border">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <h3 className="text-base font-bold text-brand flex items-center gap-1.5">
                {editingAssignment ? <Pencil className="h-4.5 w-4.5" /> : <Plus className="h-4.5 w-4.5" />}
                {editingAssignment ? 'Edit Assignment' : 'Create Assignment'}
              </h3>
              <button 
                onClick={handleCancelEdit}
                className="text-text-muted hover:text-brand transition p-1 rounded-full hover:bg-surface-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand">
                  Course <span className="text-red-500">*</span>
                </label>
                <select
                  className={formControlClassName}
                  value={courseCode}
                  onChange={(e) => {
                    const code = e.target.value
                    setCourseCode(code)
                    const selectedCourseObj = assignedCourses.find(c => c.course_code === code)
                    const firstSec = selectedCourseObj ? assignedSections.find(s => s.course_id === selectedCourseObj.id) : null
                    if (firstSec) {
                      setSection(firstSec.section_name)
                    }
                  }}
                >
                  {assignedCourses.length === 0 ? (
                    <option value="">No courses assigned</option>
                  ) : (
                    assignedCourses.map(course => (
                      <option key={course.id} value={course.course_code}>
                        {course.course_code}: {course.title}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand">
                  Class & Section <span className="text-red-500">*</span>
                </label>
                <select
                  className={formControlClassName}
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                >
                  {sectionsForSelectedCourse.length === 0 ? (
                    <option value="">No sections available</option>
                  ) : (
                    sectionsForSelectedCourse.map(sec => {
                      const sem = (db.semesterRecords || []).find(s => s.id === sec.semester_id)
                      const yearStr = getYearForSemester(sem?.term)
                      return (
                        <option key={sec.id} value={sec.section_name}>
                          {yearStr ? `${yearStr} ` : ''}Sem {sem?.term || ''} - Sec {sec.section_name}
                        </option>
                      )
                    })
                  )}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand">
                  Assignment Title <span className="text-red-500">*</span>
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
                  Due Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  className={formControlClassName}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand">
                  Assignment Questions (PDF) {!editingAssignment && <span className="text-red-500">*</span>}
                </label>
                <input
                  id="question-file-input"
                  type="file"
                  accept=".pdf"
                  className={formControlClassName}
                  onChange={handleQuestionFileChange}
                />
                {editingAssignment && editingAssignment.questionFileName && (
                  <p className="mt-1 text-xs text-brand font-medium">
                    Current file: <span className="italic">{editingAssignment.questionFileName}</span>
                  </p>
                )}
              </div>

              <div className="flex gap-2 pt-2 border-t border-border">
                <Button type="submit" className="flex-1">
                  {editingAssignment ? 'Update Assignment' : 'Publish Assignment'}
                </Button>
                <Button type="button" variant="secondary" onClick={handleCancelEdit}>
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main content area */}
      <div className="space-y-6">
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

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-visible">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-y border-border bg-surface-muted text-xs uppercase tracking-wide text-brand">
                  <th className="px-4 py-3 font-bold">Assignment</th>
                  <th className="px-4 py-3 font-bold">Course / Section</th>
                  <th className="px-4 py-3 font-bold">Due Date</th>
                  <th className="px-4 py-3 font-bold">Submissions</th>
                  <th className="px-4 py-3 font-bold">Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedAssignments.length > 0 ? (
                  paginatedAssignments.map((asm) => {
                    const badge = getDueDateBadge(asm.dueDate)
                    const info = getSubmissionsInfo(asm)
                    const isComplete = info.total > 0 && info.submitted === info.total
                    return (
                      <tr 
                        key={asm.id} 
                        className={`border-b border-border hover:bg-brand-light transition ${
                          selectedAssignment?.id === asm.id ? 'bg-brand-light/70' : ''
                        }`}
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col">
                            <span className="font-bold text-brand text-sm">{asm.title}</span>
                            {asm.questionFileName && (
                              <span className="text-[11px] text-accent font-medium flex items-center gap-1 mt-0.5">
                                <FileText className="h-3.5 w-3.5 shrink-0 text-brand" />
                                {asm.questionFileName}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-text font-medium">
                          <div className="flex flex-col">
                            <span className="font-bold text-brand">{asm.courseCode}</span>
                            <span className="text-[11px] text-text-muted mt-0.5">
                              {getYearForSemester(asm.semesterTerm)} • Sem {asm.semesterTerm} • Sec {asm.section}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          {badge ? (
                            <span className={badge.className}>{badge.label}</span>
                          ) : (
                            <span className="text-xs text-text-muted">{asm.dueDate}</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                            isComplete
                              ? 'bg-[#486b5b]/10 text-[#486b5b] border-[#486b5b]/20'
                              : 'bg-brand/10 text-brand border-brand/20'
                          }`}>
                            {info.submitted} / {info.total} Submitted
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="relative inline-block text-left">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenuId(activeMenuId === asm.id ? null : asm.id);
                              }}
                              className="p-1.5 rounded-full hover:bg-surface-muted text-brand hover:text-accent transition-colors focus:outline-none"
                              title="Actions"
                            >
                              <MoreVertical className="h-5 w-5" />
                            </button>

                            {/* Hidden file input for uploading questions for this specific assignment */}
                            <input 
                              id={`file-upload-input-${asm.id}`}
                              type="file" 
                              accept=".pdf" 
                              className="hidden" 
                              onChange={(e) => handleQuestionFileUpload(asm.id, e)}
                            />

                            {activeMenuId === asm.id && (
                              <>
                                {/* Backdrop for click outside */}
                                <div 
                                  className="fixed inset-0 z-30" 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveMenuId(null);
                                  }}
                                />
                                <div className="absolute right-0 mt-1 w-52 rounded-md bg-white border border-border shadow-xl focus:outline-none z-40 py-1.5">
                                  <button
                                    onClick={() => {
                                      setActiveMenuId(null);
                                      setSelectedAssignment(asm);
                                      setGradingSubmission(null);
                                    }}
                                    className="flex w-full items-center gap-2 px-3 py-2 text-xs font-bold text-brand hover:bg-brand-light hover:text-accent transition text-left"
                                  >
                                    <Eye className="h-3.5 w-3.5 text-brand" />
                                    View Submissions
                                  </button>
                                  
                                  <button
                                    onClick={() => {
                                      setActiveMenuId(null);
                                      startEditAssignment(asm);
                                    }}
                                    className="flex w-full items-center gap-2 px-3 py-2 text-xs font-bold text-brand hover:bg-brand-light hover:text-accent transition text-left"
                                  >
                                    <Pencil className="h-3.5 w-3.5 text-brand" />
                                    Edit Details
                                  </button>

                                  {asm.questionFileName ? (
                                    <>
                                      <button
                                        onClick={() => {
                                          setActiveMenuId(null);
                                          handleDownload(asm.questionFileName, asm.questionContent);
                                        }}
                                        className="flex w-full items-center gap-2 px-3 py-2 text-xs font-bold text-brand hover:bg-brand-light hover:text-accent transition text-left"
                                      >
                                        <Download className="h-3.5 w-3.5 text-brand" />
                                        Download PDF
                                      </button>
                                      <button
                                        onClick={() => {
                                          setActiveMenuId(null);
                                          document.getElementById(`file-upload-input-${asm.id}`).click();
                                        }}
                                        className="flex w-full items-center gap-2 px-3 py-2 text-xs font-bold text-brand hover:bg-brand-light hover:text-accent transition text-left"
                                      >
                                        <Upload className="h-3.5 w-3.5 text-brand" />
                                        Update PDF
                                      </button>
                                      <button
                                        onClick={() => {
                                          setActiveMenuId(null);
                                          handleQuestionFileDelete(asm.id);
                                        }}
                                        className="flex w-full items-center gap-2 px-3 py-2 text-xs font-bold text-[#8B3A2A] hover:bg-[#8B3A2A]/10 transition text-left"
                                      >
                                        <Trash2 className="h-3.5 w-3.5 text-[#8B3A2A]" />
                                        Delete PDF
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        setActiveMenuId(null);
                                        document.getElementById(`file-upload-input-${asm.id}`).click();
                                      }}
                                      className="flex w-full items-center gap-2 px-3 py-2 text-xs font-bold text-brand hover:bg-brand-light hover:text-accent transition text-left"
                                    >
                                      <Upload className="h-3.5 w-3.5 text-brand" />
                                      Upload PDF
                                    </button>
                                  )}

                                  <div className="my-1 border-t border-border" />

                                  <button
                                    onClick={() => {
                                      setActiveMenuId(null);
                                      handleAssignmentDelete(asm.id);
                                    }}
                                    className="flex w-full items-center gap-2 px-3 py-2 text-xs font-bold text-[#8B3A2A] hover:bg-[#8B3A2A]/10 transition text-left"
                                  >
                                    <Trash2 className="h-3.5 w-3.5 text-[#8B3A2A]" />
                                    Delete Assignment
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-text-muted font-medium">
                      No assignments assigned yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards View */}
          <div className="md:hidden space-y-4">
            {paginatedAssignments.length > 0 ? (
              paginatedAssignments.map((asm) => {
                const badge = getDueDateBadge(asm.dueDate)
                const info = getSubmissionsInfo(asm)
                const isComplete = info.total > 0 && info.submitted === info.total
                return (
                  <div 
                    key={asm.id}
                    className={`p-4 rounded-lg border border-border bg-white space-y-3 relative transition hover:shadow-md ${
                      selectedAssignment?.id === asm.id ? 'border-brand ring-1 ring-brand/30' : ''
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="space-y-1 pr-6">
                        <h4 className="font-bold text-brand text-sm">{asm.title}</h4>
                        <p className="text-xs text-text-muted">
                          {asm.courseCode} • Sem {asm.semesterTerm} • Sec {asm.section}
                        </p>
                      </div>
                      
                      {/* Three-dot menu for mobile */}
                      <div className="absolute top-3 right-3">
                        <div className="relative">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMenuId(activeMenuId === asm.id ? null : asm.id);
                            }}
                            className="p-1.5 rounded-full hover:bg-surface-muted text-brand hover:text-accent transition-colors focus:outline-none"
                          >
                            <MoreVertical className="h-5 w-5" />
                          </button>

                          {/* Hidden file input */}
                          <input 
                            id={`mobile-file-upload-input-${asm.id}`}
                            type="file" 
                            accept=".pdf" 
                            className="hidden" 
                            onChange={(e) => handleQuestionFileUpload(asm.id, e)}
                          />

                          {activeMenuId === asm.id && (
                            <>
                              <div 
                                className="fixed inset-0 z-30" 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId(null);
                                }}
                              />
                              <div className="absolute right-0 mt-1 w-52 rounded-md bg-white border border-border shadow-xl focus:outline-none z-40 py-1.5">
                                <button
                                  onClick={() => {
                                    setActiveMenuId(null);
                                    setSelectedAssignment(asm);
                                    setGradingSubmission(null);
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-xs font-bold text-brand hover:bg-brand-light hover:text-accent transition text-left"
                                >
                                  <Eye className="h-3.5 w-3.5 text-brand" />
                                  View Submissions
                                </button>
                                
                                <button
                                  onClick={() => {
                                    setActiveMenuId(null);
                                    startEditAssignment(asm);
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-xs font-bold text-brand hover:bg-brand-light hover:text-accent transition text-left"
                                >
                                  <Pencil className="h-3.5 w-3.5 text-brand" />
                                  Edit Details
                                </button>

                                {asm.questionFileName ? (
                                  <>
                                    <button
                                      onClick={() => {
                                        setActiveMenuId(null);
                                        handleDownload(asm.questionFileName, asm.questionContent);
                                      }}
                                      className="flex w-full items-center gap-2 px-3 py-2 text-xs font-bold text-brand hover:bg-brand-light hover:text-accent transition text-left"
                                    >
                                      <Download className="h-3.5 w-3.5 text-brand" />
                                      Download PDF
                                    </button>
                                    <button
                                      onClick={() => {
                                        setActiveMenuId(null);
                                        document.getElementById(`mobile-file-upload-input-${asm.id}`).click();
                                      }}
                                      className="flex w-full items-center gap-2 px-3 py-2 text-xs font-bold text-brand hover:bg-brand-light hover:text-accent transition text-left"
                                    >
                                      <Upload className="h-3.5 w-3.5 text-brand" />
                                      Update PDF
                                    </button>
                                    <button
                                      onClick={() => {
                                        setActiveMenuId(null);
                                        handleQuestionFileDelete(asm.id);
                                      }}
                                      className="flex w-full items-center gap-2 px-3 py-2 text-xs font-bold text-[#8B3A2A] hover:bg-[#8B3A2A]/10 transition text-left"
                                    >
                                      <Trash2 className="h-3.5 w-3.5 text-[#8B3A2A]" />
                                      Delete PDF
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    onClick={() => {
                                      setActiveMenuId(null);
                                      document.getElementById(`mobile-file-upload-input-${asm.id}`).click();
                                    }}
                                    className="flex w-full items-center gap-2 px-3 py-2 text-xs font-bold text-brand hover:bg-brand-light hover:text-accent transition text-left"
                                  >
                                    <Upload className="h-3.5 w-3.5 text-brand" />
                                    Upload PDF
                                  </button>
                                )}

                                <div className="my-1 border-t border-border" />

                                <button
                                  onClick={() => {
                                    setActiveMenuId(null);
                                    handleAssignmentDelete(asm.id);
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-xs font-bold text-[#8B3A2A] hover:bg-[#8B3A2A]/10 transition text-left"
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-[#8B3A2A]" />
                                  Delete Assignment
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {asm.questionFileName && (
                      <div className="text-[11px] text-accent font-medium flex items-center gap-1.5 bg-brand-light/40 p-2 rounded border border-border/50">
                        <FileText className="h-3.5 w-3.5 text-brand shrink-0" />
                        <span className="truncate">{asm.questionFileName}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 items-center justify-between pt-1">
                      <div>
                        {badge ? (
                          <span className={badge.className}>{badge.label}</span>
                        ) : (
                          <span className="text-xs text-text-muted">{asm.dueDate}</span>
                        )}
                      </div>
                      <div>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          isComplete
                            ? 'bg-[#486b5b]/10 text-[#486b5b] border-[#486b5b]/20'
                            : 'bg-brand/10 text-brand border-brand/20'
                        }`}>
                          {info.submitted} / {info.total} Submitted
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="py-8 text-center text-text-muted font-medium bg-surface-muted/50 rounded border border-dashed border-border">
                No assignments assigned yet.
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-between border-t border-border pt-4 gap-4">
              <span className="text-xs text-text-muted font-medium order-2 sm:order-1">
                Showing {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredAssignments.length)} of {filteredAssignments.length} assignments
              </span>
              <div className="flex items-center gap-1.5 order-1 sm:order-2">
                <Button
                  variant="secondary"
                  className="!min-h-8 h-8 px-2.5 text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <Button
                    key={page}
                    variant={page === currentPage ? 'primary' : 'secondary'}
                    className="!min-h-8 h-8 w-8 p-0 text-xs font-bold flex items-center justify-center"
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </Button>
                ))}

                <Button
                  variant="secondary"
                  className="!min-h-8 h-8 px-2.5 text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed"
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
            <div ref={submissionsRef} className="scroll-mt-6">
              <Card>
              <div className="flex items-center justify-between border-b border-border pb-2 mb-4">
                <h3 className="text-base font-bold text-brand flex items-center gap-1.5">
                  <Award className="h-4.5 w-4.5" />
                  Submissions: {selectedAssignment.title} ({selectedAssignment.courseCode} - {getYearForSemester(selectedAssignment.semesterTerm) ? `${getYearForSemester(selectedAssignment.semesterTerm)} ` : ''}Sem {selectedAssignment.semesterTerm} - Sec {selectedAssignment.section})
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
                      {gradingSubmission?.content && (
                        <Button 
                          type="button" 
                          variant="secondary" 
                          onClick={handleAIEvaluate}
                          disabled={isEvaluating}
                          className="border-accent/40 text-accent hover:bg-accent/10 flex items-center gap-1.5 font-bold"
                        >
                          <Sparkles className={`h-4 w-4 ${isEvaluating ? 'animate-spin' : ''}`} />
                          {isEvaluating ? 'Evaluating...' : 'AI Evaluate'}
                        </Button>
                      )}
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
            </div>
          )}
        </div>
      </>
    )
  }
