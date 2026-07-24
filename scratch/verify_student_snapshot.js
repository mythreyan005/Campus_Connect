async function main() {
  try {
    console.log('Logging in as student student2@campus.edu...');
    const loginRes = await fetch('http://localhost:8081/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'student2@campus.edu',
        password: 'student123'
      })
    });
    const loginData = await loginRes.json();
    const token = loginData.token;
    console.log('Login successful.');

    console.log('Fetching student snapshot...');
    const snapshotRes = await fetch('http://localhost:8082/api/operations/student/snapshot', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    const snapshot = await snapshotRes.json();
    
    console.log('\n--- VERIFYING STUDENT TIMETABLE ---');
    const timetable = snapshot.timetable || [];
    console.log(`Student timetable contains ${timetable.length} slots:`);
    timetable.forEach(t => {
      console.log(`TimetableID: ${t.id}, SectionID: ${t.sectionId}, Day: ${t.dayOfWeek}, Time: ${t.timeSlot}, Classroom: ${t.classroom}`);
    });

    const testSlot = timetable.find(t => t.sectionId === 3 && t.classroom === 'LHC-902');
    if (testSlot) {
      console.log('\nSUCCESS: Student Student 2 (Section A) successfully received the scheduled lecture in their snapshot!');
    } else {
      console.error('\nFAILURE: Student Student 2 did not receive the scheduled Section A lecture in their snapshot.');
    }

  } catch (error) {
    console.error('Error during verification:', error.message);
  }
}

main();
