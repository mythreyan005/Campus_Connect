const { MongoClient } = require('mongodb');

async function main() {
  const uri = 'mongodb://localhost:27017/campus_connect';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('campus_connect');
    
    console.log('--- STUDENT ATTENDANCE COLLECTION ---');
    const sa = await db.collection('student_attendance').findOne({ studentId: 'STU001' });
    console.log(JSON.stringify(sa, null, 2));

    console.log('--- ATTENDANCE LOGS COUNT BY SECTION ---');
    // Find student document first to get their id
    const student = await db.collection('students').findOne({ regNo: 'STU001' });
    if (!student) {
      console.log('Student STU001 not found in students collection');
      return;
    }
    const studentId = student._id;
    console.log(`Student _id: ${studentId}`);

    const logs = await db.collection('attendance_logs').find({ studentId: studentId }).toArray();
    console.log(`Total logs found for student: ${logs.length}`);
    
    // Group by section
    const grouped = {};
    for (const log of logs) {
      const secId = log.sectionId;
      if (!grouped[secId]) grouped[secId] = { P: 0, A: 0, total: 0 };
      grouped[secId].total++;
      if (log.status === 'P') grouped[secId].P++;
      else if (log.status === 'A') grouped[secId].A++;
    }
    console.log('Logs grouped by sectionId:', grouped);

    // Get section information
    for (const secId of Object.keys(grouped)) {
      const section = await db.collection('sections').findOne({ _id: Number(secId) });
      if (section) {
        const course = await db.collection('courses').findOne({ _id: section.courseId });
        console.log(`Section ${section.sectionName} for Course ${course ? course.courseCode + ' - ' + course.title : section.courseId}: Total Logs = ${grouped[secId].total}, Present = ${grouped[secId].P}`);
      } else {
        const sectionStr = await db.collection('sections').findOne({ _id: secId });
        console.log(`Section info not found for _id: ${secId} (type ${typeof secId})`);
      }
    }

  } finally {
    await client.close();
  }
}

main();
