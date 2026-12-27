/* eslint-disable no-console */
// Adds the demo accounts and sample records that are missing. Never deletes or changes anything,
// so it is safe to run again: npm run seed:demo --prefix server
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const { connectDB } = require('../lib/db');
const User = require('../models/User');
const TeacherProfile = require('../models/TeacherProfile');
const StudentProfile = require('../models/StudentProfile');
const ClassModel = require('../models/Class');
const Announcement = require('../models/Announcement');
const Assignment = require('../models/Assignment');
const Attendance = require('../models/Attendance');
const Exam = require('../models/Exam');
const Grade = require('../models/Grade');
const Timetable = require('../models/Timetable');

dotenv.config();

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to seed: NODE_ENV is "production".');
  process.exit(1);
}

const ACCOUNTS = [
  { name: 'Admin User', email: 'admin@classtrack.dev', password: 'Admin123!', role: 'admin' },
  { name: 'John Teacher', email: 'teacher@classtrack.dev', password: 'Teacher123!', role: 'teacher' },
  { name: 'Alice Student', email: 'student@classtrack.dev', password: 'Student123!', role: 'student' },
  { name: 'Parent One', email: 'parent@classtrack.dev', password: 'Parent123!', role: 'parent' }
];

let added = 0;
const ensure = async (Model, match, values = {}) => {
  const existing = await Model.findOne(match);
  if (existing) return existing;
  added += 1;
  return Model.create({ ...match, ...values });
};

// The last `count` weekdays before today, at midnight UTC.
const recentSchoolDays = (count) => {
  const days = [];
  const day = new Date();
  day.setUTCHours(0, 0, 0, 0);
  while (days.length < count) {
    day.setUTCDate(day.getUTCDate() - 1);
    if (![0, 6].includes(day.getUTCDay())) days.push(new Date(day));
  }
  return days.reverse();
};

async function run() {
  await connectDB();

  const users = {};
  for (const { email, ...account } of ACCOUNTS) {
    users[account.role] = await ensure(User, { email }, account);
  }

  const room = await ensure(ClassModel, { name: 'Grade 8', section: 'A' }, { subjects: ['Math', 'Science', 'English'] });
  const teacher = await ensure(TeacherProfile, { userId: users.teacher._id }, {
    contact: { phone: '555-555', email: 'teacher@classtrack.dev' },
    qualifications: ['B.Ed', 'M.Sc'],
    subjects: ['Science'],
    classesAssigned: [room._id],
    homeroomDuties: 'Grade 8-A'
  });

  // Alice has a login and a linked parent. Her classmates exist so that isolation is visible.
  const alice = await ensure(StudentProfile, { userId: users.student._id }, {
    name: 'Alice Student',
    classId: room._id,
    rollNumber: '8A-01',
    contact: { phone: '555-010', email: 'student@classtrack.dev', address: '123 Street' },
    guardians: [{ name: 'Parent One', relationship: 'Mother', phone: '555-100', email: 'parent@classtrack.dev' }]
  });
  const classmates = [];
  for (const [rollNumber, name] of [['8A-02', 'Ben Dsouza'], ['8A-03', 'Fathima Rahman'], ['8A-04', 'Rohan Shetty'], ['8A-05', 'Meera Nair']]) {
    classmates.push(await ensure(StudentProfile, { rollNumber, classId: room._id }, { name }));
  }
  const students = [alice, ...classmates];

  if (!(await Attendance.exists({ classId: room._id }))) {
    const statuses = ['present', 'present', 'present', 'late', 'present', 'present', 'absent', 'present', 'present', 'excused', 'present'];
    const days = recentSchoolDays(20).map((date, d) => ({
      date,
      classId: room._id,
      teacherId: teacher._id,
      records: students.map((student, s) => ({ studentId: student._id, status: statuses[(d * 3 + s * 4) % statuses.length] }))
    }));
    await Attendance.insertMany(days);
    added += days.length;
  }

  const marks = { Math: [78, 64, 91, 55, 83], Science: [86, 71, 88, 49, 90], English: [92, 80, 76, 68, 85] };
  for (const [index, subject] of Object.keys(marks).entries()) {
    const exam = await ensure(Exam, { type: 'Midterm', subject, classId: room._id }, { date: new Date(Date.UTC(2026, 10, 9 + index)) });
    for (const [s, student] of students.entries()) {
      await ensure(Grade, { examId: exam._id, studentId: student._id }, { marks: marks[subject][s] });
    }
  }

  const slots = [['Monday', '09:00', '09:50', 'Math'], ['Monday', '10:00', '10:50', 'Science'], ['Tuesday', '09:00', '09:50', 'English'], ['Wednesday', '09:00', '09:50', 'Science'], ['Thursday', '10:00', '10:50', 'Math'], ['Friday', '09:00', '09:50', 'English']];
  for (const [dayOfWeek, startTime, endTime, subject] of slots) {
    await ensure(Timetable, { classId: room._id, dayOfWeek, startTime }, { teacherId: teacher._id, endTime, subject });
  }

  await ensure(Assignment, { title: 'Photosynthesis lab report', classId: room._id }, {
    description: 'One page: method, results and one thing you would change.',
    dueDate: new Date(Date.now() + 7 * 86400000)
  });
  await ensure(Announcement, { title: 'Parent-teacher meeting' }, {
    content: 'Grade 8 meetings are on Saturday from 10 am in the main hall.',
    targetAudience: 'all',
    createdBy: users.admin._id
  });

  console.log(`Demo data ready. ${added} record(s) added, nothing deleted.`);
}

run()
  .then(() => mongoose.disconnect())
  .catch(async (error) => {
    console.error(error);
    await mongoose.disconnect();
    process.exitCode = 1;
  });
