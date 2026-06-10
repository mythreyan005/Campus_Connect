const { MongoClient } = require('mongodb');

async function main() {
  const uri = 'mongodb://localhost:27017/campus_connect';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('campus_connect');
    
    console.log('--- Checking assignment_submissions collection ---');
    const submissions = await db.collection('assignment_submissions').find({}).toArray();
    console.log(`Total submissions: ${submissions.length}`);
    
    let hasContentInSubmissions = false;
    for (const sub of submissions) {
      if (sub.content !== undefined && sub.content !== null) {
        console.log(`WARNING: Found content field in assignment_submissions for ID ${sub._id}! Value size: ${sub.content.length}`);
        hasContentInSubmissions = true;
      }
    }
    
    if (!hasContentInSubmissions) {
      console.log('SUCCESS: No content field exists in assignment_submissions database documents!');
    } else {
      console.log('FAILED: content field is stored in assignment_submissions collection.');
    }
    
    console.log('--- Checking submission_contents collection ---');
    const contents = await db.collection('submission_contents').find({}).toArray();
    console.log(`Total submission contents: ${contents.length}`);
    for (const c of contents) {
      console.log(`Content document: id=${c._id}, submissionId=${c.submissionId}, contentPrefix=${c.content ? c.content.substring(0, 50) : 'null'}... (size=${c.content ? c.content.length : 0})`);
    }
    
    if (contents.length > 0) {
      console.log('SUCCESS: Found documents in submission_contents!');
    } else {
      console.log('NO CONTENTS FOUND (yet). Submit an assignment first.');
    }
    
  } finally {
    await client.close();
  }
}

main().catch(console.error);
