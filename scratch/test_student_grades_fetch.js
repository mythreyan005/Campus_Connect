const studentEmail = 'student1@campus.edu';
const studentPassword = 'student123';

async function main() {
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

    const headers = { 
      'Authorization': `Bearer ${token}`
    };

    console.log('\n--- FETCHING GRADES FOR STU001 ---');
    const gradesRes = await fetch('http://localhost:8082/api/student/grades/STU001', {
      headers
    });
    console.log('Get Status:', gradesRes.status);
    const result = await gradesRes.json();
    console.log(JSON.stringify(result, null, 2));

  } catch (err) {
    console.error('Error in test:', err);
  }
}

main();
