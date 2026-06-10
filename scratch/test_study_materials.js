const facultyEmail = 'faculty1@campus.edu';
const facultyPassword = 'FacultyPass123';
const studentEmail = 'student1@campus.edu';
const studentPassword = 'StudentPass123';

async function main() {
  try {
    // 1. Get tokens
    console.log('Logging in as faculty...');
    const facultyToken = await login(facultyEmail, facultyPassword);
    console.log('Faculty token obtained:', facultyToken ? 'YES' : 'NO');

    console.log('Logging in as student...');
    const studentToken = await login(studentEmail, studentPassword);
    console.log('Student token obtained:', studentToken ? 'YES' : 'NO');

    const facultyHeaders = { 'Authorization': `Bearer ${facultyToken}` };
    const studentHeaders = { 'Authorization': `Bearer ${studentToken}` };

    // 2. Upload file as faculty
    console.log('\n--- UPLOADING STUDY MATERIAL AS FACULTY ---');
    const uploadRes = await uploadFile(
      'http://localhost:8082/api/materials/upload',
      facultyToken,
      'AI-501',
      'Artificial Intelligence part- 01',
      'syllabus_ai501.pdf',
      'application/pdf',
      '%PDF-1.4 Mock PDF Study Material Content'
    );

    console.log('Upload status:', uploadRes.status);
    const materialData = await uploadRes.json();
    console.log('Uploaded Material Metadata:', JSON.stringify(materialData, null, 2));
    
    if (uploadRes.status !== 200) {
      throw new Error(`Upload failed with status ${uploadRes.status}`);
    }
    const materialId = materialData.id;
    const fileUrl = materialData.fileUrl;
    const uniqueFileName = fileUrl.substring(fileUrl.lastIndexOf('/') + 1);

    // 3. Retrieve materials for course as student
    console.log('\n--- FETCHING MATERIALS AS STUDENT ---');
    const getRes = await fetch('http://localhost:8082/api/materials/course/AI-501', {
      headers: studentHeaders
    });
    console.log('Get status:', getRes.status);
    const materialsList = await getRes.json();
    console.log('Course Materials:', JSON.stringify(materialsList, null, 2));

    // 4. Test Student Role Protection - Upload
    console.log('\n--- TESTING STUDENT ROLE PROTECTION (UPLOAD) ---');
    const studentUploadRes = await uploadFile(
      'http://localhost:8082/api/materials/upload',
      studentToken,
      'AI-501',
      'Artificial Intelligence part- 01',
      'student_hack.pdf',
      'application/pdf',
      'Should fail'
    );
    console.log('Student Upload Status (Expected 403):', studentUploadRes.status);

    // 5. Test Student Role Protection - Delete
    console.log('\n--- TESTING STUDENT ROLE PROTECTION (DELETE) ---');
    const studentDeleteRes = await fetch(`http://localhost:8082/api/materials/${materialId}`, {
      method: 'DELETE',
      headers: studentHeaders
    });
    console.log('Student Delete Status (Expected 403):', studentDeleteRes.status);

    // 6. Download file as Student
    console.log('\n--- DOWNLOADING FILE AS STUDENT ---');
    const downloadRes = await fetch(`http://localhost:8082/api/materials/download/${uniqueFileName}`, {
      headers: studentHeaders
    });
    console.log('Download Status (Expected 200):', downloadRes.status);
    const downloadContent = await downloadRes.text();
    console.log('Downloaded file starting content:', downloadContent.substring(0, 50));

    // 7. Delete file as Faculty
    console.log('\n--- DELETING FILE AS FACULTY ---');
    const deleteRes = await fetch(`http://localhost:8082/api/materials/${materialId}`, {
      method: 'DELETE',
      headers: facultyHeaders
    });
    console.log('Faculty Delete Status (Expected 200):', deleteRes.status);
    const deleteMsg = await deleteRes.json();
    console.log('Delete Response:', deleteMsg);

    // 8. Retrieve materials for course again
    console.log('\n--- FETCHING MATERIALS AFTER DELETION ---');
    const getResAfter = await fetch('http://localhost:8082/api/materials/course/AI-501', {
      headers: studentHeaders
    });
    const materialsListAfter = await getResAfter.json();
    console.log('Course Materials (Expected Empty):', JSON.stringify(materialsListAfter, null, 2));

  } catch (err) {
    console.error('Error running integration tests:', err);
  }
}

async function login(email, password) {
  const loginRes = await fetch('http://localhost:8081/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  if (loginRes.status !== 200) {
    throw new Error(`Login failed for ${email} with status ${loginRes.status}`);
  }
  const loginData = await loginRes.json();
  return loginData.token;
}

async function uploadFile(url, token, courseCode, courseName, fileName, fileType, fileContent) {
  const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
  
  // Construct body
  const parts = [];
  
  parts.push(`--${boundary}\r\nContent-Disposition: form-data; name="courseCode"\r\n\r\n${courseCode}\r\n`);
  parts.push(`--${boundary}\r\nContent-Disposition: form-data; name="courseName"\r\n\r\n${courseName}\r\n`);
  parts.push(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${fileName}"\r\nContent-Type: ${fileType}\r\n\r\n${fileContent}\r\n`);
  parts.push(`--${boundary}--\r\n`);

  const body = parts.join('');

  return fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': `multipart/form-data; boundary=${boundary}`
    },
    body: body
  });
}

main();
