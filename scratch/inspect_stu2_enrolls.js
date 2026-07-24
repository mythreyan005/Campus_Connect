const { MongoClient } = require('mongodb');

async function main() {
  const uri = 'mongodb://localhost:27017/campus_connect';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('campus_connect');
    
    console.log('--- Student 2 Enrollments ---');
    const enrollments = await db.collection('course_enrollments').find({ studentId: 4 }).toArray();
    for (const e of enrollments) {
      console.log(JSON.stringify(e));
    }
  } finally {
    await client.close();
  }
}

main();
