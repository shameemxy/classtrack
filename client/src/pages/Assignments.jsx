import { useState } from 'react';
import FamilyPage from '../components/FamilyPage.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { Plus } from '../icons.jsx';
import { homeworkState } from '../lib/homework.js';
import { TONE, className, daysAway, get, isStaff, messageOf, niceDay, shortClass, useLoad, whenText } from '../lib/school.js';
import api from '../services/api.js';
import { Badge, Button, Drawer, Empty, Field, Meter, Problem, SaveButton, Select, Waiting, Who } from '../ui.jsx';

const byDue = (a, b) => new Date(b.dueDate ?? 0) - new Date(a.dueDate ?? 0);
/** Only web addresses become links, so a stored "javascript:" address can never run. */
const safeLink = (url) => (/^https?:\/\//i.test(url ?? '') ? url : null);

function SetHomework({ classes, onSaved }) {
  const [form, setForm] = useState({ title: '', description: '', dueDate: '', classId: classes[0]?._id ?? '' });
  const [error, setError] = useState('');
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const save = async () => {
    if (!form.title.trim() || !form.classId) { setError('A title and a class are needed.'); return false; }
    setError('');
    try { await api.post('/assignments', { ...form, dueDate: form.dueDate || undefined }); await onSaved(); setForm({ ...form, title: '', description: '' }); return true; } catch (failure) { setError(messageOf(failure, 'The homework was not set. Try again.')); return false; }
  };
  return (
    <div className="space-y-5">
      <Problem>{error}</Problem>
      <Field label="Class" as="select" value={form.classId} onChange={set('classId')}>{classes.map((room) => <option key={room._id} value={room._id}>{className(room)}</option>)}</Field>
      <Field label="Title" value={form.title} onChange={set('title')} />
      <Field label="What to do" as="textarea" rows={4} value={form.description} onChange={set('description')} />
      <Field label="Due" type="date" value={form.dueDate} onChange={set('dueDate')} />
      <SaveButton action={save} busy="Setting" done="Set" className="w-full">Set homework</SaveButton>
    </div>
  );
}

function Review({ work, students, onSaved }) {
  const [entries, setEntries] = useState(() => Object.fromEntries((work.submissions ?? []).map((entry) => [entry.studentId, { grade: entry.grade ?? '', feedback: entry.feedback ?? '' }])));
  const [error, setError] = useState('');
  const handed = Object.fromEntries((work.submissions ?? []).map((entry) => [entry.studentId, entry]));
  const waiting = students.filter(({ _id }) => !handed[_id]);
  const set = (id, key) => (event) => setEntries({ ...entries, [id]: { ...entries[id], [key]: event.target.value } });
  const save = async () => {
    setError('');
    try {
      // Read again first, so work handed in while this was open is kept.
      const fresh = await get(`/assignments/${work._id}`);
      await api.put(`/assignments/${work._id}`, { submissions: fresh.submissions.map((entry) => ({ ...entry, ...entries[entry.studentId] })) });
      await onSaved();
      return true;
    } catch (failure) { setError(messageOf(failure, 'The grades were not saved. Try again.')); return false; }
  };
  return (
    <div className="space-y-7">
      <p className="-mt-3 text-[16px] leading-relaxed text-[#3c4552]">{work.description}</p>
      {students.filter(({ _id }) => handed[_id]).map((student) => (
        <div key={student._id} className="rounded-tile bg-mist p-4">
          <div className="flex items-center justify-between gap-3"><Who name={student.name} note={`Handed in ${niceDay(handed[student._id].submittedAt)}`} />{safeLink(handed[student._id].attachmentUrl) && <a href={handed[student._id].attachmentUrl} target="_blank" rel="noreferrer" className="text-[15px] font-medium text-sky-text underline underline-offset-4">Open work</a>}</div>
          <div className="mt-3 grid grid-cols-[84px_1fr] gap-2.5"><input aria-label={`Grade for ${student.name}`} placeholder="Grade" value={entries[student._id].grade} onChange={set(student._id, 'grade')} className="field" /><input aria-label={`Feedback for ${student.name}`} placeholder="Feedback" value={entries[student._id].feedback} onChange={set(student._id, 'feedback')} className="field" /></div>
        </div>
      ))}
      {waiting.length > 0 && <p className="text-[15px] leading-relaxed"><span className="font-semibold">Not handed in: </span>{waiting.map(({ name }) => name).join(', ')}</p>}
      <Problem>{error}</Problem>
      {work.submissions?.length > 0 && <SaveButton action={save} className="w-full">Save grades</SaveButton>}
    </div>
  );
}

function StaffHomework() {
  const { data, error, reload } = useLoad(async () => {
    const [work, classes, students] = await Promise.all(['/assignments', '/classes', '/students'].map((url) => get(url)));
    return { work: work.sort(byDue), classes: classes.sort((a, b) => className(a).localeCompare(className(b), 'en', { numeric: true })), students };
  }, []);
  const [room, setRoom] = useState('');
  const [open, setOpen] = useState(null);
  if (error) return <Problem retry={reload}>{error}</Problem>;
  if (!data) return <Waiting label="Loading homework" className="h-96" />;
  const shown = data.work.filter(({ classId }) => !room || classId === room);
  const groups = [['Coming up', shown.filter(({ dueDate }) => !dueDate || daysAway(dueDate) >= 0).reverse()], ['Past', shown.filter(({ dueDate }) => dueDate && daysAway(dueDate) < 0)]];
  const inRoom = (id) => data.students.filter(({ classId }) => classId === id);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-2.5"><Select label="Class" value={room} onChange={setRoom} options={[{ value: '', name: 'All classes' }, ...data.classes.map((group) => ({ value: group._id, name: className(group) }))]} /><Button className="sm:ml-auto" onClick={() => setOpen('set')}><Plus size={18} weight={2.2} />Set homework</Button></div>
      {shown.length === 0 && <Empty>No homework has been set yet.</Empty>}
      {groups.map(([name, items]) => items.length > 0 && (
        <section key={name} aria-label={name}>
          <h2 className="mb-2 text-[23px]">{name}</h2>
          <ul>{items.map((work) => { const group = data.classes.find(({ _id }) => _id === work.classId); const total = inRoom(work.classId).length; const done = new Set(work.submissions.map(({ studentId }) => studentId)).size; return (
            <li key={work._id} className="grid items-center gap-x-6 gap-y-3 border-b border-line py-3.5 last:border-0 md:grid-cols-[1fr_170px_190px_auto]">
              <span className="flex items-center gap-4"><Badge name={shortClass(group)} /><span className="min-w-0"><span className="block text-[16px] font-semibold leading-tight">{work.title}</span><span className="block text-[14px] text-slate">{className(group)}</span></span></span>
              <span className="text-[15px]">{work.dueDate ? `${name === 'Past' ? 'Was due' : 'Due'} ${whenText(work.dueDate)}` : 'No due date'}</span>
              <span className="text-[14px]">{done} of {total} handed in<span className="mt-1.5 block"><Meter value={total ? (100 * done) / total : 0} /></span></span>
              <Button tone="line" onClick={() => setOpen(work)} aria-label={`Review ${work.title}`}>Review</Button>
            </li>
          ); })}</ul>
        </section>
      ))}
      <Drawer open={open === 'set'} title="Set homework" onClose={() => setOpen(null)}><SetHomework classes={data.classes} onSaved={reload} /></Drawer>
      <Drawer open={Boolean(open?._id)} title={open?.title ?? 'Homework'} onClose={() => setOpen(null)}>{open?._id && <Review work={open} students={inRoom(open.classId)} onSaved={reload} />}</Drawer>
    </div>
  );
}

function HandIn({ work, onSaved }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const save = async () => {
    if (url && !safeLink(url)) { setError('The link must start with https://'); return false; }
    setError('');
    try { await api.post(`/assignments/${work._id}/submissions`, url ? { attachmentUrl: url } : {}); await onSaved(); return true; } catch (failure) { setError(messageOf(failure, 'It was not handed in. Try again.')); return false; }
  };
  return (
    <div className="space-y-5"><p className="-mt-3 text-[16px] leading-relaxed text-[#3c4552]">{work.description}</p><Problem>{error}</Problem><Field label="Link to your work" type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://" hint="Leave empty if you hand it in on paper." /><SaveButton action={save} busy="Handing in" done="Handed in" className="w-full">Hand in</SaveButton></div>
  );
}

function OwnHomework({ child }) {
  const { user } = useAuth();
  const { data, error, reload } = useLoad(() => get('/assignments', { classId: child.classId }), [child._id]);
  const [open, setOpen] = useState(null);
  if (error) return <Problem retry={reload}>{error}</Problem>;
  if (!data) return <Waiting label="Loading homework" className="h-96" />;
  if (!data.length) return <Empty>No homework has been set.</Empty>;
  return (
    <>
      <ul>
        {[...data].sort(byDue).map((work) => { const state = homeworkState(work, child._id); return (
          <li key={work._id} className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line py-4 last:border-0">
            <Badge name={work.dueDate ? niceDay(work.dueDate, { day: 'numeric' }) : '-'} />
            <span className="min-w-0 flex-1 basis-60"><span className="block text-[17px] font-semibold leading-tight">{work.title}</span><span className="block text-[15px] leading-relaxed text-slate">{work.description}</span>{state.mine?.feedback && <span className="mt-1 block text-[15px]">Teacher: {state.mine.feedback}</span>}</span>
            <span className={`rounded-full px-3.5 py-1.5 text-[14px] font-medium ${TONE[state.tone].box} ${TONE[state.tone].text}`}>{state.name}</span>
            {user.role === 'student' && !state.mine && <Button tone="line" onClick={() => setOpen(work)} aria-label={`Hand in ${work.title}`}>Hand in</Button>}
          </li>
        ); })}
      </ul>
      <Drawer open={Boolean(open)} title={open?.title ?? 'Homework'} onClose={() => setOpen(null)}>{open && <HandIn work={open} onSaved={reload} />}</Drawer>
    </>
  );
}

export default function Assignments() {
  const { user } = useAuth();
  return isStaff(user) ? <StaffHomework /> : <FamilyPage>{(child) => <OwnHomework child={child} />}</FamilyPage>;
}
