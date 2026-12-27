// One-click demo sign-in. Shown only when the app is built with VITE_DEMO_LOGINS=true.
// These are the public demo accounts from server/src/seed/showcase.js, never real people.
export const DEMO_ON = import.meta.env.VITE_DEMO_LOGINS === 'true';

export const DEMO = [
  { role: 'Admin', tone: 'lilac', note: 'The whole school', foot: '28 students, 6 teachers, 4 classes', people: [{ name: 'Shobha Alva', detail: 'Principal', email: 'admin@classtrack.dev', password: 'Admin123!' }] },
  { role: 'Teacher', tone: 'mint', note: 'Registers, marks, homework', people: [
    { name: 'Meera Iyer', detail: 'Maths', email: 'maths.teacher@classtrack.dev', password: 'Teacher123!' },
    { name: 'Daniel Pinto', detail: 'Science', email: 'science.teacher@classtrack.dev', password: 'Teacher123!' },
    { name: 'Ayesha Khan', detail: 'English', email: 'english.teacher@classtrack.dev', password: 'Teacher123!' }
  ] },
  { role: 'Student', tone: 'cream', note: 'Own record only', people: [
    { name: 'Aarav Shetty', detail: 'Grade 10 A', email: 'student@classtrack.dev', password: 'Student123!' },
    { name: 'Zara Rahman', detail: 'Grade 9 A', email: 'student2@classtrack.dev', password: 'Student123!' }
  ] },
  { role: 'Parent', tone: 'rose', note: 'Their children only', people: [
    { name: 'Lakshmi Shetty', detail: 'Two children', email: 'parent@classtrack.dev', password: 'Parent123!' },
    { name: 'Imtiaz Rahman', detail: 'One child', email: 'parent2@classtrack.dev', password: 'Parent123!' }
  ] }
];
