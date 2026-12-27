import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from '../icons.jsx';
import { TONE, className, get, messageOf, subjectTone, useLoad } from '../lib/school.js';
import api from '../services/api.js';
import { Button, Drawer, Empty, Field, Problem, SaveButton, Scroll, Td, Th, Waiting, Who, buttonClass } from '../ui.jsx';

const BLANK = { name: '', email: '', password: '', qualifications: '', subjects: '', phone: '' };
const list = (text) => text.split(',').map((word) => word.trim()).filter(Boolean);

function AddTeacher({ onSaved }) {
  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState('');
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const save = async () => {
    if (!form.name.trim() || !form.email.includes('@') || form.password.length < 6) { setError('Fill in the name, a valid email and a password of at least 6 characters.'); return false; }
    setError('');
    try {
      const { data } = await api.post('/auth/signup', { name: form.name.trim(), email: form.email.trim(), password: form.password, role: 'teacher' });
      await api.post('/teachers', { userId: data.user.id, qualifications: list(form.qualifications), subjects: list(form.subjects), contact: { phone: form.phone, email: form.email.trim() } });
      setForm(BLANK);
      await onSaved();
      return true;
    } catch (failure) { setError(messageOf(failure, 'The teacher was not added. Try again.')); return false; }
  };
  return (
    <div className="space-y-5">
      <Problem>{error}</Problem>
      <Field label="Full name" value={form.name} onChange={set('name')} />
      <Field label="Email" type="email" value={form.email} onChange={set('email')} hint="The teacher signs in with this." />
      <Field label="First password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} hint="At least 6 characters." />
      <Field label="Subjects" value={form.subjects} onChange={set('subjects')} placeholder="Maths, Physics" hint="Put a comma between subjects." />
      <Field label="Qualifications" value={form.qualifications} onChange={set('qualifications')} placeholder="M.Sc, B.Ed" />
      <Field label="Phone" type="tel" value={form.phone} onChange={set('phone')} />
      <SaveButton action={save} busy="Adding" done="Added" className="w-full">Add teacher</SaveButton>
    </div>
  );
}

export default function Teachers() {
  const { data, error, reload } = useLoad(async () => {
    const [teachers, classes, lessons] = await Promise.all(['/teachers', '/classes', '/timetables'].map((url) => get(url)));
    return { teachers: teachers.sort((a, b) => (a.userId?.name ?? '').localeCompare(b.userId?.name ?? '')), classes, lessons };
  }, []);
  const [open, setOpen] = useState(false);
  if (error) return <Problem retry={reload}>{error}</Problem>;
  if (!data) return <Waiting label="Loading teachers" className="h-96" />;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2.5"><p className="mr-auto text-[15px] text-slate">{data.teachers.length} teachers</p><Link to="/signup" className={buttonClass('line')}>Create another login</Link><Button onClick={() => setOpen(true)}><Plus size={18} weight={2.2} />Add a teacher</Button></div>
      {data.teachers.length === 0 ? <Empty>No teachers yet. Add the first one.</Empty> : (
        <Scroll label="Teachers">
          <table className="w-full min-w-[880px]">
            <thead><tr><Th>Name</Th><Th>Subjects</Th><Th>Class teacher of</Th><Th>Email</Th><Th className="text-right">Lessons a week</Th></tr></thead>
            <tbody>
              {data.teachers.map((teacher) => (
                <tr key={teacher._id}>
                  <Td><Who name={teacher.userId?.name ?? 'No name'} note={teacher.qualifications.join(', ')} /></Td>
                  <Td><span className="flex flex-wrap gap-1.5">{teacher.subjects.map((subject) => <span key={subject} className={`rounded-full px-3 py-1 text-[14px] font-medium ${TONE[subjectTone(subject)].box} ${TONE[subjectTone(subject)].text}`}>{subject}</span>)}</span></Td>
                  <Td>{data.classes.filter(({ homeroomTeacher }) => homeroomTeacher === teacher._id).map(className).join(', ') || 'None'}</Td>
                  <Td className="text-[15px]">{teacher.contact?.email || teacher.contact?.phone || 'Not recorded'}</Td>
                  <Td className="text-right font-semibold tabular-nums">{data.lessons.filter(({ teacherId }) => teacherId?._id === teacher._id).length}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      )}
      <Drawer open={open} title="Add a teacher" onClose={() => setOpen(false)}><AddTeacher onSaved={reload} /></Drawer>
    </div>
  );
}
