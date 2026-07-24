const { MongoClient } = require('mongodb');

async function main() {
  const uri = 'mongodb://localhost:27017/campus_connect';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('campus_connect');
    
    console.log('--- ENROLLMENTS FOR SECTION 9 ---');
    const enrollments = await db.collection('course_enrollments').find({ sectionId: 9 }).toArray();
    for (const e of enrollments) {
      const student = await db.collection('students').findOne({ _id: e.studentId });
      console.log(`Student ID: ${e.studentId}, Name: ${student ? student.name : '?'}, Email: ${student ? student.email : '?'}`);
    }
  } finally {
    await client.close();
  }
}

main();
