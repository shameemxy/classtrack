import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search } from '../icons.jsx';
import { byStudent, className, get, mean, messageOf, percent, presence, scores, useLoad } from '../lib/school.js';
import api from '../services/api.js';
import { Button, Drawer, Empty, Field, Meter, Problem, SaveButton, Scroll, Select, StatusCell, Td, Th, Waiting, Who } from '../ui.jsx';

const BLANK = { name: '', rollNumber: '', classId: '', phone: '', email: '', guardian: '', relationship: '', guardianEmail: '' };

function AddStudent({ classes, onSaved }) {
  const [form, setForm] = useState({ ...BLANK, classId: classes[0]?._id ?? '' });
  const [error, setError] = useState('');
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const save = async () => {
    if (!form.name.trim() || !form.classId) { setError('A name and a class are needed.'); return false; }
    setError('');
    const { name, rollNumber, classId, phone, email, guardian, relationship, guardianEmail } = form;
    const guardians = guardian || guardianEmail ? [{ name: guardian, relationship, email: guardianEmail.trim().toLowerCase() }] : [];
    try { await api.post('/students', { name: name.trim(), rollNumber, classId, contact: { phone, email }, guardians }); await onSaved(); setForm({ ...BLANK, classId }); return true; } catch (failure) { setError(messageOf(failure, 'The student was not added. Try again.')); return false; }
  };
  return (
    <div className="space-y-5">
      <Problem>{error}</Problem>
      <Field label="Full name" value={form.name} onChange={set('name')} />
      <div className="grid grid-cols-2 gap-4"><Field label="Class" as="select" value={form.classId} onChange={set('classId')}>{classes.map((room) => <option key={room._id} value={room._id}>{className(room)}</option>)}</Field><Field label="Roll number" value={form.rollNumber} onChange={set('rollNumber')} /></div>
      <div className="grid grid-cols-2 gap-4"><Field label="Phone" type="tel" value={form.phone} onChange={set('phone')} /><Field label="Email" type="email" value={form.email} onChange={set('email')} /></div>
      <div className="grid grid-cols-2 gap-4"><Field label="Guardian" value={form.guardian} onChange={set('guardian')} /><Field label="Relationship" value={form.relationship} onChange={set('relationship')} placeholder="Mother" /></div>
      <Field label="Guardian email" type="email" value={form.guardianEmail} onChange={set('guardianEmail')} hint="A parent login with this email sees this student." />
      <SaveButton action={save} busy="Adding" done="Added" className="w-full">Add student</SaveButton>
    </div>
  );
}

function Record({ student, room }) {
  const { data, error, reload } = useLoad(() => Promise.all([get('/grades', { studentId: student._id }), get('/exams', { classId: student.classId }), get('/attendance', { classId: student.classId })]), [student._id]);
  if (error) return <Problem retry={reload}>{error}</Problem>;
  if (!data) return <Waiting label="Loading the record" />;
  const history = byStudent(data[2])[student._id] ?? [];
  const bySubject = Object.entries(scores(data[0], data[1]).reduce((out, grade) => { (out[grade.exam.subject] ??= []).push(grade.share); return out; }, {})).sort(([a], [b]) => a.localeCompare(b));
  const guardian = student.guardians?.[0];
  return (
    <div className="space-y-8">
      <p className="-mt-3 text-[16px] text-slate">{className(room)}, roll number {student.rollNumber || 'not set'}</p>
      <section><h3 className="text-[18px]">Attendance, {percent(presence(history.map(({ status }) => status)))}</h3><div className="mt-3 flex flex-wrap gap-1.5">{history.slice(-15).map(({ date, status }) => <StatusCell key={date} status={status} date={date} />)}</div></section>
      <section><h3 className="mb-3 text-[18px]">Average marks</h3>{bySubject.length ? <ul className="space-y-3">{bySubject.map(([subject, shares]) => <li key={subject} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 text-[15px]"><span>{subject}</span><span className="font-semibold tabular-nums">{percent(mean(shares))}</span><span className="col-span-2"><Meter value={mean(shares)} tone={mean(shares) < 50 ? 'rose' : 'sky'} /></span></li>)}</ul> : <p className="text-[15px] text-slate">No marks yet.</p>}</section>
      <section className="rounded-tile bg-cream p-5"><h3 className="text-[18px]">{guardian?.name || 'No guardian recorded'}</h3><p className="mt-1 text-[15px]">{[guardian?.relationship, guardian?.phone, guardian?.email].filter(Boolean).join(', ') || 'No contact details yet.'}</p></section>
    </div>
  );
}

export default function Students() {
  const [params, setParams] = useSearchParams();
  const words = params.get('q') ?? '';
  const [text, setText] = useState(words);
  useEffect(() => setText(words), [words]);
  const roomId = params.get('class') ?? '';
  const { data, error, reload } = useLoad(async () => {
    const [students, classes] = await Promise.all([get('/students'), get('/classes')]);
    return { students, classes: classes.sort((a, b) => className(a).localeCompare(className(b), 'en', { numeric: true })) };
  }, []);
  const [open, setOpen] = useState(null);
  const change = (key, value) => setParams((old) => { const next = new URLSearchParams(old); if (value) next.set(key, value); else next.delete(key); return next; }, { replace: true });
  if (error) return <Problem retry={reload}>{error}</Problem>;
  if (!data) return <Waiting label="Loading students" className="h-96" />;
  const needle = words.toLowerCase();
  const order = data.classes.map(({ _id }) => _id);
  const rows = data.students
    .filter((student) => (!roomId || student.classId === roomId) && [student.name, student.rollNumber, student.guardians?.[0]?.name].some((value) => value?.toLowerCase().includes(needle)))
    .sort((a, b) => order.indexOf(a.classId) - order.indexOf(b.classId) || (a.rollNumber ?? '').localeCompare(b.rollNumber ?? ''));
  const roomOf = (student) => data.classes.find(({ _id }) => _id === student.classId);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2.5">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-[#c9d1db] px-4 focus-within:border-coal sm:max-w-xs"><Search size={18} /><span className="sr-only">Search by name, roll number or guardian</span><input type="search" value={text} onChange={(event) => { setText(event.target.value); change('q', event.target.value); }} placeholder="Name, roll or guardian" className="w-full min-w-0 bg-transparent text-[15px] outline-none placeholder:text-[#5b6573]" /></label>
        <Select label="Class" value={roomId} onChange={(value) => change('class', value)} options={[{ value: '', name: 'All classes' }, ...data.classes.map((room) => ({ value: room._id, name: className(room) }))]} />
        <p className="text-[15px] text-slate" role="status">{rows.length} {rows.length === 1 ? 'student' : 'students'}</p>
        <Button className="sm:ml-auto" onClick={() => setOpen('add')}><Plus size={18} weight={2.2} />Add a student</Button>
      </div>
      {rows.length === 0 ? <Empty>No student matches. Try part of the name.</Empty> : (
        <Scroll label="Students">
          <table className="w-full min-w-[720px]">
            <thead><tr><Th>Name</Th><Th>Class</Th><Th>Guardian</Th><Th>Contact</Th></tr></thead>
            <tbody>{rows.map((student) => <tr key={student._id}><Td><button type="button" onClick={() => setOpen(student)} className="press rounded-xl hover:underline"><Who name={student.name} note={student.rollNumber} /></button></Td><Td>{className(roomOf(student))}</Td><Td>{student.guardians?.[0]?.name || 'Not recorded'}<span className="block text-[13px] text-slate">{student.guardians?.[0]?.relationship}</span></Td><Td className="text-[15px]">{student.guardians?.[0]?.email || student.contact?.email || student.contact?.phone || 'Not recorded'}</Td></tr>)}</tbody>
          </table>
        </Scroll>
      )}
      <Drawer open={open === 'add'} title="Add a student" onClose={() => setOpen(null)}><AddStudent classes={data.classes} onSaved={reload} /></Drawer>
      <Drawer open={Boolean(open?._id)} title={open?.name ?? 'Student'} onClose={() => setOpen(null)}>{open?._id && <Record student={open} room={roomOf(open)} />}</Drawer>
    </div>
  );
}
