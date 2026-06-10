const { MongoClient } = require('mongodb');

async function main() {
  const uri = 'mongodb://localhost:27017/campus_connect';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('campus_connect');
    
    console.log('--- ALL SUBMISSIONS ---');
    const submissions = await db.collection('assignment_submissions').find({}).toArray();
    console.log(JSON.stringify(submissions, null, 2));

    console.log('--- ALL ASSIGNMENTS ---');
    const assignments = await db.collection('assignments').find({}).toArray();
    console.log(JSON.stringify(assignments, null, 2));
    
  } finally {
    await client.close();
  }
}

main().catch(console.error);
