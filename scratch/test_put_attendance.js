const studentEmail = 'admin@demo.com';
const studentPassword = 'admin123';

async function test() {
  try {
    console.log('Logging in as student...');
    const loginRes = await fetch('http://localhost:8081/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: studentEmail, password: studentPassword })
    });
    const loginData = await loginRes.json();
    const token = loginData.token;
    console.log('Token obtained:', token ? 'YES' : 'NO');

    console.log('Fetching current attendance for STU001...');
    const getRes = await fetch('http://localhost:8082/api/operations/student/attendance/STU001', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await getRes.json();
    
    // Modify one course attendance (e.g. courseId 2 ASW-502)
    data.courses = data.courses.map(c => {
      if (c.courseCode === 'ASW-502') {
        return {
          ...c,
          held: 45,
          present: 40
        };
      }
      return c;
    });

    console.log('Sending PUT update to database...');
    const putRes = await fetch('http://localhost:8082/api/operations/student/attendance/STU001', {
      method: 'PUT',
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    console.log('PUT Response Status:', putRes.status);
    const updatedData = await putRes.json();
    console.log('Updated courses in database:', JSON.stringify(updatedData.courses, null, 2));
  } catch (err) {
    console.error('Error during test:', err);
  }
}

test();
