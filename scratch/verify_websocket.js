const studentId = 'STU002';
const facultyId = 'FAC001';

function makeFrame(command, headers, body = '') {
  let frame = command + '\n';
  for (const [key, val] of Object.entries(headers)) {
    frame += `${key}:${val}\n`;
  }
  frame += '\n' + body + '\u0000';
  return frame;
}

function parseFrame(data) {
  const parts = data.split('\n\n');
  const head = parts[0].split('\n');
  const command = head[0];
  const headers = {};
  for (let i = 1; i < head.length; i++) {
    const line = head[i];
    const idx = line.indexOf(':');
    if (idx !== -1) {
      headers[line.substring(0, idx)] = line.substring(idx + 1);
    }
  }
  const body = parts.slice(1).join('\n\n').replace(/\u0000$/, '');
  return { command, headers, body };
}

async function login(email, password) {
  const res = await fetch('http://localhost:8081/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  return data.token;
}

async function triggerGradeUpdate(token) {
  console.log('Triggering REST PUT grade update for Student 2...');
  
  // Get current grades
  const getRes = await fetch(`http://localhost:8082/api/student/grades/${studentId}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const grades = await getRes.json();
  
  // Make minor update
  grades.courses[0].internal1 = 85;
  grades.courses[0].internal2 = 95;
  grades.courses[0].endSemester = 75;

  const putRes = await fetch(`http://localhost:8082/api/student/grades/${studentId}`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(grades)
  });
  console.log('PUT Response Status:', putRes.status);
}

function run() {
  console.log('==================================================');
  console.log('STARTING REAL-TIME WEBSOCKET EVENT VERIFICATION');
  console.log('==================================================');

  const ws = new WebSocket('ws://localhost:8082/ws/websocket');
  
  let studentMessageReceived = false;
  let facultyMessageReceived = false;
  let facultyToken = null;

  ws.onopen = () => {
    console.log('WebSocket connection opened.');
    // Send STOMP CONNECT
    ws.send(makeFrame('CONNECT', {
      'accept-version': '1.1,1.2',
      'heart-beat': '10000,10000'
    }));
  };

  ws.onmessage = async (event) => {
    const frame = parseFrame(event.data);
    
    if (frame.command === 'CONNECTED') {
      console.log('STOMP Connected. Subscribing to topics...');
      
      // Subscribe to Student topic
      ws.send(makeFrame('SUBSCRIBE', {
        id: 'sub-student',
        destination: `/topic/grades/${studentId}`
      }));
      console.log(`Subscribed to /topic/grades/${studentId}`);

      // Subscribe to Faculty topic
      ws.send(makeFrame('SUBSCRIBE', {
        id: 'sub-faculty',
        destination: `/topic/faculty/grades/${facultyId}`
      }));
      console.log(`Subscribed to /topic/faculty/grades/${facultyId}`);

      // Get Faculty token and trigger update
      try {
        facultyToken = await login('faculty1@campus.edu', 'FacultyPass123');
        await triggerGradeUpdate(facultyToken);
      } catch (err) {
        console.error('Error in login/update:', err);
        ws.close();
      }
    } 
    
    else if (frame.command === 'MESSAGE') {
      console.log(`\n[WebSocket Received] Destination: ${frame.headers.destination}`);
      console.log(`Body: ${frame.body}`);
      
      if (frame.headers.destination === `/topic/grades/${studentId}`) {
        studentMessageReceived = true;
      }
      if (frame.headers.destination === `/topic/faculty/grades/${facultyId}`) {
        facultyMessageReceived = true;
      }

      if (studentMessageReceived && facultyMessageReceived) {
        console.log('\nSUCCESS: Received updates on BOTH Student and Faculty topics!');
        ws.close();
      }
    }
  };

  ws.onclose = () => {
    console.log('WebSocket connection closed.');
    if (studentMessageReceived && facultyMessageReceived) {
      console.log('\n==================================================');
      console.log('WEBSOCKET VERIFICATION COMPLETED SUCCESSFULLY');
      console.log('==================================================');
      process.exit(0);
    } else {
      console.error('\n==================================================');
      console.error('WEBSOCKET VERIFICATION FAILED: Did not receive all events.');
      console.error('==================================================');
      process.exit(1);
    }
  };

  ws.onerror = (err) => {
    console.error('WebSocket Error:', err);
    ws.close();
  };

  // Add a timeout of 10 seconds to fail if no messages received
  setTimeout(() => {
    console.error('Timeout waiting for WebSocket messages.');
    ws.close();
  }, 10000);
}

run();
