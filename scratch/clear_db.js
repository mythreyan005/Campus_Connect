db = db.getSiblingDB('campus_connect');

// Clear attendance logs
const attendanceResult = db.attendance_logs.deleteMany({});
print('Deleted ' + attendanceResult.deletedCount + ' attendance logs.');

// Clear schedules
const schedulesResult = db.schedules.deleteMany({});
print('Deleted ' + schedulesResult.deletedCount + ' schedules.');

// Clear timetable
const timetableResult = db.timetable.deleteMany({});
print('Deleted ' + timetableResult.deletedCount + ' timetable entries.');

// Update course enrollments to 0 marks and 'F' grade (gradeId: 10)
const enrollmentsResult = db.course_enrollments.updateMany({}, {
  $set: {
    cia1: 0,
    cia2: 0,
    assignment: 0,
    endTerm: 0,
    total: 0,
    progress: 0,
    gradeId: NumberLong(10)
  }
});
print('Updated ' + enrollmentsResult.modifiedCount + ' course enrollments.');

// Update students CGPA to '0.00'
const studentsResult = db.students.updateMany({}, {
  $set: {
    cgpa: '0.00'
  }
});
print('Updated ' + studentsResult.modifiedCount + ' students.');
