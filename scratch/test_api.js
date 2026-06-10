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

    console.log('Fetching grades for STU001...');
    const gradesRes = await fetch('http://localhost:8082/api/student/grades/STU001', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    console.log('Grades Response Status:', gradesRes.status);
    const text = await gradesRes.text();
    console.log('Grades Response Body:', text);
  } catch (err) {
    console.error('Error during test:', err);
  }
}

test();
