async function attemptLogin(email, password) {
  try {
    const res = await fetch('http://localhost:8081/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (res.ok) {
      console.log(`SUCCESS: Login succeeded for ${email} with password "${password}". Role: ${data.role}`);
      return true;
    } else {
      console.error(`FAILURE: Login failed for ${email} with password "${password}". Message: ${data.message}`);
      return false;
    }
  } catch (err) {
    console.error(`ERROR: Failed to call login API for ${email}. Error:`, err.message);
    return false;
  }
}

async function main() {
  console.log('--- VERIFYING ROLE-BASED PASSWORDS ---');
  const studentOk = await attemptLogin('student1@campus', 'student123');
  const facultyOk = await attemptLogin('faculty1@campus.edu', 'faculty123');
  const adminOk = await attemptLogin('admin@demo.com', 'admin123');

  if (studentOk && facultyOk && adminOk) {
    console.log('\nALL PASSWORDS VERIFIED SUCCESSFULLY!');
  } else {
    console.error('\nSOME PASSWORD VERIFICATIONS FAILED.');
  }
}

main();
