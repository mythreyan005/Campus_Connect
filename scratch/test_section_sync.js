const { MongoClient } = require('mongodb');

async function checkDb(expectedSections) {
  const client = new MongoClient('mongodb://localhost:27017/campus_connect');
  try {
    await client.connect();
    const db = client.db('campus_connect');
    console.log('\n--- VERIFYING IN MONGODB ---');
    
    // Find all timetable slots matching Monday for DS-503 sections
    const timetable = await db.collection('timetable').find({
      dayOfWeek: 'Monday',
      timeSlot: { $in: ['02:00 PM - 03:00 PM', '03:00 PM - 04:00 PM'] }
    }).toArray();

    console.log(`Found ${timetable.length} matched timetable slots:`);
    timetable.forEach(t => {
      console.log(`TimetableID: ${t._id}, SectionID: ${t.sectionId}, Day: ${t.dayOfWeek}, Time: ${t.timeSlot}, Classroom: ${t.classroom}`);
    });

    // Verify
    const matchedSections = timetable.map(t => t.sectionId);
    const success = expectedSections.every(secId => matchedSections.includes(secId));
    if (success) {
      console.log('SUCCESS: All scheduled lectures resolved to correct section IDs in MongoDB!');
    } else {
      console.error('FAILURE: Synced timetable slots do not match expected section IDs.', { expectedSections, matchedSections });
    }
  } finally {
    await client.close();
  }
}

async function main() {
  try {
    console.log('Logging in as faculty2@campus.edu...');
    const loginRes = await fetch('http://localhost:8081/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'faculty2@campus.edu',
        password: 'faculty123'
      })
    });
    const loginData = await loginRes.json();
    const token = loginData.token;
    console.log('Login successful.');

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };

    // Delete existing test timetable slots first to make test idempotent
    const client = new MongoClient('mongodb://localhost:27017/campus_connect');
    await client.connect();
    const db = client.db('campus_connect');
    await db.collection('timetable').deleteMany({
      dayOfWeek: 'Monday',
      timeSlot: { $in: ['02:00 PM - 03:00 PM', '03:00 PM - 04:00 PM'] }
    });
    await db.collection('schedules').deleteMany({
      lectureDate: 'Monday',
      timeSlot: { $in: ['02:00 PM - 03:00 PM', '03:00 PM - 04:00 PM'] }
    });
    await client.close();

    // 1. Create schedule for Data Structures Section B (SectionID: 9)
    console.log('\nCreating Section B schedule...');
    const resB = await fetch('http://localhost:8082/api/faculty/schedules', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        subjectName: 'Data Structures',
        section: 'B',
        dept: 'Electrical Engineering',
        yr: '4th Year',
        semester: 'VIII',
        roomNumber: 'LHC-901',
        timeSlot: '02:00 PM - 03:00 PM',
        startTime: '02:00 PM',
        endTime: '03:00 PM',
        lectureDate: 'Monday',
        status: 'Scheduled'
      })
    });
    const dataB = await resB.json();
    console.log(`Created schedule B: ID ${dataB.id}`);

    // 2. Create schedule for Data Structures Section A (SectionID: 3)
    console.log('\nCreating Section A schedule...');
    const resA = await fetch('http://localhost:8082/api/faculty/schedules', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        subjectName: 'Data Structures',
        section: 'A',
        dept: 'Electrical Engineering',
        yr: '4th Year',
        semester: 'VIII',
        roomNumber: 'LHC-902',
        timeSlot: '03:00 PM - 04:00 PM',
        startTime: '03:00 PM',
        endTime: '04:00 PM',
        lectureDate: 'Monday',
        status: 'Scheduled'
      })
    });
    const dataA = await resA.json();
    console.log(`Created schedule A: ID ${dataA.id}`);

    // Wait 2 seconds for DB writes, then inspect DB
    setTimeout(async () => {
      await checkDb([3, 9]);
    }, 2000);

  } catch (error) {
    console.error('Error during test execution:', error.message);
  }
}

main();
