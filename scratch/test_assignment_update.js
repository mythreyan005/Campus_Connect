const studentEmail = 'student1@campus.edu';
const studentPassword = 'StudentPass123';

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

    const headers = { 'Authorization': `Bearer ${token}` };

    console.log('\n--- FETCHING ASSIGNMENTS BEFORE UPDATE ---');
    const getRes1 = await fetch('http://localhost:8082/api/operations/student/assignments', { headers });
    const assignments1 = await getRes1.json();
    console.log(JSON.stringify(assignments1.map(a => ({
      id: a.id,
      title: a.title,
      status: a.status,
      fileName: a.fileName,
      marks: a.marks,
      feedback: a.feedback
    })), null, 2));

    // Try updating assignment with ID 1 (currently Graded)
    console.log('\n--- UPLOADING NEW PDF FOR ASSIGNMENT 1 ---');
    const updateRes = await fetch('http://localhost:8082/api/operations/student/assignments/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers
      },
      body: JSON.stringify({
        assignmentId: '1',
        fileName: 'Updated_Assignment_1.pdf',
        content: 'data:application/pdf;base64,JVBERi0xLjQKJSDi48/TCg==' // Mock base64 content
      })
    });
    console.log('Update Status:', updateRes.status);
    const updateResult = await updateRes.json();
    console.log('Update Response:', updateResult);

    console.log('\n--- FETCHING ASSIGNMENTS AFTER UPDATE ---');
    const getRes2 = await fetch('http://localhost:8082/api/operations/student/assignments', { headers });
    const assignments2 = await getRes2.json();
    console.log(JSON.stringify(assignments2.map(a => ({
      id: a.id,
      title: a.title,
      status: a.status,
      fileName: a.fileName,
      marks: a.marks,
      feedback: a.feedback
    })), null, 2));

  } catch (err) {
    console.error('Error in test:', err);
  }
}

main();
