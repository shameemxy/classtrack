/* eslint-disable no-console */
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const { connectDB } = require('../lib/db');
const User = require('../models/User');
const TeacherProfile = require('../models/TeacherProfile');
const StudentProfile = require('../models/StudentProfile');
const ClassModel = require('../models/Class');
const Announcement = require('../models/Announcement');
const Exam = require('../models/Exam');
const Grade = require('../models/Grade');

dotenv.config();

// Host and database name only. Everything up to the last "@" (the credentials) is dropped.
const describeTarget = (uri = '') => {
  const address = uri.slice(uri.lastIndexOf('@') + 1).replace(/^mongodb(\+srv)?:\/\//, '');
  const [host, database] = address.split('?')[0].split('/');
  return `host "${host || 'not set'}", database "${database || 'test'}"`;
};

// Both checks run before any database connection is opened.
if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to seed: NODE_ENV is "production".');
  process.exit(1);
}

const target = describeTarget(process.env.MONGO_URI);

if (!process.argv.includes('--force')) {
  console.error(`Seeding DELETES all users, student and teacher profiles, classes, announcements,
exams and grades from ${target}.
If you are sure, run: npm run seed --prefix server -- --force`);
  process.exit(1);
}

(async function run() {
  try {
    console.log(`Seeding ${target}`);
    await connectDB();

    // Clear
    await Promise.all([
      Announcement.deleteMany({}),
      StudentProfile.deleteMany({}),
      TeacherProfile.deleteMany({}),
      ClassModel.deleteMany({}),
      Exam.deleteMany({}),
      Grade.deleteMany({}),
      User.deleteMany({})
    ]);

    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@classtrack.dev',
      password: 'Admin123!',
      role: 'admin'
    });

    const teacherUser = await User.create({
      name: 'John Teacher',
      email: 'teacher@classtrack.dev',
      password: 'Teacher123!',
      role: 'teacher'
    });

    const studentUser = await User.create({
      name: 'Alice Student',
      email: 'student@classtrack.dev',
      password: 'Student123!',
      role: 'student'
    });

    await User.create({
      name: 'Parent One',
      email: 'parent@classtrack.dev',
      password: 'Parent123!',
      role: 'parent'
    });

    const classA = await ClassModel.create({
      name: 'Grade 8',
      section: 'A',
      subjects: ['Math', 'Science', 'English']
    });

    const teacher = await TeacherProfile.create({
      userId: teacherUser._id,
      contact: { phone: '555-555', email: 'teacher@classtrack.dev' },
      qualifications: ['B.Ed', 'M.Sc'],
      subjects: ['Science'],
      classesAssigned: [classA._id],
      availability: [{ day: 'Monday', startTime: '09:00', endTime: '15:00' }],
      substitutionPreferences: ['Science'],
      homeroomDuties: 'Grade 8-A'
    });

    await ClassModel.findByIdAndUpdate(classA._id, { homeroomTeacher: teacher._id });

    const student = await StudentProfile.create({
      userId: studentUser._id,
      name: 'Alice Student',
      classId: classA._id,
      rollNumber: '8A-01',
      contact: { phone: '555-010', email: 'parent@classtrack.dev', address: '123 Street' },
      guardians: [{ name: 'Parent One', relationship: 'Mother', phone: '555-100', email: 'parent@classtrack.dev' }]
    });

    const exam = await Exam.create({
      type: 'Midterm',
      date: new Date('2025-08-15'),
      classId: classA._id,
      subject: 'Science'
    });

    await Grade.create({ examId: exam._id, studentId: student._id, marks: 86, remarks: 'Good work' });

    await Announcement.create({
      title: 'Welcome Back!',
      content: 'Classes resume next Monday.',
      targetAudience: 'all',
      createdBy: admin._id
    });

    console.log('Seed completed.');
    await mongoose.connection.close();
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})()