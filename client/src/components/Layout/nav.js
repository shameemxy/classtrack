import { Homework, Marks, News, Overview, People, Person, Register, Staff, Timetable } from '../../icons.jsx';

const ALL = ['admin', 'teacher', 'student', 'parent'];
export const LINKS = [
  { to: '/dashboard', name: 'Overview', icon: Overview, roles: ALL },
  { to: '/attendance', name: 'Attendance', icon: Register, roles: ALL },
  { to: '/exams', name: 'Marks', icon: Marks, roles: ALL },
  { to: '/timetable', name: 'Timetable', icon: Timetable, roles: ALL },
  { to: '/students', name: 'Students', icon: People, roles: ['admin', 'teacher'] },
  { to: '/teachers', name: 'Teachers', icon: Staff, roles: ['admin'] },
  { to: '/assignments', name: 'Homework', icon: Homework, roles: ALL },
  { to: '/announcements', name: 'News', icon: News, roles: ALL }
];
export const TITLES = { ...Object.fromEntries(LINKS.map(({ to, name }) => [to, name])), '/profile': 'Your account', '/signup': 'Create a login' };
export const linksFor = (user) => LINKS.filter(({ roles }) => roles.includes(user?.role));
export const PersonIcon = Person;
