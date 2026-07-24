async function attemptLogin(email, password) {
  try {
    const res = await fetch('http://localhost:8081/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    return res.ok;
  } catch (err) {
    return false;
  }
}

async function main() {
  try {
    console.log('Logging in as admin@demo.com...');
    const loginRes = await fetch('http://localhost:8081/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@demo.com',
        password: 'admin123'
      })
    });
    const loginData = await loginRes.json();
    const token = loginData.token;
    console.log('Admin login successful.');

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };

    // Clean up if previous run crashed
    console.log('Cleaning up existing test student/faculty...');
    await fetch('http://localhost:8082/api/operations/admin/students/TEST099', { method: 'DELETE', headers }).catch(() => {});
    
    // Find faculty by email to delete
    const snapshotRes = await fetch('http://localhost:8082/api/operations/snapshot', { headers });
    const snapshot = await snapshotRes.json();
    const existingFac = (snapshot.faculty || []).find(f => f.email === 'testfaculty@campus.edu');
    if (existingFac) {
      await fetch(`http://localhost:8082/api/operations/admin/faculty/${existingFac.id}`, { method: 'DELETE', headers }).catch(() => {});
    }

    // 1. Create a student (should use default password "student123")
    console.log('\nCreating test student...');
    const studentRes = await fetch('http://localhost:8082/api/operations/admin/students', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: 'Test Student',
        email: 'teststudent@campus.edu',
        phone: '+91 99999 88888',
        address: 'Test Hostel',
        department: 'Computer Science and Engineering',
        semester: 'I',
        section: 'A'
      })
    });
    const studentData = await studentRes.json();
    console.log('Created student with RegNo:', studentData.regNo);

    // 2. Create a faculty member (should use default password "faculty123")
    console.log('\nCreating test faculty...');
    const facultyRes = await fetch('http://localhost:8082/api/operations/admin/faculty', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        employeeId: 'TESTFAC099',
        name: 'Test Faculty',
        email: 'testfaculty@campus.edu',
        phone: '+91 88888 77777',
        designation: 'Assistant Professor',
        departmentId: 1
      })
    });
    const facultyData = await facultyRes.json();
    console.log('Created faculty with EmployeeID:', facultyData.employeeId);

    // 3. Verify student login
    console.log('\nAttempting login for new student with password "student123"...');
    const studentLoginOk = await attemptLogin('teststudent@campus.edu', 'student123');
    if (studentLoginOk) {
      console.log('SUCCESS: New student can login with "student123"!');
    } else {
      console.error('FAILURE: New student login failed with "student123"');
    }

    // 4. Verify faculty login
    console.log('Attempting login for new faculty with password "faculty123"...');
    const facultyLoginOk = await attemptLogin('testfaculty@campus.edu', 'faculty123');
    if (facultyLoginOk) {
      console.log('SUCCESS: New faculty can login with "faculty123"!');
    } else {
      console.error('FAILURE: New faculty login failed with "faculty123"');
    }

    // 5. Cleanup
    console.log('\nCleaning up created test users...');
    await fetch(`http://localhost:8082/api/operations/admin/students/${studentData.regNo}`, { method: 'DELETE', headers });
    await fetch(`http://localhost:8082/api/operations/admin/faculty/${facultyData.id}`, { method: 'DELETE', headers });
    console.log('Cleanup finished.');

  } catch (error) {
    console.error('Error during test:', error.message);
  }
}

main();
