import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import FamilyPage from '../components/FamilyPage.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { Plus } from '../icons.jsx';
import { TONE, TONES, className, daysAway, get, isStaff, mean, messageOf, niceDay, percent, scores, shortClass, subjectTone, todayKey, useLoad, whenText } from '../lib/school.js';
import api from '../services/api.js';
import { Badge, Button, Drawer, Empty, Field, Meter, Problem, SaveButton, Scroll, Tabs, Td, Th, Waiting, Who } from '../ui.jsx';

const VIEWS = [{ value: 'marks', name: 'Marks' }, { value: 'schedule', name: 'Schedule' }];
const useView = () => {
  const [params, setParams] = useSearchParams();
  const change = (next) => setParams((old) => { const all = new URLSearchParams(old); Object.entries(next).forEach(([key, value]) => all.set(key, value)); return all; }, { replace: true });
  return [params, change];
};

const markClass = (share) => (share < 50 ? 'bg-rose text-rose-text' : share >= 85 ? 'bg-mint text-mint-text' : 'bg-mist');

/** Marks for one paper. Only changed rows are sent. */
function MarkEntry({ exam, students, grades, onSaved }) {
  const existing = Object.fromEntries(grades.filter(({ examId }) => examId === exam._id).map((grade) => [grade.studentId, grade]));
  const [form, setForm] = useState(() => Object.fromEntries(students.map(({ _id }) => [_id, existing[_id]?.marks ?? ''])));
  const [error, setError] = useState('');
  const save = async () => {
    const changed = students.filter(({ _id }) => form[_id] !== '' && Number(form[_id]) !== existing[_id]?.marks);
    if (changed.some(({ _id }) => !(Number(form[_id]) >= 0 && Number(form[_id]) <= exam.maxMarks))) { setError(`Marks must be between 0 and ${exam.maxMarks}.`); return false; }
    setError('');
    const results = await Promise.allSettled(changed.map(({ _id }) => (existing[_id] ? api.put(`/grades/${existing[_id]._id}`, { marks: Number(form[_id]) }) : api.post('/grades', { examId: exam._id, studentId: _id, marks: Number(form[_id]) }))));
    await onSaved();
    const failed = results.filter(({ status }) => status === 'rejected').length;
    if (failed) { setError(`${failed} of ${changed.length} marks were not saved. Try again.`); return false; }
    return true;
  };
  return (
    <div className="flex flex-1 flex-col">
      <p className="-mt-3 mb-5 text-[15px] text-slate">{niceDay(exam.date)}, out of {exam.maxMarks}</p>
      <ul className="flex-1">
        {students.map((student) => (
          <li key={student._id}><label className="flex items-center justify-between gap-4 border-b border-line py-2.5"><Who name={student.name} note={student.rollNumber} /><input type="number" inputMode="numeric" min="0" max={exam.maxMarks} value={form[student._id]} onChange={(event) => setForm({ ...form, [student._id]: event.target.value })} aria-label={`Marks for ${student.name}`} className="field !w-24 text-right tabular-nums" /></label></li>
        ))}
      </ul>
      <div className="mt-6 space-y-4"><Problem>{error}</Problem><SaveButton action={save} className="w-full">Save marks</SaveButton></div>
    </div>
  );
}

function PlanExam({ classes, start, onSaved }) {
  const [form, setForm] = useState({ classId: start ?? classes[0]?._id ?? '', type: '', subject: '', date: '', maxMarks: 80 });
  const [error, setError] = useState('');
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const subjects = classes.find(({ _id }) => _id === form.classId)?.subjects ?? [];
  const save = async () => {
    if (!form.type.trim() || !form.subject.trim() || !form.date || !(Number(form.maxMarks) > 0)) { setError('Fill in the name, subject, date and marks.'); return false; }
    setError('');
    try { await api.post('/exams', { ...form, maxMarks: Number(form.maxMarks) }); await onSaved(); setForm({ ...form, subject: '', date: '' }); return true; } catch (failure) { setError(messageOf(failure, 'The exam was not added. Try again.')); return false; }
  };
  return (
    <div className="space-y-5">
      <Problem>{error}</Problem>
      <Field label="Class" as="select" value={form.classId} onChange={set('classId')}>{classes.map((room) => <option key={room._id} value={room._id}>{className(room)}</option>)}</Field>
      <Field label="Name" value={form.type} onChange={set('type')} placeholder="Unit test 2" />
      <Field label="Subject" value={form.subject} onChange={set('subject')} list="subjects" /><datalist id="subjects">{subjects.map((subject) => <option key={subject} value={subject} />)}</datalist>
      <div className="grid grid-cols-2 gap-4"><Field label="Date" type="date" value={form.date} onChange={set('date')} /><Field label="Out of" type="number" min="1" value={form.maxMarks} onChange={set('maxMarks')} /></div>
      <SaveButton action={save} busy="Adding" done="Added" className="w-full">Add exam</SaveButton>
    </div>
  );
}

/** Upcoming papers in date order, grouped by day. */
function Schedule({ exams, classes, single = false }) {
  const days = exams.filter(({ date }) => daysAway(date) >= 0).sort((a, b) => new Date(a.date) - new Date(b.date)).reduce((out, exam) => { (out[exam.date.slice(0, 10)] ??= []).push(exam); return out; }, {});
  if (!Object.keys(days).length) return <Empty>No exams are planned.</Empty>;
  return (
    <ol>
      {Object.entries(days).map(([day, papers]) => (
        <li key={day} className="grid gap-x-8 gap-y-3 border-b border-line py-4 last:border-0 md:grid-cols-[230px_1fr]">
          <div className="flex items-center gap-3.5"><Badge name={niceDay(day, { day: 'numeric' })} /><span><span className="block text-[16px] font-semibold leading-tight">{niceDay(day, { weekday: 'long' })}</span><span className="text-[13px] text-slate">{niceDay(day, { day: 'numeric', month: 'long' })}, {whenText(day)}</span></span></div>
          <ul className={`grid gap-2 ${single ? '' : 'sm:grid-cols-2 xl:grid-cols-4'}`}>
            {papers.map((exam) => { const tone = TONE[subjectTone(exam.subject)]; return <li key={exam._id} className={`rounded-xl px-4 py-2.5 ${tone.box}`}><span className="block text-[15px] font-semibold leading-tight">{exam.subject}</span><span className={`text-[13px] ${tone.text}`}>{single ? exam.type : className(classes.find(({ _id }) => _id === exam.classId))}, out of {exam.maxMarks}</span></li>; })}
          </ul>
        </li>
      ))}
    </ol>
  );
}

function StaffMarks() {
  const [params, change] = useView();
  const view = params.get('view') === 'schedule' ? 'schedule' : 'marks';
  const { data, error, reload } = useLoad(async () => {
    const [classes, students, exams, grades] = await Promise.all(['/classes', '/students', '/exams', '/grades'].map((url) => get(url)));
    return { classes: classes.sort((a, b) => className(a).localeCompare(className(b), 'en', { numeric: true })), students: students.sort((a, b) => (a.rollNumber ?? '').localeCompare(b.rollNumber ?? '')), exams, grades };
  }, []);
  const [open, setOpen] = useState(null);
  const marked = useMemo(() => (data ? scores(data.grades, data.exams) : []), [data]);
  if (error) return <Problem retry={reload}>{error}</Problem>;
  if (!data) return <div className="space-y-6"><Waiting label="Loading classes" className="h-32" /><Waiting label="Loading marks" className="h-96" /></div>;
  if (!data.classes.length) return <Empty>Add a class first. Marks belong to a class.</Empty>;

  const room = data.classes.find(({ _id }) => _id === params.get('class')) ?? data.classes[0];
  const roomExams = data.exams.filter(({ classId }) => classId === room._id);
  const types = [...new Set([...roomExams].filter(({ date }) => new Date(date) <= new Date(todayKey())).sort((a, b) => new Date(b.date) - new Date(a.date)).map(({ type }) => type))];
  const type = types.includes(params.get('exam')) ? params.get('exam') : types[0];
  const papers = roomExams.filter((exam) => exam.type === type).sort((a, b) => room.subjects.indexOf(a.subject) - room.subjects.indexOf(b.subject));
  const students = data.students.filter(({ classId }) => classId === room._id);
  const markOf = (student, exam) => marked.find((grade) => grade.studentId === student._id && grade.examId === exam._id);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs label="View" value={view} onChange={(value) => change({ view: value })} options={VIEWS} />
        <Button onClick={() => setOpen('plan')}><Plus size={18} weight={2.2} />Plan an exam</Button>
      </div>
      {view === 'schedule' ? <Schedule exams={data.exams} classes={data.classes} /> : (
        <>
          <div role="group" aria-label="Class" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {data.classes.map((group, index) => {
              const ids = data.students.filter(({ classId }) => classId === group._id).map(({ _id }) => _id);
              const tone = TONES[index % 5];
              return (
                <button key={group._id} type="button" aria-pressed={group._id === room._id} onClick={() => change({ class: group._id })} className={`press flex items-center gap-3.5 rounded-tile p-4 text-left ${TONE[tone].box} ${group._id === room._id ? 'ring-[2.5px] ring-coal' : 'hover:brightness-[0.98]'}`}>
                  <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-[13px] font-semibold max-sm:hidden">{shortClass(group)}</span>
                  <span><span className="block text-[17px] font-semibold leading-tight">{className(group)}</span><span className="text-[14px]">{ids.length} students, average {percent(mean(marked.filter(({ studentId }) => ids.includes(studentId)).map(({ share }) => share)))}</span></span>
                </button>
              );
            })}
          </div>
          {!type ? <Empty>No exams have been held for {className(room)} yet.</Empty> : (
            <section aria-label={`${className(room)} marks`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[23px]">{className(room)}, {type.toLowerCase()}</h2>
                {types.length > 1 && <Tabs label="Exam" value={type} onChange={(value) => change({ exam: value })} options={[...types].reverse().map((name) => ({ value: name, name }))} />}
              </div>
              <Scroll label="Gradebook">
                <table className="w-full min-w-[820px]">
                  <thead><tr><Th className="sticky left-0 z-10 bg-white">Student</Th>{papers.map((exam) => <Th key={exam._id} className="text-center"><button type="button" onClick={() => setOpen(exam)} className="press rounded-lg px-2 py-1 font-medium text-ink underline decoration-[#9db4ca] underline-offset-4 hover:bg-sky" aria-label={`Enter ${exam.subject} marks`}>{exam.subject}</button><span className="block text-[12.5px]">of {exam.maxMarks}</span></Th>)}<Th className="text-right">Average</Th></tr></thead>
                  <tbody>
                    {students.map((student) => { const own = papers.map((exam) => markOf(student, exam)); const average = mean(own.filter(Boolean).map(({ share }) => share)); return (
                      <tr key={student._id}>
                        <Td className="sticky left-0 z-10 bg-white !py-2"><Who name={student.name} note={student.rollNumber} /></Td>
                        {own.map((grade, index) => <Td key={papers[index]._id} className="!py-2 text-center"><span className={`inline-block min-w-16 rounded-xl px-3 py-1.5 font-medium tabular-nums ${grade ? markClass(grade.share) : 'bg-mist text-slate'}`}>{grade ? grade.marks : '-'}</span></Td>)}
                        <Td className="!py-2 text-right font-semibold tabular-nums">{average === null ? '-' : percent(average)}</Td>
                      </tr>
                    ); })}
                  </tbody>
                  <tfoot><tr><th scope="row" className="sticky left-0 bg-white pt-3 text-left text-[15px] font-medium">Class average</th>{papers.map((exam) => <td key={exam._id} className="pt-3 text-center text-[15px] font-medium tabular-nums">{percent(mean(marked.filter(({ examId }) => examId === exam._id).map(({ share }) => share)))}</td>)}<td className="pt-3 text-right text-[15px] font-semibold tabular-nums">{percent(mean(marked.filter(({ exam }) => papers.includes(exam)).map(({ share }) => share)))}</td></tr></tfoot>
                </table>
              </Scroll>
              <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[14px]"><span className="flex items-center gap-2"><span aria-hidden="true" className="size-4 rounded bg-mint" />85% or more</span><span className="flex items-center gap-2"><span aria-hidden="true" className="size-4 rounded bg-rose" />Under 50%</span><span className="text-slate">Choose a subject to enter or change marks.</span></p>
            </section>
          )}
        </>
      )}
      <Drawer open={open === 'plan'} title="Plan an exam" onClose={() => setOpen(null)}><PlanExam classes={data.classes} start={room._id} onSaved={reload} /></Drawer>
      <Drawer open={Boolean(open?._id)} title={open?._id ? `${open.subject}, ${className(room)}` : 'Marks'} onClose={() => setOpen(null)}>{open?._id && <MarkEntry exam={open} students={students} grades={data.grades} onSaved={reload} />}</Drawer>
    </div>
  );
}

function OwnMarks({ child }) {
  const [params, change] = useView();
  const view = params.get('view') === 'schedule' ? 'schedule' : 'marks';
  const groups = Object.entries(child.marks.reduce((out, grade) => { (out[grade.exam.type] ??= []).push(grade); return out; }, {})).sort(([, a], [, b]) => new Date(b[0].exam.date) - new Date(a[0].exam.date));
  return (
    <div className="space-y-8">
      <div className="flex"><Tabs label="View" value={view} onChange={(value) => change({ view: value })} options={VIEWS} /></div>
      {view === 'schedule' ? <Schedule exams={child.exams} classes={[]} single /> : groups.length === 0 ? <Empty>No marks have been entered yet.</Empty> : (
        <div className="grid gap-x-12 gap-y-10 xl:grid-cols-2">
          {groups.map(([type, marks]) => (
            <section key={type} aria-label={type}>
              <div className="mb-3 flex items-baseline justify-between gap-4"><h2 className="text-[23px]">{type}</h2><p className="text-[16px]"><span className="font-semibold">{percent(mean(marks.map(({ share }) => share)))}</span> <span className="text-slate">average</span></p></div>
              <ul>{[...marks].sort((a, b) => a.exam.subject.localeCompare(b.exam.subject)).map(({ _id, exam, marks: value, share }) => <li key={_id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-b border-line py-3.5 last:border-0"><span className="text-[16px] font-semibold">{exam.subject} <span className="ml-1 text-[14px] font-normal text-slate">{niceDay(exam.date, { day: 'numeric', month: 'short' })}</span></span><span className="text-[16px] tabular-nums"><span className="font-semibold">{value}</span> of {exam.maxMarks}</span><span className="col-span-2"><Meter value={share} tone={share < 50 ? 'rose' : 'sky'} /></span></li>)}</ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Exams() {
  const { user } = useAuth();
  return isStaff(user) ? <StaffMarks /> : <FamilyPage>{(child) => <OwnMarks child={child} />}</FamilyPage>;
}
