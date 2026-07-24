const { MongoClient } = require('mongodb');

async function main() {
  const uri = 'mongodb://localhost:27017/campus_connect';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('campus_connect');
    
    console.log('--- ALL FACULTY ---');
    const faculties = await db.collection('faculty').find().toArray();
    for (const f of faculties) {
      console.log(`ID: ${f._id}, EmployeeId: ${f.employeeId}, Name: ${f.name}, Email: ${f.email}`);
    }

    console.log('\n--- ALL SECTIONS ---');
    const sections = await db.collection('sections').find().toArray();
    for (const s of sections) {
      console.log(`ID: ${s._id}, SecName: ${s.sectionName}, CourseId: ${s.courseId}, FacultyId: ${s.facultyId}, SemId: ${s.semesterId}`);
    }
  } finally {
    await client.close();
  }
}

main();
