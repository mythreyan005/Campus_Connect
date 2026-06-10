export function calculateStudentCGPA(courses) {
  const gradePoints = {
    'A+': 4.0,
    A: 3.7,
    'A-': 3.3,
    'B+': 3.0,
    B: 2.7,
    'B-': 2.3,
    'C+': 2.0,
    C: 1.7,
    D: 1.0,
    F: 0,
  }

  let totalCredits = 0
  let totalPoints = 0

  courses.forEach((course) => {
    const point = gradePoints[course.grade] ?? 0
    const credits = Number(course.credits || 0)
    totalCredits += credits
    totalPoints += point * credits
  })

  if (totalCredits === 0) return 0
  return Number((totalPoints / totalCredits).toFixed(2))
}
