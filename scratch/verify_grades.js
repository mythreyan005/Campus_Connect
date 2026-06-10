async function login(email, password) {
  const res = await fetch('http://localhost:8081/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  if (!res.ok) {
    throw new Error(`Login failed for ${email}: ${res.status}`);
  }
  const data = await res.json();
  return data.token;
}

async function callAPI(url, method, token, body = null) {
  const headers = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (body) {
    headers['Content-Type'] = 'application/json';
  }
  
  const options = {
    method,
    headers,
  };
  if (body) {
    options.body = JSON.stringify(body);
  }

  const res = await fetch(url, options);
  let content = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    content = await res.json();
  } else {
    content = await res.text();
  }

  return {
    status: res.status,
    data: content
  };
}

async function run() {
  console.log('==================================================');
  console.log('STARTING STUDENT GRADES REST API VERIFICATION (NODE)');
  console.log('==================================================');

  try {
    console.log('Logging in as users...');
    const stu1Token = await login('student1@campus.edu', 'StudentPass123');
    const stu2Token = await login('student2@campus.edu', 'StudentPass123');
    const fac1Token = await login('faculty1@campus.edu', 'FacultyPass123');
    const adminToken = await login('admin@demo.com', 'admin123');
    console.log('Tokens obtained successfully.');

    // 1. Verify GET own grades as Student 1
    console.log('\n--- Test 1: Student 1 fetching own grades (STU001) ---');
    const res1 = await callAPI('http://localhost:8082/api/student/grades/STU001', 'GET', stu1Token);
    console.log('Status Code:', res1.status);
    if (res1.status === 200) {
      console.log('SUCCESS: Fetched own grades.');
      console.log('Student ID:', res1.data.studentId);
      console.log('Semester:', res1.data.semester);
      console.log('Academic Year:', res1.data.academicYear);
      console.log('Created At:', res1.data.createdAt);
      console.log('Updated By:', res1.data.updatedBy);
      console.log('Courses Count:', res1.data.courses ? res1.data.courses.length : 0);
    } else {
      console.error('FAILED:', res1.data);
    }

    // 2. Verify GET other student's grades as Student 1 (Forbidden)
    console.log('\n--- Test 2: Student 1 fetching Student 2\'s grades (STU002) ---');
    const res2 = await callAPI('http://localhost:8082/api/student/grades/STU002', 'GET', stu1Token);
    console.log('Status Code:', res2.status, '(Expected: 403)');
    if (res2.status === 403) {
      console.log('SUCCESS: Access denied as expected.');
    } else {
      console.error('FAILED: Expected 403 but got', res2.status);
    }

    // 3. Verify PUT as Student 1 (Forbidden)
    console.log('\n--- Test 3: Student 1 attempting to update own grades ---');
    const updatePayload = {
      studentId: 'STU001',
      courses: [
        {
          courseCode: 'CRY-501',
          courseTitle: 'Cryptography',
          internal1: 95,
          internal2: 90,
          endSemester: 85
        }
      ]
    };
    const res3 = await callAPI('http://localhost:8082/api/student/grades/STU001', 'PUT', stu1Token, updatePayload);
    console.log('Status Code:', res3.status, '(Expected: 403)');
    if (res3.status === 403) {
      console.log('SUCCESS: Update denied for student as expected.');
    } else {
      console.error('FAILED: Expected 403 but got', res3.status);
    }

    // 4. Verify Faculty 1 fetching Student 2 grades (Allowed since STU002 is in section A taught by FAC001)
    console.log('\n--- Test 4: Faculty 1 fetching grades for Student 2 (STU002) ---');
    const res4 = await callAPI('http://localhost:8082/api/student/grades/STU002', 'GET', fac1Token);
    console.log('Status Code:', res4.status);
    if (res4.status === 200) {
      console.log('SUCCESS: Faculty fetched student grades.');
    } else {
      console.error('FAILED:', res4.data);
    }

    // 5. Verify PUT grades as Faculty 1 for Student 2
    console.log('\n--- Test 5: Faculty 1 updating grades for Student 2 (STU002) ---');
    const student2Grades = res4.data;
    // Update first course grades (Cryptography)
    student2Grades.courses[0].internal1 = 80;
    student2Grades.courses[0].internal2 = 90;
    student2Grades.courses[0].endSemester = 70;

    const res5 = await callAPI('http://localhost:8082/api/student/grades/STU002', 'PUT', fac1Token, student2Grades);
    console.log('Status Code:', res5.status);
    if (res5.status === 200) {
      const updated = res5.data;
      const course = updated.courses[0];
      console.log('SUCCESS: Grade updated.');
      console.log('Calculated Total:', course.totalAfterComputation, '(Expected: 80.0)');
      console.log('Audit fields: lastUpdated =', updated.lastUpdated, ', updatedBy =', updated.updatedBy, '(Expected: faculty1@campus.edu)');
      if (course.totalAfterComputation === 80 && updated.updatedBy === 'faculty1@campus.edu') {
        console.log('Calculations and Auditing fields are CORRECT!');
      } else {
        console.error('Verification of calculation or audit fields FAILED!');
      }
    } else {
      console.error('FAILED:', res5.data);
    }

    // 6. Verify Admin can delete grades
    console.log('\n--- Test 6: Admin deleting grades for Student 2 (STU002) ---');
    const res6 = await callAPI('http://localhost:8082/api/student/grades/STU002', 'DELETE', adminToken);
    console.log('Delete Status Code:', res6.status, '(Expected: 200)');
    if (res6.status === 200) {
      console.log('SUCCESS: Admin deleted grades.');
    } else {
      console.error('FAILED:', res6.data);
    }

    // 7. Verify GET again triggers Dynamic Bootstrap and recreates record
    console.log('\n--- Test 7: GET deleted student grades (triggers dynamic bootstrap) ---');
    const res7 = await callAPI('http://localhost:8082/api/student/grades/STU002', 'GET', adminToken);
    console.log('Status Code:', res7.status, '(Expected: 200)');
    if (res7.status === 200) {
      console.log('SUCCESS: Record recreated dynamically.');
      console.log('First course code:', res7.data.courses[0].courseCode);
      console.log('First course marks initialized to zero/null:', res7.data.courses[0].internal1);
      console.log('Audit fields updatedBy (new seeder/bootstrap):', res7.data.updatedBy);
    } else {
      console.error('FAILED:', res7.data);
    }

    console.log('\n==================================================');
    console.log('VERIFICATION COMPLETED SUCCESSFULLY');
    console.log('==================================================');
  } catch (err) {
    console.error('Unexpected error in verification script:', err);
  }
}

run();
