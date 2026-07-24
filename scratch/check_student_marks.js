const { MongoClient } = require('mongodb');

async function main() {
  const uri = 'mongodb://localhost:27017/campus_connect';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('campus_connect');
    
    // Find Student 1
    const student = await db.collection('students').findOne({ regNo: 'STU001' });
    console.log('Student:', student);
    if (!student) {
      console.log('Student STU001 not found.');
      return;
    }
    
    console.log('--- Course Enrollments ---');
    const enrollments = await db.collection('course_enrollments').find({ studentId: student._id }).toArray();
    for (const e of enrollments) {
      // Find course code
      const section = await db.collection('sections').findOne({ _id: e.sectionId });
      const course = section ? await db.collection('courses').findOne({ _id: section.courseId }) : null;
      console.log(`Enrollment: course=${course ? course.courseCode : 'unknown'}, cia1=${e.cia1}, cia2=${e.cia2}, assignment=${e.assignment}, endTerm=${e.endTerm}, total=${e.total}`);
    }
    
    console.log('--- Student Grades Document ---');
    const grades = await db.collection('student_grades').findOne({ studentId: 'STU001' });
    console.log(JSON.stringify(grades, null, 2));
    
  } finally {
    await client.close();
  }
}

main().catch(console.error);
