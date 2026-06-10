import { useState, useEffect, useCallback } from 'react'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { formControlClassName } from '../../../lib/formStyles.js'
import { getStudentGrades } from '../../../services/gradeService.js'
import { connectWebSocket } from '../../../services/websocketService.js'
import { GradesTable } from '../../../components/GradesTable.jsx'

const GRADE_POINTS = {
  'A+': 4.0, 'A': 3.7, 'A-': 3.3,
  'B+': 3.0, 'B': 2.7, 'B-': 2.3,
  'C+': 2.0, 'C': 1.7, 'D': 1.0, 'F': 0
};

const SEMESTER_COURSES = {
  1: [],
  2: [],
  3: [],
  4: [],
  5: []
};

function calculateGPA(coursesList) {
  let totalCredits = 0;
  let totalPoints = 0;
  coursesList.forEach(c => {
    const pts = GRADE_POINTS[c.grade] ?? 0;
    const cred = Number(c.credits || 0);
    totalCredits += cred;
    totalPoints += pts * cred;
  });
  return totalCredits > 0 ? Number((totalPoints / totalCredits).toFixed(2)) : 0;
}

export function StudentResults() {
  const { db } = useUniversity()
  const { user, token } = useAuth()
  const [gradesCourses, setGradesCourses] = useState([])
  const [loadingGrades, setLoadingGrades] = useState(true)

  const student = db.students.find(
    s => s.email?.toLowerCase() === user?.email?.toLowerCase() || 
         s.name?.toLowerCase() === user?.name?.toLowerCase()
  )
  const activeSemNum = student?.semester === 'VI' ? 6 : student?.semester === 'IV' ? 4 : 6;
  const [selectedSemester, setSelectedSemester] = useState(activeSemNum);

  const fetchGrades = useCallback(async () => {
    if (!student?.regNo || !token) return
    try {
      const data = await getStudentGrades(student.regNo, token)
      setGradesCourses(data.courses || [])
    } catch (err) {
      console.error('Error fetching grades:', err)
    } finally {
      setLoadingGrades(false)
    }
  }, [student?.regNo, token])

  useEffect(() => {
    fetchGrades()
  }, [fetchGrades])

  useEffect(() => {
    if (!student?.regNo) return
    const disconnect = connectWebSocket(student.regNo, (payload) => {
      if (payload.type === 'GRADE_UPDATED') {
        fetchGrades()
      }
    })
    return () => disconnect()
  }, [student?.regNo, fetchGrades])

  if (!student) {
    return (
      <>
        <PageHeader
          title="Grades & Transcripts"
          description="Official semester grade records, SGPA calculation, and cumulative CGPA standing."
        />
        <Card>
          <p className="text-sm font-semibold text-text-muted">No grade profile was returned by the operations API.</p>
        </Card>
      </>
    )
  }

  const mappedGradesCourses = gradesCourses.map(c => {
    const masterCourse = db.courses.find(mc => mc.courseCode === c.courseCode)
    const credits = masterCourse ? masterCourse.credits : 0

    const total = c.totalAfterComputation ?? 0
    let letterGrade = 'F'
    if (db.gradeRecords && db.gradeRecords.length > 0) {
      const matched = db.gradeRecords
        .filter(g => total >= g.min_marks)
        .reduce((best, curr) => (curr.min_marks > best.min_marks ? curr : best), { min_marks: -1, letter: 'F' })
      letterGrade = matched.letter
    } else {
      if (total >= 90) letterGrade = 'A+'
      else if (total >= 80) letterGrade = 'A'
      else if (total >= 75) letterGrade = 'A-'
      else if (total >= 70) letterGrade = 'B+'
      else if (total >= 60) letterGrade = 'B'
      else if (total >= 50) letterGrade = 'B-'
      else if (total >= 45) letterGrade = 'C+'
      else if (total >= 40) letterGrade = 'C'
      else if (total >= 35) letterGrade = 'D'
    }

    return {
      courseCode: c.courseCode,
      courseTitle: c.courseTitle,
      credits,
      internal1: c.internal1,
      internal2: c.internal2,
      endSemester: c.endSemester,
      totalAfterComputation: total,
      grade: letterGrade
    }
  })

  const getCoursesForSemester = (sem) => {
    if (sem === activeSemNum) {
      return mappedGradesCourses;
    }
    return [];
  };

  const currentCourses = getCoursesForSemester(selectedSemester);
  const currentSGPA = calculateGPA(currentCourses);

  const getCumulativeCourses = (upToSem) => {
    let list = [];
    for (let s = 1; s <= upToSem; s++) {
      if (s === activeSemNum) {
        list = [...list, ...mappedGradesCourses];
      }
    }
    return list;
  };

  const cumulativeCourses = getCumulativeCourses(selectedSemester);
  const currentCGPA = calculateGPA(cumulativeCourses);
  const totalCreditsEarned = cumulativeCourses.reduce((sum, c) => sum + Number(c.credits || 0), 0);

  return (
    <>
      <PageHeader 
        title="Grades & Transcripts" 
        description="Official semester grade records, SGPA calculation, and cumulative CGPA standing."
      />

      <div className="grid gap-5 lg:grid-cols-[1.5fr_0.85fr] mb-6">
        {/* Semester Selection card */}
        <Card className="bg-surface">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Select Academic Session</p>
              <h2 className="mt-1 font-serif text-xl font-semibold text-brand">Grade Sheets Archive</h2>
            </div>
            <div className="w-full sm:w-48">
              <select
                value={selectedSemester}
                onChange={e => setSelectedSemester(Number(e.target.value))}
                className={formControlClassName}
              >
                <option value={1}>Semester 1</option>
                <option value={2}>Semester 2</option>
                <option value={3}>Semester 3</option>
                <option value={4}>Semester 4</option>
                <option value={5}>Semester 5</option>
                <option value={6}>Semester 6</option>
              </select>
            </div>
          </div>
          <div className="mt-5 border-t border-border pt-4 grid gap-4 grid-cols-2 text-sm text-text-muted">
            <div>
              <span className="font-semibold text-brand">Student Name:</span> {student.name}
            </div>
            <div>
              <span className="font-semibold text-brand">Register Number:</span> {student.regNo}
            </div>
          </div>
        </Card>

        {/* CGPA Summary Card */}
        <Card className="bg-surface-muted border-l-4 border-l-brand flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Performance Summary</p>
            <h2 className="mt-1 font-serif text-lg font-semibold text-brand">Academic Standings</h2>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center border-t border-border pt-4">
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-text-muted">SGPA</p>
              <p className="mt-1 text-xl font-extrabold text-brand">{currentSGPA > 0 ? currentSGPA.toFixed(2) : '0.00'}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-text-muted">CGPA</p>
              <p className="mt-1 text-xl font-extrabold text-brand">{currentCGPA > 0 ? currentCGPA.toFixed(2) : '0.00'}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-text-muted">Credits</p>
              <p className="mt-1 text-xl font-extrabold text-accent">{totalCreditsEarned}</p>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        {loadingGrades ? (
          <p className="text-sm font-semibold text-text-muted py-4 text-center">Loading grades...</p>
        ) : (
          <GradesTable courses={currentCourses} />
        )}
      </Card>
    </>
  )
}
