const { MongoClient } = require('mongodb');

async function main() {
  const uri = 'mongodb://localhost:27017/campus_connect';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('campus_connect');
    
    console.log('--- FACULTY MEMBERS ---');
    const faculties = await db.collection('faculty').find().toArray();
    faculties.forEach(f => {
      console.log(`ID: ${f._id}, EmployeeId: ${f.employeeId}, Name: ${f.name}, Email: ${f.email}`);
    });

    console.log('\n--- SECTIONS AND ASSIGNED FACULTY/COURSES ---');
    const sections = await db.collection('sections').find().toArray();
    for (const sec of sections) {
      const course = await db.collection('courses').findOne({ _id: sec.courseId });
      const fac = await db.collection('faculty').findOne({ _id: sec.facultyId });
      console.log(`SectionID: ${sec._id}, Name: ${sec.sectionName}, Course: ${course ? course.courseCode + ' - ' + course.title : sec.courseId}, Faculty: ${fac ? fac.name + ' (' + fac.email + ')' : sec.facultyId}`);
    }

    console.log('\n--- SCHEDULES COLLECTION ---');
    const schedules = await db.collection('schedules').find().toArray();
    console.log(`Total Schedules: ${schedules.length}`);
    schedules.forEach(s => {
      console.log(JSON.stringify(s, null, 2));
    });

    console.log('\n--- TIMETABLE COLLECTION ---');
    const timetable = await db.collection('timetable').find().toArray();
    console.log(`Total Timetable Slots: ${timetable.length}`);
    for (const t of timetable) {
      const sec = await db.collection('sections').findOne({ _id: t.sectionId });
      const course = sec ? await db.collection('courses').findOne({ _id: sec.courseId }) : null;
      console.log(`TimetableID: ${t._id}, SectionID: ${t.sectionId} (${sec ? sec.sectionName : '?'}), Course: ${course ? course.title : '?'}, Day: ${t.dayOfWeek}, Time: ${t.timeSlot}, Classroom: ${t.classroom}`);
    }

  } finally {
    await client.close();
  }
}

main();
