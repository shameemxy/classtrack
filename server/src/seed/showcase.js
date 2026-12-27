/* eslint-disable no-console */
// Fills a separate showcase database with a small, realistic school:
//   MONGO_URI=mongodb://127.0.0.1:27018/classtrack_showcase npm run seed:showcase --prefix server
// Safe to run again. It never deletes: it adds what is missing and moves homework and exam dates
// forward so the demo stays current. It refuses any database whose name does not end in "showcase".
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const { randomBytes } = require('node:crypto');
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

const DAY = 86400000;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const PERIODS = [['09:00', '09:45'], ['09:50', '10:35'], ['10:55', '11:40'], ['11:45', '12:30'], ['13:15', '14:00']];
const HOLIDAYS = ['12-25', '01-01', '01-26', '08-15', '10-02'];

// The five subjects of each class, in timetable order.
const CLASSES = [
  { key: '9A', name: 'Grade 9', section: 'A', subjects: ['Maths', 'Science', 'English', 'Social Science', 'Computer Science'] },
  { key: '10A', name: 'Grade 10', section: 'A', subjects: ['Maths', 'Science', 'English', 'Social Science', 'Computer Science'] },
  { key: '10B', name: 'Grade 10', section: 'B', subjects: ['Maths', 'Science', 'English', 'Social Science', 'Computer Science'] },
  { key: '11S', name: 'Grade 11', section: 'Science', subjects: ['Maths', 'Physics', 'English', 'Chemistry', 'Computer Science'] }
];

// Accounts with a password here are the demo logins. The other teachers get a random one.
const TEACHERS = [
  { key: 'maths', name: 'Meera Iyer', email: 'maths.teacher@classtrack.dev', password: 'Teacher123!', subjects: ['Maths'], classes: ['9A', '10A', '10B', '11S'], homeroom: '10A', qualifications: ['M.Sc Mathematics', 'B.Ed'] },
  { key: 'science', name: 'Daniel Pinto', email: 'science.teacher@classtrack.dev', password: 'Teacher123!', subjects: ['Science', 'Physics'], classes: ['9A', '10A', '10B', '11S'], homeroom: '11S', qualifications: ['M.Sc Physics', 'B.Ed'] },
  { key: 'english', name: 'Ayesha Khan', email: 'english.teacher@classtrack.dev', password: 'Teacher123!', subjects: ['English'], classes: ['9A', '10A', '10B', '11S'], homeroom: '9A', qualifications: ['M.A English', 'B.Ed'] },
  { key: 'social', name: 'Suresh Kamath', email: 'suresh.kamath@classtrack.dev', subjects: ['Social Science'], classes: ['9A', '10A', '10B'], homeroom: '10B', qualifications: ['M.A History', 'B.Ed'] },
  { key: 'computer', name: 'Kavya Rao', email: 'kavya.rao@classtrack.dev', subjects: ['Computer Science'], classes: ['9A', '10A', '10B', '11S'], qualifications: ['MCA'] },
  { key: 'chemistry', name: 'Nandini Shenoy', email: 'nandini.shenoy@classtrack.dev', subjects: ['Chemistry'], classes: ['11S'], qualifications: ['M.Sc Chemistry', 'B.Ed'] }
];

const PARENTS = {
  parent: { name: 'Lakshmi Shetty', email: 'parent@classtrack.dev', password: 'Parent123!', role: 'parent' },
  parent2: { name: 'Imtiaz Rahman', email: 'parent2@classtrack.dev', password: 'Parent123!', role: 'parent' }
};
const PUPILS = {
  student: { name: 'Aarav Shetty', email: 'student@classtrack.dev', password: 'Student123!', role: 'student' },
  student2: { name: 'Zara Rahman', email: 'student2@classtrack.dev', password: 'Student123!', role: 'student' }
};

// name, guardian, relationship, typical score out of 100, usual attendance out of 100
const STUDENTS = {
  '9A': [
    ['Zara Rahman', 'Imtiaz Rahman', 'Father', 88, 97, 'student2', 'parent2'],
    ['Anvi Shetty', 'Lakshmi Shetty', 'Mother', 79, 95, null, 'parent'],
    ['Rohan Dsouza', 'Maria Dsouza', 'Mother', 63, 90], ['Ishaan Bhat', 'Ganesh Bhat', 'Father', 71, 93],
    ['Fathima Noor', 'Salma Noor', 'Mother', 92, 98], ['Vihaan Pai', 'Rekha Pai', 'Mother', 48, 70], ['Tara Menon', 'Vinod Menon', 'Father', 83, 94]
  ],
  '10A': [
    ['Aarav Shetty', 'Lakshmi Shetty', 'Mother', 84, 94, 'student', 'parent'],
    ['Diya Kulkarni', 'Prakash Kulkarni', 'Father', 95, 99], ['Kabir Hegde', 'Asha Hegde', 'Mother', 58, 74],
    ['Sara Fernandes', 'Joyce Fernandes', 'Mother', 77, 92], ['Aditya Nayak', 'Mohan Nayak', 'Father', 69, 95],
    ['Nisha Poojary', 'Usha Poojary', 'Mother', 81, 96], ['Yusuf Ali', 'Hamid Ali', 'Father', 73, 89]
  ],
  '10B': [
    ['Ananya Rao', 'Deepa Rao', 'Mother', 90, 97], ['Dev Kamath', 'Ravi Kamath', 'Father', 66, 91],
    ['Mariam Sheikh', 'Rukhsana Sheikh', 'Mother', 74, 93], ['Pranav Acharya', 'Vidya Acharya', 'Mother', 52, 68],
    ['Leah Mascarenhas', 'Kevin Mascarenhas', 'Father', 86, 96], ['Arjun Salian', 'Sunita Salian', 'Mother', 61, 88], ['Ritika Jain', 'Alok Jain', 'Father', 80, 95]
  ],
  '11S': [
    ['Neha Prabhu', 'Ramesh Prabhu', 'Father', 93, 98], ['Samuel Lobo', 'Grace Lobo', 'Mother', 76, 92],
    ['Aisha Begum', 'Nazeer Ahmed', 'Father', 85, 96], ['Varun Shenoy', 'Latha Shenoy', 'Mother', 55, 76],
    ['Shreya Naik', 'Dinesh Naik', 'Father', 89, 97], ['Omkar Patil', 'Smita Patil', 'Mother', 68, 90], ['Riya Thomas', 'Jacob Thomas', 'Father', 78, 94]
  ]
};

const ASSIGNMENTS = [
  ['9A', 'Linear equations worksheet', 'Questions 1 to 20. Show every step, not only the answer.', 2],
  ['9A', 'My neighbourhood, a short essay', 'About 300 words. Describe one place you pass every day.', 5],
  ['9A', 'Draw and label a plant cell', 'Use pencil and keep the labels on one side.', -3],
  ['9A', 'Number systems practice', 'Exercise 1.3, all questions. Circle the ones you found hard.', -8],
  ['9A', 'Letter to the editor', 'Write about one change you want in your town.', -13],
  ['10A', 'Quadratic equations, set B', 'Solve by factoring first, then check two with the formula.', 1],
  ['10A', 'Light and lenses lab report', 'One page: method, results and one thing you would change.', 4],
  ['10A', 'Poster: water use in our city', 'Work in pairs. Bring one number you measured yourselves.', -2],
  ['10A', 'Write a formal letter', 'Ask the library to add one book, and say why.', -7],
  ['10A', 'Python: times table printer', 'Ask for a number and print its table up to 10.', -12],
  ['10B', 'Nationalism in India, timeline', 'Ten events with a date and one line each.', 3],
  ['10B', 'Trigonometry practice sheet', 'Questions 5 to 18. Draw the triangle each time.', 6],
  ['10B', 'Acids and bases in the kitchen', 'Test five things at home with turmeric paper.', -3],
  ['10B', 'Book review', 'One page on the last book you finished.', -9],
  ['11S', 'Projectile motion problems', 'Problems 3, 5, 8 and 11 from chapter 4.', 2],
  ['11S', 'Titration practical write-up', 'Include your readings table and the average volume.', 5],
  ['11S', 'Python: student marks program', 'Read five marks, print the average and the highest.', -4],
  ['11S', 'Sets and relations sheet', 'Questions 1 to 15 from the handout.', -10]
];

const ANNOUNCEMENTS = [
  ['Parent-teacher meeting on Saturday', 'Class teachers will be in their own classrooms from 10 am to 1 pm. Please bring the report card.', 'parents', null, 'admin', 1],
  ['Term 2 exam dates are out', 'The first paper is Maths for every class. Open Marks and choose Schedule to see all the dates.', 'all', null, 'admin', 2],
  ['Science fair entries close on Friday', 'Give your project title to Mr Pinto. Teams of two or three.', 'students', null, 'science', 3],
  ['Submit unit test marks this week', 'Please finish entering marks before the parent-teacher meeting.', 'teachers', null, 'admin', 4],
  ['Library week', 'Bring back borrowed books and take part in the reading corner at lunch.', 'all', null, 'english', 6],
  ['Bring a geometry box on Monday', 'We start constructions, so everyone needs a compass and a protractor.', 'class', '10A', 'maths', 5],
  ['Bus route 4 leaves ten minutes early', 'Road work near the bridge. Pick-up is ten minutes earlier until further notice.', 'parents', null, 'admin', 8]
];

// A repeatable number from 0 to 1 for any key, so two runs give the same school.
const roll = (key) => {
  let hash = 2166136261;
  for (const letter of key) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
  return ((hash ^ (hash >>> 13)) >>> 0) / 4294967296;
};

const midnight = (offset = 0) => {
  const day = new Date();
  day.setUTCHours(0, 0, 0, 0);
  return new Date(day.getTime() + offset * DAY);
};
const isSchoolDay = (day) => ![0, 6].includes(day.getUTCDay()) && !HOLIDAYS.includes(day.toISOString().slice(5, 10));

const schoolDays = (count, step) => {
  const days = [];
  for (let offset = step; days.length < count; offset += step) {
    const day = midnight(offset);
    if (isSchoolDay(day)) days.push(day);
  }
  return step < 0 ? days.reverse() : days;
};

let added = 0;
const ensure = async (Model, match, values = {}) => {
  const existing = await Model.findOne(match);
  if (existing) return existing;
  added += 1;
  return Model.create({ ...match, ...values });
};

async function run() {
  await connectDB();
  if (!mongoose.connection.name.endsWith('showcase')) {
    console.error(`Refusing to seed "${mongoose.connection.name}". Use a database whose name ends in "showcase".`);
    process.exitCode = 1;
    return;
  }

  const account = ({ email, name, role, password }) =>
    ensure(User, { email }, { name, role, password: password || randomBytes(24).toString('base64url') });
  const admin = await account({ name: 'Shobha Alva', email: 'admin@classtrack.dev', password: 'Admin123!', role: 'admin' });
  const people = { admin };
  for (const [key, person] of Object.entries({ ...PARENTS, ...PUPILS })) people[key] = await account(person);

  const rooms = {};
  for (const { key, name, section, subjects } of CLASSES) rooms[key] = await ensure(ClassModel, { name, section }, { subjects });

  const teacherOf = {};
  for (const teacher of TEACHERS) {
    const user = await account({ ...teacher, role: 'teacher' });
    people[teacher.key] = user;
    const room = rooms[teacher.homeroom];
    const profile = await ensure(TeacherProfile, { userId: user._id }, {
      contact: { email: teacher.email },
      qualifications: teacher.qualifications,
      subjects: teacher.subjects,
      classesAssigned: teacher.classes.map((key) => rooms[key]._id),
      homeroomDuties: room && `${room.name} ${room.section}`
    });
    for (const key of teacher.classes) for (const subject of teacher.subjects) teacherOf[`${key} ${subject}`] = profile;
    if (room && !room.homeroomTeacher) {
      room.homeroomTeacher = profile._id;
      await room.save();
    }
  }

  const students = {};
  for (const [key, list] of Object.entries(STUDENTS)) {
    students[key] = [];
    for (const [index, [name, guardian, relationship, score, presence, login, parent]] of list.entries()) {
      const rollNumber = `${key}-${String(index + 1).padStart(2, '0')}`;
      const doc = await ensure(StudentProfile, { rollNumber, classId: rooms[key]._id }, {
        name,
        userId: login ? people[login]._id : undefined,
        contact: login ? { email: PUPILS[login].email } : {},
        guardians: [{ name: guardian, relationship, email: parent && PARENTS[parent].email }]
      });
      students[key].push({ doc, score, presence });
    }
  }

  // Fifteen school days up to yesterday. Today is left for a teacher to fill in.
  for (const date of schoolDays(15, -1)) {
    for (const { key } of CLASSES) {
      const room = rooms[key];
      if (await Attendance.exists({ date, classId: room._id })) continue;
      const records = students[key].map(({ doc, presence }) => {
        const luck = roll(`a ${doc.rollNumber} ${date.toISOString().slice(0, 10)}`) * 100;
        if (luck < presence - 3) return { studentId: doc._id, status: 'present' };
        const kind = roll(`a ${date.toISOString().slice(0, 10)} ${doc.rollNumber} why`);
        return kind < 0.36 ? { studentId: doc._id, status: 'late' }
          : kind < 0.58 ? { studentId: doc._id, status: 'excused', remarks: 'Note from home' }
            : { studentId: doc._id, status: 'absent' };
      });
      await Attendance.create({ date, classId: room._id, teacherId: room.homeroomTeacher, records });
      added += 1;
    }
  }

  const upcoming = schoolDays(8, 1);
  for (const { key, subjects } of CLASSES) {
    const classId = rooms[key]._id;
    for (const [s, subject] of subjects.entries()) {
      for (const [type, maxMarks, daysAgo] of [['Unit test 1', 25, 96], ['Midterm', 80, 48]]) {
        const exam = await ensure(Exam, { type, subject, classId }, { maxMarks, date: midnight(s - daysAgo) });
        for (const { doc, score } of students[key]) {
          const swing = (roll(`${doc.rollNumber} ${subject}`) - 0.5) * 22 + (roll(`${doc.rollNumber} ${subject} ${type}`) - 0.5) * 12;
          const percent = Math.min(99, Math.max(24, score + swing + (type === 'Midterm' ? 2 : -1)));
          await ensure(Grade, { examId: exam._id, studentId: doc._id }, { marks: Math.round((percent / 100) * maxMarks) });
        }
      }
      const date = upcoming[s + 3];
      const next = await ensure(Exam, { type: 'Term 2', subject, classId }, { maxMarks: 80, date });
      if (+next.date !== +date) await Exam.updateOne({ _id: next._id }, { date });
    }

    // Shifting the subject by class and day means no teacher is ever in two rooms at once.
    for (const [d, dayOfWeek] of DAYS.entries()) {
      for (const [p, [startTime, endTime]] of PERIODS.entries()) {
        const subject = subjects[(p + d + CLASSES.findIndex((room) => room.key === key)) % 5];
        await ensure(Timetable, { classId, dayOfWeek, startTime }, { endTime, subject, teacherId: teacherOf[`${key} ${subject}`]._id });
      }
    }
  }

  for (const [key, title, description, due] of ASSIGNMENTS) {
    const dueDate = midnight(due);
    const assignment = await ensure(Assignment, { title, classId: rooms[key]._id }, {
      description,
      dueDate,
      submissions: students[key].filter(({ doc, score }) => roll(`${doc.rollNumber} ${title}`) * 100 < score - (due > 0 ? 38 : 4)).map(({ doc, score }) => ({
        studentId: doc._id,
        submittedAt: midnight(Math.min(due, 0) - 1),
        ...(due < 0 && { grade: score > 85 ? 'A' : score > 70 ? 'B' : 'C', feedback: score > 85 ? 'Clear and complete. Well done.' : 'Good effort. Read my notes on the last question.' })
      }))
    });
    if (+assignment.dueDate !== +dueDate) await Assignment.updateOne({ _id: assignment._id }, { dueDate });
  }

  for (const [title, content, targetAudience, key, author, daysAgo] of ANNOUNCEMENTS) {
    if (await Announcement.exists({ title })) continue;
    const createdAt = new Date(Date.now() - daysAgo * DAY);
    await Announcement.create({ title, content, targetAudience, classId: key ? rooms[key]._id : undefined, createdBy: people[author]._id, createdAt, updatedAt: createdAt });
    added += 1;
  }

  console.log(`Showcase school ready. ${added} record(s) added, nothing deleted.`);
}

run()
  .then(() => mongoose.disconnect())
  .catch(async (error) => {
    console.error(error);
    await mongoose.disconnect();
    process.exitCode = 1;
  });
