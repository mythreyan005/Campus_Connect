import { createContext, useCallback, useContext, useEffect, useMemo, useState, useRef } from 'react'
import { useAuth } from '../hooks/useAuth.js'

export const UniversityContext = createContext(null)

const OPERATIONS_API = 'http://localhost:8082/api/operations'

const emptySnapshot = {
  departments: [],
  semesters: [],
  grades: [],
  faculty: [],
  courses: [],
  sections: [],
  timetable: [],
  students: [],
  courseEnrollments: [],
  assignments: [],
  assignmentSubmissions: [],
  attendanceLogs: [],
  examMaterials: [],
  calendarEvents: [],
}

function sameText(a, b) {
  return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()
}

function dateOnly(value) {
  if (!value) return ''
  return String(value).split('T')[0]
}

function toNumber(value, fallback = 0) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function normalizeSnapshot(snapshot = emptySnapshot) {
  const departments = (snapshot.departments || []).map((item) => ({
    id: item.id,
    code: item.code,
    name: item.name,
    established_year: item.establishedYear,
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  }))

  const semesters = (snapshot.semesters || []).map((item) => ({
    id: item.id,
    academic_year: item.academicYear,
    term: item.term,
    status: item.status,
    created_at: item.createdAt,
  }))

  const grades = (snapshot.grades || []).map((item) => ({
    id: item.id,
    letter: item.letter,
    grade_point: toNumber(item.gradePoint),
    min_marks: item.minMarks,
  }))

  const faculty = (snapshot.faculty || []).map((item) => ({
    id: item.id,
    employee_id: item.employeeId,
    name: item.name,
    email: item.email,
    phone: item.phone,
    designation: item.designation,
    department_id: item.departmentId,
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  }))

  const courses = (snapshot.courses || []).map((item) => ({
    id: item.id,
    course_code: item.courseCode,
    title: item.title,
    credits: item.credits,
    department_id: item.departmentId,
    semester: item.semester,
  }))

  const sections = (snapshot.sections || []).map((item) => ({
    id: item.id,
    section_name: item.sectionName,
    semester_id: item.semesterId,
    course_id: item.courseId,
    faculty_id: item.facultyId,
  }))

  const timetable = (snapshot.timetable || []).map((item) => ({
    id: item.id,
    section_id: item.sectionId,
    day_of_week: item.dayOfWeek,
    time_slot: item.timeSlot,
    classroom: item.classroom,
  }))

  const students = (snapshot.students || []).map((item) => ({
    id: item.id,
    reg_no: item.regNo,
    name: item.name,
    email: item.email,
    phone: item.phone,
    address: item.address,
    department_id: item.departmentId,
    semester_id: item.semesterId,
    section_id: item.sectionId,
    cgpa: toNumber(item.cgpa),
    profilePhoto: item.profilePhoto,
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  }))

  const enrollments = (snapshot.courseEnrollments || []).map((item) => ({
    id: item.id,
    student_id: item.studentId,
    section_id: item.sectionId,
    cia1: item.cia1,
    cia2: item.cia2,
    assignment: item.assignment,
    end_term: item.endTerm,
    total: item.total,
    grade_id: item.gradeId,
    progress: item.progress,
    enrolled_at: item.enrolledAt,
  }))

  const assignments = (snapshot.assignments || []).map((item) => ({
    id: item.id,
    title: item.title,
    section_id: item.sectionId,
    due_date: dateOnly(item.dueDate),
    created_by_faculty_id: item.createdByFacultyId,
    created_at: item.createdAt,
    updated_at: item.updatedAt,
    question_file_name: item.questionFileName,
    question_content: item.questionContent,
  }))

  const submissions = (snapshot.assignmentSubmissions || []).map((item) => ({
    id: item.id,
    assignment_id: item.assignmentId,
    student_id: item.studentId,
    file_name: item.fileName,
    submitted_at: item.submittedAt,
    status: item.status,
    marks: item.marks,
    feedback: item.feedback,
    content: item.content,
    updated_at: item.updatedAt,
  }))

  const attendanceLogs = (snapshot.attendanceLogs || []).map((item) => ({
    id: item.id,
    student_id: item.studentId,
    section_id: item.sectionId,
    log_date: item.logDate,
    time_slot: item.timeSlot,
    status: item.status,
    marked_by_faculty_id: item.markedByFacultyId,
  }))

  const reports = (snapshot.reports || []).map((item) => ({
    id: item.id,
    reportId: item.reportId,
    facultyId: item.facultyId,
    facultyName: item.facultyName,
    department: item.department,
    category: item.category,
    title: item.title,
    description: item.description,
    location: item.location,
    priority: item.priority,
    requestedAction: item.requestedAction,
    attachmentUrl: item.attachmentUrl,
    status: item.status,
    adminResponse: item.adminResponse,
    resolutionNotes: item.resolutionNotes,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    resolvedAt: item.resolvedAt,
    statusHistory: item.statusHistory || [],
  }))

  const raw = {
    departments,
    semesters,
    grades,
    faculty,
    students,
    courses,
    sections,
    timetable,
    course_enrollments: enrollments,
    assignments,
    assignment_submissions: submissions,
    attendance_logs: attendanceLogs,
    exam_materials: snapshot.examMaterials || [],
    reports,
  }

  const virtualStudents = students.map((student) => {
    const dept = departments.find((item) => item.id === student.department_id)
    const sem = semesters.find((item) => item.id === student.semester_id)
    const sec = sections.find((item) => item.id === student.section_id)
    return {
      regNo: student.reg_no,
      name: student.name,
      email: student.email,
      phone: student.phone,
      address: student.address,
      department: dept?.name || '',
      semester: sem?.term || '',
      section: sec?.section_name || '',
      cgpa: student.cgpa,
      profilePhoto: student.profilePhoto,
    }
  })

  const virtualCourses = enrollments.map((enrollment) => {
    const student = students.find((item) => item.id === enrollment.student_id)
    const section = sections.find((item) => item.id === enrollment.section_id)
    const course = courses.find((item) => item.id === section?.course_id)
    const grade = grades.find((item) => item.id === enrollment.grade_id)
    return {
      studentRegNo: student?.reg_no || '',
      courseCode: course?.course_code || '',
      courseTitle: course?.title || '',
      credits: course?.credits || 0,
      cia1: enrollment.cia1,
      cia2: enrollment.cia2,
      assignment: enrollment.assignment,
      endTerm: enrollment.end_term,
      total: enrollment.total,
      grade: grade?.letter || 'F',
      progress: enrollment.progress,
      internalMarks: toNumber(enrollment.cia1) + toNumber(enrollment.cia2) + toNumber(enrollment.assignment),
    }
  })

  const virtualLogs = attendanceLogs.map((log) => {
    const student = students.find((item) => item.id === log.student_id)
    const section = sections.find((item) => item.id === log.section_id)
    const course = courses.find((item) => item.id === section?.course_id)
    const marker = faculty.find((item) => item.id === log.marked_by_faculty_id)
    return {
      id: log.id,
      studentRegNo: student?.reg_no || '',
      courseCode: course?.course_code || '',
      date: log.log_date,
      timeSlot: log.time_slot,
      status: log.status,
      markedBy: marker?.email || '',
    }
  })

  const studentAttendanceList = snapshot.studentAttendance || []

  const virtualAttendance = enrollments.map((enrollment) => {
    const student = students.find((item) => item.id === enrollment.student_id)
    const section = sections.find((item) => item.id === enrollment.section_id)
    const course = courses.find((item) => item.id === section?.course_id)

    // Check if we have student attendance in MongoDB student_attendance document
    const studentRecord = studentAttendanceList.find(a => a.studentId === student?.reg_no)
    const courseAttendance = studentRecord?.courses?.find(c => c.courseCode === course?.course_code)

    if (courseAttendance) {
      return {
        studentRegNo: student?.reg_no || '',
        courseCode: course?.course_code || '',
        held: courseAttendance.held,
        present: courseAttendance.present,
        percentage: courseAttendance.percentage,
      }
    }

    const courseLogs = attendanceLogs.filter(
      (log) => log.student_id === enrollment.student_id && log.section_id === enrollment.section_id,
    )
    const present = courseLogs.filter((log) => log.status === 'P').length
    return {
      studentRegNo: student?.reg_no || '',
      courseCode: course?.course_code || '',
      held: courseLogs.length,
      present,
      percentage: courseLogs.length > 0 ? (present / courseLogs.length) * 100 : 0,
    }
  })

  const virtualAssignments = assignments.map((assignment) => {
    const section = sections.find((item) => item.id === assignment.section_id)
    const course = courses.find((item) => item.id === section?.course_id)
    const owner = faculty.find((item) => item.id === assignment.created_by_faculty_id)
    const semester = section ? semesters.find((item) => item.id === section.semester_id) : null
    return {
      id: String(assignment.id),
      title: assignment.title,
      courseCode: course?.course_code || '',
      dueDate: assignment.due_date,
      section: section?.section_name || '',
      createdBy: owner?.email || '',
      questionFileName: assignment.question_file_name,
      questionContent: assignment.question_content,
      semesterTerm: semester?.term || '',
      semesterYear: semester?.academic_year || '',
    }
  })

  const virtualSubmissions = submissions.map((submission) => {
    const student = students.find((item) => item.id === submission.student_id)
    return {
      id: String(submission.id),
      assignmentId: String(submission.assignment_id),
      studentRegNo: student?.reg_no || '',
      fileName: submission.file_name,
      submittedAt: submission.submitted_at,
      status: submission.status,
      marks: submission.marks,
      feedback: submission.feedback,
      content: submission.content,
    }
  })

  const calendarEvents = (snapshot.calendarEvents || []).map((item) => ({
    id: item.id,
    title: item.title,
    label: item.title,
    description: item.description,
    date: dateOnly(item.date),
    type: item.type,
  }))

  return {
    ...raw,
    students: virtualStudents,
    studentRecords: students,
    courses: virtualCourses,
    courseCatalog: courses,
    departmentRecords: departments,
    semesterRecords: semesters,
    sectionRecords: sections,
    facultyRecords: faculty,
    enrollmentRecords: enrollments,
    timetableRecords: timetable,
    gradeRecords: grades,
    assignmentRecords: assignments,
    submissionRecords: submissions,
    attendanceLogs: virtualLogs,
    attendance: virtualAttendance,
    assignments: virtualAssignments,
    assignmentSubmissions: virtualSubmissions,
    examMaterials: snapshot.examMaterials || [],
    calendarEvents: calendarEvents,
    reports: reports,
    user_credentials: [],
  }
}

export function UniversityProvider({ children }) {
  const auth = useAuth()
  const authRef = useRef(auth)
  authRef.current = auth

  const token = auth?.token || null
  const role = auth?.role || null
  const [snapshot, setSnapshot] = useState(emptySnapshot)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const lastFetchedKey = useRef(null)

  const authHeaders = useMemo(() => (
    token ? { Authorization: `Bearer ${token}` } : {}
  ), [token])

  const request = useCallback(async (path, options = {}) => {
    if (!token) {
      throw new Error('Please sign in before accessing campus data.')
    }
    const response = await fetch(`${OPERATIONS_API}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...authHeaders,
        ...(options.headers || {}),
      },
    })
    if (!response.ok) {
      const message = await response.json().then((data) => data.message).catch(() => 'Operations API request failed.')
      throw new Error(message)
    }
    return response.status === 204 ? null : response.json()
  }, [authHeaders, token])

  const loadSnapshot = useCallback(async () => {
    if (!token) {
      setSnapshot(emptySnapshot)
      return
    }
    setLoading(true)
    setError('')
    try {
      const snapshotPath = role === 'student' ? '/student/snapshot' : '/snapshot'
      const data = await request(snapshotPath)
      setSnapshot({ ...emptySnapshot, ...data })

      // Sync backend student photo to Auth context locally
      if (role === 'student' && data.students && data.students.length > 0) {
        const student = data.students[0]
        const currentPhoto = student?.profilePhoto || null
        const authPhoto = authRef.current?.user?.profile?.photo || null
        if (student && currentPhoto !== authPhoto) {
          authRef.current?.updateProfile({
            profile: {
              photo: currentPhoto
            }
          })
        }
      }
    } catch (err) {
      setSnapshot(emptySnapshot)
      setError(err.message || 'Unable to load operations data.')
    } finally {
      setLoading(false)
    }
  }, [request, role, token])

  useEffect(() => {
    if (!token) {
      setSnapshot(emptySnapshot)
      lastFetchedKey.current = null
      return
    }
    const fetchKey = `${token}-${role}`
    if (lastFetchedKey.current !== fetchKey) {
      lastFetchedKey.current = fetchKey
      loadSnapshot()
    }
  }, [loadSnapshot, role, token])

  const db = useMemo(() => normalizeSnapshot(snapshot), [snapshot])

  const mutateAndRefresh = useCallback(async (path, body, options = {}) => {
    const result = await request(path, {
      method: options.method || 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    await loadSnapshot()
    return result
  }, [loadSnapshot, request])

  const updateMarks = useCallback((studentRegNo, courseCode, component, marks) => mutateAndRefresh('/faculty/marks', {
    studentRegNo,
    courseCode,
    component: component === 'endTerm' ? 'end_term' : component,
    marks: Number(marks),
  }).catch((err) => setError(err.message)), [mutateAndRefresh])

  const submitDailyAttendance = useCallback((roster, courseCode, date, timeSlot) => mutateAndRefresh('/faculty/attendance', {
    courseCode,
    date,
    timeSlot,
    roster,
  }).catch((err) => setError(err.message)), [mutateAndRefresh])

  const createAssignment = useCallback(async ({ title, courseCode, dueDate, section, questionFileName, questionContent }) => {
    try {
      return await mutateAndRefresh('/faculty/assignments', {
        title,
        courseCode,
        dueDate,
        section,
        questionFileName,
        questionContent,
      })
    } catch (err) {
      setError(err.message)
      throw err
    }
  }, [mutateAndRefresh])

  const uploadAssignmentQuestions = useCallback(async (assignmentId, { questionFileName, questionContent }) => {
    try {
      return await mutateAndRefresh(`/faculty/assignments/${assignmentId}/questions`, {
        questionFileName,
        questionContent,
      })
    } catch (err) {
      setError(err.message)
      throw err
    }
  }, [mutateAndRefresh])

  const deleteAssignmentQuestions = useCallback(async (assignmentId) => {
    try {
      return await mutateAndRefresh(`/faculty/assignments/${assignmentId}/questions`, undefined, {
        method: 'DELETE'
      })
    } catch (err) {
      setError(err.message)
      throw err
    }
  }, [mutateAndRefresh])

  const deleteAssignment = useCallback(async (assignmentId) => {
    try {
      return await mutateAndRefresh(`/faculty/assignments/${assignmentId}`, undefined, {
        method: 'DELETE'
      })
    } catch (err) {
      setError(err.message)
      throw err
    }
  }, [mutateAndRefresh])

  const updateAssignment = useCallback(async (assignmentId, { title, courseCode, dueDate, section, questionFileName, questionContent }) => {
    try {
      return await mutateAndRefresh(`/faculty/assignments/${assignmentId}`, {
        title,
        courseCode,
        dueDate,
        section,
        questionFileName,
        questionContent,
      }, { method: 'PUT' })
    } catch (err) {
      setError(err.message)
      throw err
    }
  }, [mutateAndRefresh])

  const refreshAssignments = useCallback(() => loadSnapshot(), [loadSnapshot])

  const submitAssignment = useCallback(async ({ assignmentId, fileName, content }) => {
    try {
      return await mutateAndRefresh('/student/assignments/submit', {
        assignmentId: String(assignmentId),
        fileName,
        content,
      })
    } catch (err) {
      setError(err.message)
      throw err
    }
  }, [mutateAndRefresh])

  const gradeSubmission = useCallback(async ({ submissionId, marks, feedback }) => {
    try {
      return await mutateAndRefresh('/faculty/assignments/grade', {
        submissionId: String(submissionId),
        marks: Number(marks),
        feedback,
      })
    } catch (err) {
      setError(err.message)
      throw err
    }
  }, [mutateAndRefresh])

  const evaluateSubmission = useCallback(async (submissionId) => {
    try {
      return await request(`/faculty/assignments/submissions/${submissionId}/evaluate`, {
        method: 'POST'
      })
    } catch (err) {
      setError(err.message)
      throw err
    }
  }, [request])

  const updateProfile = useCallback((lookupKey, profileUpdates) => mutateAndRefresh('/student/profile', {
    phone: profileUpdates.phone,
    address: profileUpdates.address,
    profilePhoto: profileUpdates.profilePhoto,
  }, { method: 'PUT' }).catch((err) => setError(err.message)), [mutateAndRefresh])

  const addStudent = useCallback((studentData) => mutateAndRefresh('/admin/students', {
    name: studentData.name,
    email: studentData.email,
    password: studentData.password || 'student123',
    phone: studentData.phone,
    address: studentData.address,
    department: studentData.department,
    semester: studentData.semester,
    section: studentData.section,
  }).catch((err) => setError(err.message)), [mutateAndRefresh])

  const deleteStudent = useCallback((emailOrRegNo) => {
    const student = db.studentRecords.find(
      (item) => sameText(item.email, emailOrRegNo) || sameText(item.reg_no, emailOrRegNo),
    )
    if (!student) return Promise.resolve()
    return request(`/admin/students/${student.reg_no}`, { method: 'DELETE' })
      .then(loadSnapshot)
      .catch((err) => setError(err.message))
  }, [db.studentRecords, loadSnapshot, request])

  const addFacultyMember = useCallback((facultyData) => mutateAndRefresh('/admin/faculty', {
    employeeId: facultyData.employee_id,
    name: facultyData.name,
    email: facultyData.email,
    phone: facultyData.phone,
    designation: facultyData.designation,
    departmentId: Number(facultyData.department_id),
  }).catch((err) => setError(err.message)), [mutateAndRefresh])

  const deleteFacultyMember = useCallback((id) => request(`/admin/faculty/${id}`, { method: 'DELETE' })
    .then(loadSnapshot)
    .catch((err) => setError(err.message)), [loadSnapshot, request])

  const uploadExamMaterial = useCallback(async ({ name, subject, size, type, content }) => {
    try {
      const material = await mutateAndRefresh('/faculty/exam-materials', { name, subject, size, type, content })
      return material
    } catch (err) {
      setError(err.message)
      return null
    }
  }, [mutateAndRefresh])

  const deleteExamMaterial = useCallback((id) => request(`/faculty/exam-materials/${id}`, { method: 'DELETE' })
    .then(loadSnapshot)
    .catch((err) => setError(err.message)), [loadSnapshot, request])

  const deleteSubmission = useCallback(async (assignmentId) => {
    try {
      await request(`/student/assignments/submit/${assignmentId}`, { method: 'DELETE' })
      await loadSnapshot()
    } catch (err) {
      setError(err.message)
      throw err
    }
  }, [loadSnapshot, request])

  const addCourse = useCallback((courseData) => mutateAndRefresh('/admin/courses', {
    courseCode: courseData.courseCode,
    title: courseData.title,
    credits: Number(courseData.credits),
    departmentId: Number(courseData.departmentId),
    semester: courseData.semester,
  }).catch((err) => setError(err.message)), [mutateAndRefresh])

  const updateCourse = useCallback((id, courseData) => mutateAndRefresh(`/admin/courses/${id}`, {
    courseCode: courseData.courseCode,
    title: courseData.title,
    credits: Number(courseData.credits),
    departmentId: Number(courseData.departmentId),
    semester: courseData.semester,
  }, { method: 'PUT' }).catch((err) => setError(err.message)), [mutateAndRefresh])

  const deleteCourse = useCallback((id) => request(`/admin/courses/${id}`, { method: 'DELETE' })
    .then(loadSnapshot)
    .catch((err) => setError(err.message)), [loadSnapshot, request])

  const submitReport = useCallback(async (formData) => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${OPERATIONS_API}/faculty/reports`, {
        method: 'POST',
        body: formData,
        headers: authHeaders,
      })
      if (!response.ok) {
        const message = await response.json().then(d => d.message).catch(() => 'Failed to submit issue report.')
        throw new Error(message)
      }
      await loadSnapshot()
      return await response.json()
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [authHeaders, loadSnapshot])

  const updateReport = useCallback((id, updateData) => mutateAndRefresh(`/admin/reports/${id}`, updateData, { method: 'PUT' }).catch((err) => {
    setError(err.message)
    throw err
  }), [mutateAndRefresh])

  const apiOnlyUnavailable = useCallback(() => {
    setError('This screen is API-only now. Add a Spring endpoint before editing this master-data record.')
  }, [])

  const updateStudentDetail = useCallback((id, studentData) => mutateAndRefresh(`/admin/students/${id}`, {
    reg_no: studentData.reg_no,
    name: studentData.name,
    email: studentData.email,
    phone: studentData.phone,
    address: studentData.address,
    department_id: Number(studentData.department_id),
    semester_id: Number(studentData.semester_id),
    section_id: Number(studentData.section_id),
  }, { method: 'PUT' }).catch((err) => setError(err.message)), [mutateAndRefresh])

  const updateFacultyMember = useCallback((id, facultyData) => mutateAndRefresh(`/admin/faculty/${id}`, {
    employeeId: facultyData.employee_id,
    name: facultyData.name,
    email: facultyData.email,
    phone: facultyData.phone,
    designation: facultyData.designation,
    departmentId: Number(facultyData.department_id),
  }, { method: 'PUT' }).catch((err) => setError(err.message)), [mutateAndRefresh])


  const enrollStudentInCourse = useCallback((studentId, courseId) => mutateAndRefresh(`/admin/students/${studentId}/enroll`, {
    courseId: Number(courseId),
  }).catch((err) => setError(err.message)), [mutateAndRefresh])

  const unenrollStudentFromCourse = useCallback((studentId, courseId) => mutateAndRefresh(`/admin/students/${studentId}/unenroll`, {
    courseId: Number(courseId),
  }).catch((err) => setError(err.message)), [mutateAndRefresh])

  const assignFacultyCourses = useCallback((facultyId, courseIds) => mutateAndRefresh(`/admin/faculty/${facultyId}/courses`, courseIds, {
    method: 'PUT',
  }).catch((err) => setError(err.message)), [mutateAndRefresh])


  const updateAttendance = useCallback(async (studentRegNo, courseCode, present, held) => {
    try {
      const response = await fetch(`${OPERATIONS_API}/student/attendance/${studentRegNo}`, {
        headers: authHeaders
      })
      if (!response.ok) {
        throw new Error('Failed to fetch current attendance records.')
      }
      const data = await response.json()
      const updatedCourses = data.courses.map(c => {
        if (c.courseCode === courseCode) {
          return {
            ...c,
            present: Number(present),
            held: Number(held),
            percentage: held > 0 ? (present / held) * 100 : 0
          }
        }
        return c
      })
      await mutateAndRefresh(`/student/attendance/${studentRegNo}`, {
        ...data,
        courses: updatedCourses
      }, { method: 'PUT' })
    } catch (err) {
      setError(err.message)
    }
  }, [authHeaders, mutateAndRefresh])

  const value = useMemo(() => ({
    db,
    loading,
    error,
    refresh: loadSnapshot,
    updateMarks,
    updateAttendance,
    submitDailyAttendance,
    syncCumulativeAttendance: apiOnlyUnavailable,
    createAssignment,
    submitAssignment,
    gradeSubmission,
    refreshAssignments,
    updateProfile,
    addStudent,
    deleteStudent,
    resetDatabase: loadSnapshot,
    exportExcelDatabase: apiOnlyUnavailable,
    importExcelDatabase: async () => ({ success: false, error: 'Excel import needs an API endpoint.' }),
    addDepartment: apiOnlyUnavailable,
    updateDepartment: apiOnlyUnavailable,
    deleteDepartment: apiOnlyUnavailable,
    addSemester: apiOnlyUnavailable,
    updateSemester: apiOnlyUnavailable,
    deleteSemester: apiOnlyUnavailable,
    addCourse,
    updateCourse,
    deleteCourse,
    addSection: apiOnlyUnavailable,
    updateSection: apiOnlyUnavailable,
    deleteSection: apiOnlyUnavailable,
    addTimetableSlot: apiOnlyUnavailable,
    updateTimetableSlot: apiOnlyUnavailable,
    deleteTimetableSlot: apiOnlyUnavailable,
    addFacultyMember,
    updateFacultyMember,
    deleteFacultyMember,
    addUserCredential: apiOnlyUnavailable,
    updateUserCredential: apiOnlyUnavailable,
    deleteUserCredential: apiOnlyUnavailable,
    addEnrollment: apiOnlyUnavailable,
    updateEnrollment: apiOnlyUnavailable,
    deleteEnrollment: apiOnlyUnavailable,
    updateStudentDetail,
    enrollStudentInCourse,
    unenrollStudentFromCourse,
    assignFacultyCourses,
    addAssignmentDetail: apiOnlyUnavailable,
    updateAssignment,
    deleteAssignment,
    addSubmissionDetail: apiOnlyUnavailable,
    updateSubmissionDetail: apiOnlyUnavailable,
    deleteSubmission,
    uploadExamMaterial,
    deleteExamMaterial,
    submitReport,
    updateReport,
    uploadAssignmentQuestions,
    deleteAssignmentQuestions,
    evaluateSubmission
  }), [
    db,
    loading,
    error,
    loadSnapshot,
    updateMarks,
    updateAttendance,
    submitDailyAttendance,
    apiOnlyUnavailable,
    createAssignment,
    submitAssignment,
    gradeSubmission,
    refreshAssignments,
    updateProfile,
    addStudent,
    deleteStudent,
    addFacultyMember,
    deleteFacultyMember,
    deleteSubmission,
    uploadExamMaterial,
    deleteExamMaterial,
    addCourse,
    updateCourse,
    deleteCourse,
    submitReport,
    updateReport,
    updateStudentDetail,
    updateFacultyMember,
    enrollStudentInCourse,
    unenrollStudentFromCourse,
    assignFacultyCourses,
    uploadAssignmentQuestions,
    deleteAssignmentQuestions,
    deleteAssignment,
    updateAssignment,
    evaluateSubmission
  ])

  return (
    <UniversityContext.Provider value={value}>
      {children}
    </UniversityContext.Provider>
  )
}

export function useUniversity() {
  const context = useContext(UniversityContext)
  if (!context) {
    throw new Error('useUniversity must be used within a UniversityProvider')
  }
  return context
}
