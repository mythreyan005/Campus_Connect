const { MongoClient } = require('mongodb');

async function main() {
  const uri = 'mongodb://localhost:27017/campus_connect';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('campus_connect');
    
    const student = await db.collection('students').findOne({ email: /sajahan/i });
    console.log('Sajahan student:', student);
  } finally {
    await client.close();
  }
}

main();
