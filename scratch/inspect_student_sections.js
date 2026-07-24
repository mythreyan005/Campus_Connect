const { MongoClient } = require('mongodb');

async function main() {
  const uri = 'mongodb://localhost:27017/campus_connect';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('campus_connect');
    
    console.log('--- ALL STUDENTS ---');
    const students = await db.collection('students').find().toArray();
    for (const s of students) {
      console.log(`ID: ${s._id}, RegNo: ${s.regNo}, Name: ${s.name}, Email: ${s.email}, DeptId: ${s.departmentId}, SemId: ${s.semesterId}, SecId: ${s.sectionId}`);
    }

    console.log('\n--- COURSE ENROLLMENTS ---');
    const enrolls = await db.collection('course_enrollments').find().toArray();
    for (const e of enrolls) {
      const s = students.find(x => x._id === e.studentId);
      const sec = await db.collection('sections').findOne({ _id: e.sectionId });
      const course = sec ? await db.collection('courses').findOne({ _id: sec.courseId }) : null;
      console.log(`EnrollId: ${e._id}, Student: ${s ? s.name : e.studentId}, Section: ${sec ? sec.sectionName : e.sectionId}, Course: ${course ? course.title : '?'}`);
    }

  } finally {
    await client.close();
  }
}

main();
