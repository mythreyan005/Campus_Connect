const { MongoClient } = require('mongodb');

async function run() {
  const uri = 'mongodb://localhost:27017/campus_connect';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('campus_connect');
    const sequences = await db.collection('database_sequences').find({}).toArray();
    console.log('--- SEQUENCE VALUES ---');
    console.log(JSON.stringify(sequences, null, 2));
  } catch (err) {
    console.error(err);
  } finally {
    await client.close();
  }
}

run();
