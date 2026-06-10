const studentEmail = 'student1@campus.edu';
const studentPassword = 'StudentPass123';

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

    console.log('Fetching attendance for STU001...');
    const attendanceRes = await fetch('http://localhost:8082/api/operations/student/attendance/STU001', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    console.log('Attendance Response Status:', attendanceRes.status);
    const data = await attendanceRes.json();
    console.log('Attendance Response Body:', JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('Error during test:', err);
  }
}

test();
