export function GradesTable({ courses }) {
  const formatMark = (mark) => {
    if (mark === null || mark === undefined) return '0/100'
    return `${mark}/100`
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-y border-border bg-surface-muted text-xs uppercase tracking-wide text-brand">
            <th className="px-4 py-3 font-bold">Course Title</th>
            <th className="px-4 py-3 text-center font-bold">Internal 1 (100)</th>
            <th className="px-4 py-3 text-center font-bold">Internal 2 (100)</th>
            <th className="px-4 py-3 text-center font-bold">End Semester (100)</th>
            <th className="px-4 py-3 text-center font-bold">Total After Computation (100)</th>
          </tr>
        </thead>
        <tbody>
          {courses && courses.length > 0 ? (
            courses.map((course) => (
              <tr className="border-b border-border hover:bg-brand-light" key={course.courseCode}>
                <td className="px-4 py-4 font-semibold text-text">{course.courseTitle}</td>
                <td className="px-4 py-4 text-center text-text-muted font-medium">{formatMark(course.internal1)}</td>
                <td className="px-4 py-4 text-center text-text-muted font-medium">{formatMark(course.internal2)}</td>
                <td className="px-4 py-4 text-center text-text-muted font-medium">{formatMark(course.endSemester)}</td>
                <td className="px-4 py-4 text-center font-bold text-brand">{formatMark(course.totalAfterComputation)}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="5" className="py-8 text-center text-text-muted font-medium">
                No course records found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
