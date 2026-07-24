async function testAccessRequest() {
  try {
    console.log('Sending public access request for dummy student...');
    const requestRes = await fetch('http://localhost:8082/api/operations/public/request-access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Jane Doe',
        regNo: 'TESTSTU888',
        department: 'Computer Science and Engineering',
        semester: 'Semester VI',
        section: 'Sec A',
        email: 'janedoe@campus.edu',
        phone: '+91 99999 77777',
        address: 'Hostel C, Room 302, Campus'
      })
    });

    const requestData = await requestRes.json();
    console.log('Request response:', requestData);

    if (!requestRes.ok) {
      throw new Error('Access request failed: ' + requestData.message);
    }

    console.log('\nLogging in as admin to verify notifications...');
    const loginRes = await fetch('http://localhost:8081/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@demo.com',
        password: 'admin123'
      })
    });

    const loginData = await loginRes.json();
    if (!loginRes.ok) {
      throw new Error('Admin login failed: ' + loginData.message);
    }
    const token = loginData.token;
    console.log('Admin login successful.');

    console.log('\nFetching admin notifications...');
    const notifsRes = await fetch('http://localhost:8082/api/operations/admin/notifications', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const notifications = await notifsRes.json();
    if (!notifsRes.ok) {
      throw new Error('Failed to fetch admin notifications.');
    }

    console.log(`Found ${notifications.length} notifications.`);
    const targetNotif = notifications.find(n => n.senderEmail === 'janedoe@campus.edu');

    if (targetNotif) {
      console.log('\nSUCCESS: Found the access request notification for Jane Doe!');
      console.log('Notification Details:');
      console.log('Title:', targetNotif.title);
      console.log('Sender Name:', targetNotif.senderName);
      console.log('Recipient Email:', targetNotif.recipientEmail);
      console.log('Description:\n', targetNotif.description);

      console.log('\nMarking notification as read...');
      const readRes = await fetch('http://localhost:8082/api/operations/admin/notifications/read', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ notificationId: targetNotif.id })
      });
      const readData = await readRes.json();
      console.log('Read endpoint response:', readData);
    } else {
      console.error('\nFAILURE: Could not find the notification for Jane Doe.');
    }

  } catch (error) {
    console.error('Error during test:', error.message);
  }
}

testAccessRequest();
