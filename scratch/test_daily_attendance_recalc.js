const facultyEmail = 'faculty1@campus.edu';
const facultyPassword = 'faculty123';

async function test() {
  try {
    console.log('Logging in as faculty...');
    const loginRes = await fetch('http://localhost:8081/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: facultyEmail, password: facultyPassword })
    });
    const loginData = await loginRes.json();
    const token = loginData.token;
    console.log('Faculty Token obtained:', token ? 'YES' : 'NO');

    // Submit daily attendance for AI-501
    const dateStr = new Date().toISOString().slice(0, 10);
    const timeSlot = '09:00 AM - 10:00 AM';
    console.log(`Submitting daily attendance for AI-501 on ${dateStr} ${timeSlot}...`);
    const submitRes = await fetch('http://localhost:8082/api/operations/faculty/attendance', {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        courseCode: 'AI-501',
        date: dateStr,
        timeSlot: timeSlot,
        roster: [
          { studentRegNo: 'STU001', status: 'P' }
        ]
      })
    });
    console.log('Submit Response Status:', submitRes.status);
    const submitData = await submitRes.json();
    console.log('Submit Response Body:', JSON.stringify(submitData));

    // Fetch updated attendance for STU001
    console.log('Fetching updated attendance for STU001...');
    const getRes = await fetch('http://localhost:8082/api/operations/student/attendance/STU001', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await getRes.json();
    console.log('Updated courses in database:');
    console.log(JSON.stringify(data.courses, null, 2));

    const aswCourse = data.courses.find(c => c.courseCode === 'ASW-502');
    if (aswCourse && aswCourse.held === 45 && aswCourse.present === 40) {
      console.log('SUCCESS: Bulk attendance for ASW-502 was PRESERVED!');
    } else {
      console.log('FAILURE: Bulk attendance for ASW-502 was NOT preserved or got reset!');
    }
  } catch (err) {
    console.error('Error during test:', err);
  }
}

test();
