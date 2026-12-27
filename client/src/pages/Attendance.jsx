import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import FamilyPage from '../components/FamilyPage.jsx';
import Matrix from '../components/Matrix.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { STATUS, className, dayKey, get, isStaff, registerDay, messageOf, niceDay, percent, presence, todayKey, useLoad } from '../lib/school.js';
import api from '../services/api.js';
import { Button, Empty, Problem, SaveButton, Scroll, Select, StatusCell, StatusKey, Tile, Waiting } from '../ui.jsx';
import { Register } from '../icons.jsx';

const sortRooms = (rooms) => [...rooms].sort((a, b) => className(a).localeCompare(className(b), 'en', { numeric: true }));

/** Four choices for one student. Real radio buttons, so arrow keys work. */
const Choice = ({ student, value, onChange }) => (
  <fieldset className="flex gap-1.5">
    <legend className="sr-only">{student.name}</legend>
    {Object.entries(STATUS).map(([key, { letter, name, cell }]) => (
      <label key={key} title={name} className={`press grid size-10 place-items-center rounded-xl text-[15px] font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-sky-text ${value === key ? `${cell} ring-2 ring-coal` : 'bg-mist text-[#4a5562] hover:bg-sky'}`}>
        <input type="radio" className="sr-only" name={`status-${student._id}`} value={key} checked={value === key} onChange={() => onChange(key)} aria-label={name} />
        <span aria-hidden="true">{letter}</span>
      </label>
    ))}
  </fieldset>
);

function RegisterPage() {
  const [params, setParams] = useSearchParams();
  const { data: rooms, error: roomError, reload: reloadRooms } = useLoad(async () => {
    const [classes, teachers] = await Promise.all([get('/classes'), get('/teachers')]);
    return { classes: sortRooms(classes), teachers };
  }, []);
  const { user } = useAuth();
  const me = rooms?.teachers.find(({ userId }) => userId?._id === user.id);
  const room = rooms?.classes.find(({ _id }) => _id === params.get('class')) ?? rooms?.classes.find(({ homeroomTeacher }) => me && homeroomTeacher === me._id) ?? rooms?.classes[0];

  const { data, error, reload } = useLoad(async () => {
    if (!room) return null;
    const [students, days] = await Promise.all([get('/students', { classId: room._id }), get('/attendance', { classId: room._id })]);
    return { roomId: room._id, students: students.sort((a, b) => (a.rollNumber ?? '').localeCompare(b.rollNumber ?? '')), days };
  }, [room?._id]);
  const date = params.get('date') || registerDay(data?.days);
  const choose = (next) => setParams({ class: room._id, date, ...next }, { replace: true });
  const saved = data?.days.find((day) => dayKey(day.date) === date);
  const [marks, setMarks] = useState({});
  const [problem, setProblem] = useState('');
  useEffect(() => { setMarks(Object.fromEntries((saved?.records ?? []).map(({ studentId, status }) => [studentId, status]))); setProblem(''); }, [saved, date, room?._id]);

  const counts = useMemo(() => Object.keys(STATUS).map((key) => [key, Object.values(marks).filter((value) => value === key).length]), [marks]);
  if (roomError || error) return <Problem retry={roomError ? reloadRooms : reload}>{roomError || error}</Problem>;
  if (!rooms) return <Waiting label="Loading classes" className="h-96" />;
  if (!room) return <Empty>Add a class first. Registers belong to a class.</Empty>;

  const ready = data?.roomId === room._id;
  const left = ready ? data.students.filter(({ _id }) => !marks[_id]).length : 0;
  const save = async () => {
    setProblem('');
    const remarks = Object.fromEntries((saved?.records ?? []).map((record) => [record.studentId, record]));
    const records = data.students.map(({ _id }) => ({ studentId: _id, status: marks[_id], ...(remarks[_id]?.status === marks[_id] && remarks[_id].remarks && { remarks: remarks[_id].remarks }) }));
    try {
      if (saved) await api.put(`/attendance/${saved._id}`, { records });
      else await api.post('/attendance', { date, classId: room._id, records, ...(me && { teacherId: me._id }) });
      await reload();
      return true;
    } catch (failure) {
      setProblem(failure.response?.status === 409 ? 'Someone saved this register a moment ago. Their version is shown now.' : messageOf(failure, 'The register was not saved. Try again.'));
      if (failure.response?.status === 409) reload();
      return false;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2.5">
        <Select className="max-sm:flex-[1_1_40%]" label="Class" value={room._id} onChange={(value) => choose({ class: value })} options={rooms.classes.map((group) => ({ value: group._id, name: className(group) }))} />
        <label className="flex h-11 min-w-0 items-center rounded-full border max-sm:flex-[1_1_40%] border-[#c9d1db] bg-white px-4 hover:border-coal"><span className="sr-only">Day</span><input type="date" value={date} max={todayKey()} onChange={(event) => event.target.value && choose({ date: event.target.value })} className="w-full min-w-0 bg-transparent text-[15px] font-medium outline-none" /></label>
        <Button tone="line" disabled={!ready} onClick={() => setMarks(Object.fromEntries(data.students.map(({ _id }) => [_id, marks[_id] ?? 'present'])))}>Mark the rest present</Button>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 max-sm:contents sm:ml-auto">
          <p className="text-[15px] text-slate max-sm:order-last max-sm:w-full" role="status">{!ready ? '' : left ? `${left} still to mark` : counts.filter(([, count]) => count).map(([key, count]) => `${count} ${key}`).join(', ')}</p>
          <SaveButton key={`${room._id} ${date}`} action={save} disabled={!ready || left > 0 || !data.students.length}>{saved ? 'Save changes' : 'Save register'}</SaveButton>
        </div>
      </div>
      <Problem>{problem}</Problem>
      {!ready ? <Waiting label="Loading the register" className="h-[420px]" /> : data.students.length === 0 ? <Empty>No students are in {className(room)} yet.</Empty> : (
        <>
          <div className="max-lg:hidden"><Matrix students={data.students} days={data.days} count={10} mark={{ date, render: (student) => <Choice student={student} value={marks[student._id]} onChange={(status) => setMarks((old) => ({ ...old, [student._id]: status }))} /> }} /></div>
          <div className="lg:hidden">
            <h2 className="mb-2 text-[20px]">{niceDay(date, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
            <ul>{data.students.map((student) => <li key={student._id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line py-3 last:border-0"><span><span className="block text-[16px] font-semibold leading-tight">{student.name}</span><span className="text-[13px] text-slate">{student.rollNumber}</span></span><SmallChoice student={student} value={marks[student._id]} onChange={(status) => setMarks((old) => ({ ...old, [student._id]: status }))} /></li>)}</ul>
            <div className="mt-4"><StatusKey /></div>
          </div>
        </>
      )}
    </div>
  );
}
const SmallChoice = ({ student, value, onChange }) => (
  <div role="group" aria-label={student.name} className="flex gap-1.5">{Object.entries(STATUS).map(([key, { letter, name, cell }]) => <button key={key} type="button" aria-label={name} aria-pressed={value === key} onClick={() => onChange(key)} className={`press size-11 rounded-xl text-[15px] font-semibold ${value === key ? `${cell} ring-2 ring-coal` : 'bg-mist text-[#4a5562]'}`}>{letter}</button>)}</div>
);

function History({ child }) {
  const { user } = useAuth();
  const statuses = child.history.map(({ status }) => status);
  const count = (key) => statuses.filter((status) => status === key).length;
  if (!statuses.length) return <Empty>No registers have been taken yet.</Empty>;
  const weeks = child.history.reduce((out, day) => {
    const time = new Date(day.date);
    const monday = new Date(time.getTime() - ((time.getUTCDay() + 6) % 7) * 86400000).toISOString().slice(0, 10);
    (out[monday] ??= {})[time.getUTCDay()] = day;
    return out;
  }, {});
  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_300px]">
      <section aria-label="Every school day">
        <h2 className="mb-4 text-[23px]">{user.role === 'student' ? 'Your last' : `${child.name.split(' ')[0]}'s last`} {statuses.length} school days</h2>
        <Scroll label="School days by week">
          <table className="w-full min-w-[440px]">
            <thead><tr>{['Week of', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((name) => <th key={name} scope="col" className="pb-3 text-left text-[14px] font-normal text-slate">{name}</th>)}</tr></thead>
            <tbody>{Object.keys(weeks).sort().reverse().map((monday) => <tr key={monday}><th scope="row" className="py-2 text-left text-[16px] font-semibold">{niceDay(monday, { day: 'numeric', month: 'long' })}</th>{[1, 2, 3, 4, 5].map((day) => <td key={day} className="py-2">{weeks[monday][day] ? <span className="inline-flex items-center gap-2 text-[14px]"><StatusCell status={weeks[monday][day].status} date={weeks[monday][day].date} /><span className="max-sm:hidden">{STATUS[weeks[monday][day].status].name}</span></span> : <span className="text-[14px] text-slate">No register</span>}</td>)}</tr>)}</tbody>
          </table>
        </Scroll>
      </section>
      <div className="grid content-start gap-4 sm:grid-cols-2 xl:grid-cols-1">
        <Tile tone="sky" icon={Register} value={percent(presence(statuses))} label="Attendance" note={`${count('present') + count('late')} days in school`} />
        <div className="rounded-tile bg-cream p-5"><p className="text-[16px] font-semibold">Late {count('late')}, absent {count('absent')}, excused {count('excused')}</p><p className="mt-1.5 text-[14px] leading-relaxed">Excused days do not lower the percentage. Late counts as in school.</p></div>
      </div>
    </div>
  );
}

export default function Attendance() {
  const { user } = useAuth();
  return isStaff(user) ? <RegisterPage /> : <FamilyPage>{(child) => <History child={child} />}</FamilyPage>;
}
