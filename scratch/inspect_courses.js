const { MongoClient } = require('mongodb');

async function main() {
  const uri = 'mongodb://localhost:27017/campus_connect';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('campus_connect');
    
    console.log('--- ALL COURSES ---');
    const courses = await db.collection('courses').find().toArray();
    console.log(JSON.stringify(courses, null, 2));

  } finally {
    await client.close();
  }
}

main();
