import * as XLSX from 'xlsx';

/**
 * Exports the centralized database to a multi-sheet Excel file.
 */
export function exportUniversityStoreToExcel(students, courses, attendance) {
  const wb = XLSX.utils.book_new();

  const wsStudents = XLSX.utils.json_to_sheet(students);
  const wsCourses = XLSX.utils.json_to_sheet(courses);
  const wsAttendance = XLSX.utils.json_to_sheet(attendance);

  XLSX.utils.book_append_sheet(wb, wsStudents, 'Students');
  XLSX.utils.book_append_sheet(wb, wsCourses, 'Courses');
  XLSX.utils.book_append_sheet(wb, wsAttendance, 'Attendance');

  XLSX.writeFile(wb, 'university_database.xlsx');
}

/**
 * Parses an uploaded Excel database file back into students, courses, and attendance JSON arrays.
 */
export async function importUniversityStoreFromExcel(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });

        const wsStudents = workbook.Sheets['Students'];
        const wsCourses = workbook.Sheets['Courses'];
        const wsAttendance = workbook.Sheets['Attendance'];

        if (!wsStudents || !wsCourses || !wsAttendance) {
          throw new Error('Invalid database Excel file. Must contain "Students", "Courses", and "Attendance" worksheets.');
        }

        const students = XLSX.utils.sheet_to_json(wsStudents);
        const courses = XLSX.utils.sheet_to_json(wsCourses);
        const attendance = XLSX.utils.sheet_to_json(wsAttendance);

        // Standardize data formats (e.g. converting numeric fields if SheetJS parsed them as strings)
        const normalizedStudents = students.map(s => ({
          regNo: String(s.regNo || '').trim(),
          name: String(s.name || '').trim(),
          email: String(s.email || '').trim(),
          phone: String(s.phone || '').trim(),
          address: String(s.address || '').trim(),
          department: String(s.department || '').trim(),
          semester: String(s.semester || '').trim(),
          section: String(s.section || '').trim(),
          cgpa: Number(s.cgpa || 0)
        }));

        const normalizedCourses = courses.map(c => ({
          studentRegNo: String(c.studentRegNo || '').trim(),
          courseCode: String(c.courseCode || '').trim(),
          courseTitle: String(c.courseTitle || '').trim(),
          credits: Number(c.credits || 0),
          grade: String(c.grade || '').trim(),
          internalMarks: Number(c.internalMarks || 0),
          progress: Number(c.progress || 0)
        }));

        const normalizedAttendance = attendance.map(a => ({
          studentRegNo: String(a.studentRegNo || '').trim(),
          courseCode: String(a.courseCode || '').trim(),
          held: Number(a.held || 0),
          present: Number(a.present || 0)
        }));

        resolve({
          students: normalizedStudents,
          courses: normalizedCourses,
          attendance: normalizedAttendance
        });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read database Excel file.'));
    reader.readAsArrayBuffer(file);
  });
}
