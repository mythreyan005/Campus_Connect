const { MongoClient } = require('mongodb');

async function main() {
  const uri = 'mongodb://localhost:27017/campus_connect';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('campus_connect');

    console.log('Fetching students...');
    const students = await db.collection('students').find({}).toArray();

    if (students.length === 0) {
      console.log('No students found in the "students" collection.');
      return;
    }

    for (const student of students) {
      console.log(`\n=============================================`);
      console.log(`Student: ${student.name} (Reg No: ${student.regNo || 'N/A'})`);
      console.log(`Database ID (_id): ${student._id}`);

      // 1. Fetch enrollments for the student from 'course_enrollments' collection
      // Query: { studentId: student._id }
      const enrollments = await db.collection('course_enrollments').find({ studentId: student._id }).toArray();
      console.log(`- Accessed collection 'course_enrollments': Found ${enrollments.length} enrollment record(s).`);

      let totalCredits = 0;
      const courseDetails = [];

      for (const enrollment of enrollments) {
        // 2. Fetch section from 'sections' collection
        // Query: { _id: enrollment.sectionId }
        const section = await db.collection('sections').findOne({ _id: enrollment.sectionId });
        
        if (section) {
          // 3. Fetch course from 'courses' collection
          // Query: { _id: section.courseId }
          const course = await db.collection('courses').findOne({ _id: section.courseId });
          if (course) {
            totalCredits += course.credits || 0;
            courseDetails.push(`${course.courseCode} - ${course.title} (${course.credits} credits)`);
          } else {
            courseDetails.push(`Section: ${section.sectionName} (Course details not found)`);
          }
        } else {
          courseDetails.push(`Unknown Section ID: ${enrollment.sectionId}`);
        }
      }

      console.log(`- Accessed collection 'sections' & 'courses' to resolve credits.`);
      console.log(`- Course List:`);
      courseDetails.forEach(c => console.log(`  * ${c}`));
      console.log(`- Calculated Summary (Academic Standing):`);
      console.log(`  * Total Courses: ${enrollments.length}`);
      console.log(`  * Total Credits: ${totalCredits}`);
    }

  } finally {
    await client.close();
  }
}

main().catch(console.error);
