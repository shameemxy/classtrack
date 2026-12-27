import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api.js';

export const get = (url, params) => api.get(url, { params }).then(({ data }) => data);
export const isStaff = (user) => user?.role === 'admin' || user?.role === 'teacher';
export const className = (room) => (room ? `${room.name} ${room.section}` : 'No class');
export const shortClass = (room) => (room ? `${room.name.replace('Grade ', '')} ${room.section === 'Science' ? 'Sc' : room.section}` : '');
export const initials = (name = '') => name.split(' ').map((word) => word[0]).slice(0, 2).join('').toUpperCase();
export const messageOf = (error, fallback) => (error?.response?.status < 500 && error.response.data?.message) || fallback;

/** Load data for a page: { data, error, reload }. A late answer for old inputs is dropped. */
export function useLoad(load, inputs) {
  const [state, setState] = useState({ data: null, error: '' });
  const call = useRef(0);
  const run = useCallback(async () => {
    const mine = (call.current += 1);
    try {
      const data = await load();
      if (mine === call.current) setState({ data, error: '' });
    } catch (error) {
      if (mine === call.current) setState((old) => ({ ...old, error: messageOf(error, 'This did not load. Check that the server is running, then try again.') }));
    }
    // The caller lists what the request depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, inputs);
  useEffect(() => { run(); return () => { call.current += 1; }; }, [run]);
  return { ...state, reload: run };
}

// ---- dates ----
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const DAY = 86400000;
export const dayKey = (value) => new Date(value).toISOString().slice(0, 10);
export const todayKey = () => { const now = new Date(); return dayKey(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())); };
export const niceDay = (value, options = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(value).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });
export const daysAway = (value) => Math.round((new Date(dayKey(value)) - new Date(todayKey())) / DAY);
export const whenText = (value) => {
  const days = daysAway(value);
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days === -1) return 'yesterday';
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
};
/** Today, or Monday when it is the weekend. */
export const schoolDay = () => { const name = new Date().toLocaleDateString('en-GB', { weekday: 'long' }); return DAYS.includes(name) ? { day: name, today: true } : { day: 'Monday', today: false }; };
/** The register to open: today on a school day. At the weekend, the latest one saved, or Friday. */
export const registerDay = (days = []) => {
  const today = new Date(todayKey());
  if (![0, 6].includes(today.getUTCDay())) return todayKey();
  const latest = days.map(({ date }) => dayKey(date)).sort().pop();
  return latest ?? dayKey(+today - DAY * (today.getUTCDay() || 7) + 5 * DAY);
};

// ---- attendance ----
export const STATUS = {
  present: { letter: 'P', name: 'Present', cell: 'bg-mint text-mint-text' },
  late: { letter: 'L', name: 'Late', cell: 'bg-cream text-cream-text' },
  absent: { letter: 'A', name: 'Absent', cell: 'bg-rose text-rose-text' },
  excused: { letter: 'E', name: 'Excused', cell: 'bg-lilac text-lilac-text' }
};
/** Share of days in school. Late counts as in school; excused days are left out. */
export const presence = (statuses) => {
  const counted = statuses.filter((status) => status !== 'excused');
  return counted.length ? (100 * counted.filter((status) => status !== 'absent').length) / counted.length : null;
};
/** Below these, a student is marked for a closer look. */
export const LOW = { presence: 90, average: 60 };
export const isLow = (value, kind) => value !== null && Math.round(value) < LOW[kind];
export const percent = (value) => (value === null || value === undefined ? 'None yet' : `${Math.round(value)}%`);

/** Every student's statuses, newest last: { [studentId]: [{ date, status }] } */
export const byStudent = (days) => {
  const out = {};
  [...days].sort((a, b) => new Date(a.date) - new Date(b.date)).forEach((day) => day.records.forEach(({ studentId, status }) => { (out[studentId] ??= []).push({ date: dayKey(day.date), status }); }));
  return out;
};

// ---- marks ----
export const mean = (values) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null);
/** Marks as a share of the paper, with the exam attached. */
export const scores = (grades, exams) => {
  const papers = Object.fromEntries(exams.map((exam) => [exam._id, exam]));
  return grades.filter(({ examId }) => papers[examId]).map((grade) => ({ ...grade, exam: papers[grade.examId], share: (100 * grade.marks) / papers[grade.examId].maxMarks }));
};

const SUBJECT_TONE = { Maths: 'sky', Math: 'sky', Science: 'mint', Physics: 'mint', English: 'lilac', 'Social Science': 'cream', Chemistry: 'cream', 'Computer Science': 'rose' };
export const subjectTone = (subject) => SUBJECT_TONE[subject] ?? 'sky';
export const TONE = {
  sky: { box: 'bg-sky', text: 'text-sky-text' }, lilac: { box: 'bg-lilac', text: 'text-lilac-text' }, mint: { box: 'bg-mint', text: 'text-mint-text' },
  cream: { box: 'bg-cream', text: 'text-cream-text' }, rose: { box: 'bg-rose', text: 'text-rose-text' }
};
export const TONES = ['lilac', 'mint', 'cream', 'rose', 'sky'];

/** The student's own record, or each of a parent's children, with their class. */
export async function loadFamily() {
  const [days, grades, exams, classes] = await Promise.all([get('/attendance'), get('/grades'), get('/exams'), get('/classes')]);
  const ids = [...new Set([...days.flatMap((day) => day.records.map(({ studentId }) => studentId)), ...grades.map(({ studentId }) => studentId)])];
  const profiles = await Promise.all(ids.map((id) => get(`/students/${id}`)));
  const history = byStudent(days);
  const marked = scores(grades, exams);
  return profiles.sort((a, b) => a.name.localeCompare(b.name)).map((profile) => ({
    ...profile,
    room: classes.find(({ _id }) => _id === profile.classId),
    history: history[profile._id] ?? [],
    marks: marked.filter(({ studentId }) => studentId === profile._id),
    exams: exams.filter(({ classId }) => classId === profile.classId)
  }));
}
