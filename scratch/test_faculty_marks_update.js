const facultyEmail = 'faculty1@campus.edu';
const facultyPassword = 'faculty123';

async function main() {
  try {
    console.log('Logging in as faculty...');
    const loginRes = await fetch('http://localhost:8081/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: facultyEmail, password: facultyPassword })
    });
    const loginData = await loginRes.json();
    const token = loginData.token;
    console.log('Token obtained:', token ? 'YES' : 'NO');

    const headers = { 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };

    console.log('\n--- ATTEMPTING TO UPDATE MARKS FOR STU001 ON AI-501 ---');
    const updateRes = await fetch('http://localhost:8082/api/operations/faculty/marks', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        studentRegNo: 'STU001',
        courseCode: 'ASW-502',
        component: 'cia1',
        marks: 18
      })
    });
    console.log('Update HTTP Status:', updateRes.status);
    const updateResult = await updateRes.json();
    console.log('Update Response:', updateResult);

  } catch (err) {
    console.error('Error in test:', err);
  }
}

main();
