import { useState } from 'react';
import FamilyPage from '../components/FamilyPage.jsx';
import WeekGrid from '../components/WeekGrid.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { Plus } from '../icons.jsx';
import { DAYS, className, get, isStaff, messageOf, useLoad } from '../lib/school.js';
import api from '../services/api.js';
import { Button, Drawer, Empty, Field, Problem, SaveButton, Select, Waiting } from '../ui.jsx';

function AddLesson({ classes, teachers, start, onSaved }) {
  const [form, setForm] = useState({ classId: start, teacherId: '', dayOfWeek: 'Monday', startTime: '', endTime: '', subject: '' });
  const [error, setError] = useState('');
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const save = async () => {
    if (Object.values(form).some((value) => !value.trim())) { setError('Fill in every field.'); return false; }
    if (form.endTime <= form.startTime) { setError('The lesson must end after it starts.'); return false; }
    setError('');
    try { await api.post('/timetables', form); await onSaved(); setForm({ ...form, startTime: '', endTime: '' }); return true; } catch (failure) { setError(failure.response?.status === 409 ? 'This class already has a lesson at that time.' : messageOf(failure, 'The lesson was not added. Try again.')); return false; }
  };
  return (
    <div className="space-y-5">
      <Problem>{error}</Problem>
      <Field label="Class" as="select" value={form.classId} onChange={set('classId')}>{classes.map((room) => <option key={room._id} value={room._id}>{className(room)}</option>)}</Field>
      <Field label="Subject" value={form.subject} onChange={set('subject')} />
      <Field label="Teacher" as="select" value={form.teacherId} onChange={set('teacherId')}><option value="">Choose a teacher</option>{teachers.map((teacher) => <option key={teacher._id} value={teacher._id}>{teacher.userId?.name ?? 'No name'}</option>)}</Field>
      <Field label="Day" as="select" value={form.dayOfWeek} onChange={set('dayOfWeek')}>{DAYS.map((day) => <option key={day}>{day}</option>)}</Field>
      <div className="grid grid-cols-2 gap-4"><Field label="Starts" type="time" value={form.startTime} onChange={set('startTime')} /><Field label="Ends" type="time" value={form.endTime} onChange={set('endTime')} /></div>
      <SaveButton action={save} busy="Adding" done="Added" className="w-full">Add lesson</SaveButton>
    </div>
  );
}

function StaffTimetable() {
  const { user } = useAuth();
  const admin = user.role === 'admin';
  const { data, error, reload } = useLoad(async () => {
    const [lessons, classes, teachers] = await Promise.all(['/timetables', '/classes', '/teachers'].map((url) => get(url)));
    return { lessons, classes: classes.sort((a, b) => className(a).localeCompare(className(b), 'en', { numeric: true })), teachers, me: teachers.find(({ userId }) => userId?._id === user.id) };
  }, [user.id]);
  const [choice, setChoice] = useState('');
  const [open, setOpen] = useState(null);
  const [problem, setProblem] = useState('');
  if (error) return <Problem retry={reload}>{error}</Problem>;
  if (!data) return <Waiting label="Loading the timetable" className="h-96" />;
  const picked = choice || (data.me ? `teacher:${data.me._id}` : data.classes[0] && `class:${data.classes[0]._id}`);
  if (!picked) return <Empty>Add a class first. Lessons belong to a class.</Empty>;
  const [kind, id] = picked.split(':');
  const entries = data.lessons.filter((entry) => (kind === 'class' ? entry.classId?._id : entry.teacherId?._id) === id);
  const options = [
    ...(data.me ? [{ value: `teacher:${data.me._id}`, name: 'Your lessons' }] : []),
    ...data.classes.map((room) => ({ value: `class:${room._id}`, name: className(room) })),
    ...data.teachers.filter(({ _id }) => _id !== data.me?._id).map((teacher) => ({ value: `teacher:${teacher._id}`, name: teacher.userId?.name ?? 'No name' }))
  ];
  const remove = async () => {
    setProblem('');
    try { await api.delete(`/timetables/${open._id}`); await reload(); setOpen(null); return true; } catch (failure) { setProblem(messageOf(failure, 'The lesson was not removed. Try again.')); return false; }
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Select label="Whose timetable" value={picked} onChange={setChoice} options={options} />
        <p className="text-[15px] text-slate">{entries.length} lessons a week</p>
        {admin && <Button className="sm:ml-auto" onClick={() => setOpen('add')}><Plus size={18} weight={2.2} />Add a lesson</Button>}
      </div>
      <WeekGrid entries={entries} show={kind === 'class' ? 'teacher' : 'class'} onPick={admin ? (entry) => { setProblem(''); setOpen(entry); } : undefined} />
      <Drawer open={open === 'add'} title="Add a lesson" onClose={() => setOpen(null)}><AddLesson classes={data.classes} teachers={data.teachers} start={kind === 'class' ? id : data.classes[0]?._id} onSaved={reload} /></Drawer>
      <Drawer open={Boolean(open?._id)} title={open?._id ? open.subject : 'Lesson'} onClose={() => setOpen(null)}>
        {open?._id && <div className="space-y-6"><p className="text-[17px] leading-relaxed">{className(open.classId)} with {open.teacherId?.userId?.name ?? 'no teacher'}, {open.dayOfWeek} from {open.startTime} to {open.endTime}.</p><Problem>{problem}</Problem><SaveButton tone="rose" action={remove} busy="Removing" done="Removed">Remove this lesson</SaveButton></div>}
      </Drawer>
    </div>
  );
}

function OwnTimetable({ child }) {
  const { data, error, reload } = useLoad(() => get('/timetables'), []);
  if (error) return <Problem retry={reload}>{error}</Problem>;
  if (!data) return <Waiting label="Loading the timetable" className="h-96" />;
  return <WeekGrid entries={data.filter(({ classId }) => classId?._id === child.classId)} />;
}

export default function Timetable() {
  const { user } = useAuth();
  return isStaff(user) ? <StaffTimetable /> : <FamilyPage>{(child) => <OwnTimetable child={child} />}</FamilyPage>;
}
