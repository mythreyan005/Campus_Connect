const studentEmail = 'student1@campus.edu';
const studentPassword = 'StudentPass123';

async function main() {
  try {
    console.log('Logging in as student1...');
    const loginRes = await fetch('http://localhost:8081/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: studentEmail, password: studentPassword })
    });
    const loginData = await loginRes.json();
    const token = loginData.token;
    console.log('Token obtained:', token ? 'YES' : 'NO');

    const headers = { 'Authorization': `Bearer ${token}` };

    console.log('\n--- FETCHING GRADES FROM REST API ---');
    const getRes = await fetch('http://localhost:8082/api/student/grades/STU001', { headers });
    console.log('API Status Code:', getRes.status);
    const data = await getRes.json();
    console.log('Gradesheet Metadata:');
    console.log('Student ID:', data.studentId);
    console.log('Semester:', data.semester);
    console.log('Academic Year:', data.academicYear);

    console.log('\nCourse Wise Marks & Calculated Totals:');
    console.log(JSON.stringify(data.courses.map(c => ({
      courseCode: c.courseCode,
      courseTitle: c.courseTitle,
      internal1: c.internal1,
      internal2: c.internal2,
      endSemester: c.endSemester,
      totalAfterComputation: c.totalAfterComputation,
      computedVerify: Math.round(((c.internal1 || 0) * 0.20 + (c.internal2 || 0) * 0.20 + (c.endSemester || 0) * 0.60) * 100) / 100
    })), null, 2));

  } catch (err) {
    console.error('Error running check:', err);
  }
}

main();
