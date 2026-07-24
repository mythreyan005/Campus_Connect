const { MongoClient } = require('mongodb');

async function main() {
  const uri = 'mongodb://localhost:27017/campus_connect';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('campus_connect');
    
    console.log('--- SHELDON STUDENT DOCUMENT ---');
    const student = await db.collection('students').findOne({ regNo: '21ME045' });
    console.log(JSON.stringify(student, null, 2));

    if (student) {
      console.log('--- SHELDON ENROLLMENTS ---');
      const enrollments = await db.collection('course_enrollments').find({ studentId: student._id }).toArray();
      console.log(JSON.stringify(enrollments, null, 2));

      console.log('--- SHELDON ATTENDANCE LOGS ---');
      const attendance = await db.collection('attendance_logs').find({ studentId: student._id }).toArray();
      console.log(`Total attendance logs: ${attendance.length}`);
      if (attendance.length > 0) {
        console.log('Sample log:', JSON.stringify(attendance[0], null, 2));
      }
    }
  } catch (err) {
    console.error(err);
  } finally {
    await client.close();
  }
}

main();
