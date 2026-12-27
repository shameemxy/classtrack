import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AttendanceTile from '../components/AttendanceTile.jsx';
import FamilyPage from '../components/FamilyPage.jsx';
import Matrix from '../components/Matrix.jsx';
import StudentView from '../components/StudentView.jsx';
import WeekGrid from '../components/WeekGrid.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { LOW, TONES, byStudent, className, dayKey, daysAway, get, isLow, mean, niceDay, percent, presence, registerDay, scores, shortClass, todayKey, useLoad, whenText } from '../lib/school.js';
import { Meter, NextCard, Problem, Scroll, Select, Tag, Td, Th, Tile, Waiting, Who, buttonClass } from '../ui.jsx';

const statusesOf = (days) => days.flatMap(({ records }) => records.map(({ status }) => status));

function AdminOverview() {
  const { data, error, reload } = useLoad(async () => {
    const [students, teachers, classes, days, exams, grades, lessons] = await Promise.all(['/students', '/teachers', '/classes', '/attendance', '/exams', '/grades', '/timetables'].map((url) => get(url)));
    return { students, teachers, classes: classes.sort((a, b) => className(a).localeCompare(className(b), 'en', { numeric: true })), days, marked: scores(grades, exams), exams, lessons };
  }, []);
  const [room, setRoom] = useState('all');
  const [sort, setSort] = useState('presence');
  const rows = useMemo(() => {
    if (!data) return [];
    const history = byStudent(data.days);
    return data.students.map((student) => ({
      ...student,
      room: data.classes.find(({ _id }) => _id === student.classId),
      presence: presence((history[student._id] ?? []).map(({ status }) => status)),
      average: mean(data.marked.filter(({ studentId }) => studentId === student._id).map(({ share }) => share))
    })).filter((student) => (room === 'all' || student.classId === room) && student[sort] !== null).sort((a, b) => a[sort] - b[sort]);
  }, [data, room, sort]);

  if (error) return <Problem retry={reload}>{error}</Problem>;
  if (!data) return <div className="grid gap-7 xl:grid-cols-[390px_1fr]"><Waiting label="Loading attendance" /><Waiting label="Loading classes" /><Waiting label="Loading students" className="h-80 xl:col-span-2" /></div>;

  const next = data.exams.filter(({ date }) => daysAway(date) >= 0).sort((a, b) => new Date(a.date) - new Date(b.date))[0];
  const low = rows.filter((student) => isLow(student[sort], sort)).length;
  const load = data.teachers.map((teacher) => ({ name: teacher.userId?.name ?? 'No name', subjects: teacher.subjects.join(', '), count: data.lessons.filter(({ teacherId }) => teacherId?._id === teacher._id).length })).sort((a, b) => b.count - a.count);
  const most = Math.max(1, ...load.map(({ count }) => count));

  return (
    <div className="space-y-9">
      <div className="grid gap-x-7 gap-y-9 xl:grid-cols-[390px_1fr]">
        <section aria-label="Attendance"><h2 className="mb-4 text-[23px]">Attendance</h2><AttendanceTile days={data.days} label={`All ${data.students.length} students`} /></section>
        <section aria-label="Classes">
          <h2 className="mb-4 text-[23px]">Classes</h2>
          <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
            {data.classes.map((group, index) => {
              const inClass = data.days.filter(({ classId }) => classId === group._id);
              const ids = data.students.filter(({ classId }) => classId === group._id).map(({ _id }) => _id);
              return (
                <Link key={group._id} to={`/exams?class=${group._id}`} className="press rounded-tile hover:brightness-[0.98]">
                  <Tile tone={TONES[index % 5]} value={className(group)} label={`${percent(presence(statusesOf(inClass)))} attendance`} badge={shortClass(group)} note={`${percent(mean(data.marked.filter(({ studentId }) => ids.includes(studentId)).map(({ share }) => share)))} average`} className="h-full !min-h-[150px] !p-4 sm:!p-5 xl:!min-h-[250px]" />
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      <div className="grid gap-x-7 gap-y-9 xl:grid-cols-[1fr_350px]">
        <section aria-label="Students to watch">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[23px]">{low === 0 ? 'Nobody is' : `${low} ${low === 1 ? 'student is' : 'students are'}`} below {LOW[sort]}%{sort === 'presence' ? ' attendance' : ' in marks'}</h2>
            <div className="flex flex-wrap gap-2.5">
              <Select label="Class" value={room} onChange={setRoom} options={[{ value: 'all', name: 'All classes' }, ...data.classes.map((group) => ({ value: group._id, name: className(group) }))]} />
              <Select label="Order by" value={sort} onChange={setSort} options={[{ value: 'presence', name: 'Lowest attendance' }, { value: 'average', name: 'Lowest marks' }]} />
            </div>
          </div>
          <Scroll label="Students to watch">
            <table className="w-full min-w-[560px]">
              <thead><tr><Th>Name</Th><Th>Guardian</Th><Th>Attendance</Th><Th className="text-right">Average mark</Th></tr></thead>
              <tbody>
                {rows.slice(0, 5).map((student) => (
                  <tr key={student._id}>
                    <Td><Link to={`/students?q=${encodeURIComponent(student.name)}`} className="block hover:underline"><Who name={student.name} note={className(student.room)} /></Link></Td>
                    <Td className="text-[15px]">{student.guardians?.[0]?.name ?? 'Not recorded'}</Td>
                    <Td className={isLow(student.presence, 'presence') ? 'font-medium text-rose-text' : ''}>{percent(student.presence)}</Td>
                    <Td className={`text-right ${isLow(student.average, 'average') ? 'font-medium text-rose-text' : ''}`}>{percent(student.average)}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Scroll>
        </section>
        <NextCard>
          {next
            ? <><h2 className="text-[27px] leading-[1.45]">{next.type} exams start <Tag>{whenText(next.date)}</Tag></h2><p className="mt-3 max-w-[16rem] text-[15px] leading-relaxed text-[#d3d8de]">The first paper is {next.subject} on {niceDay(next.date)}. {data.exams.filter(({ date }) => daysAway(date) >= 0).length} papers are on the schedule.</p><Link to="/exams?view=schedule" className={buttonClass('sky', 'mt-6')}>See the schedule</Link></>
            : <><h2 className="text-[27px] leading-tight">No exams are planned</h2><p className="mt-3 text-[15px] text-[#d3d8de]">Add dates so every class can see them.</p><Link to="/exams?view=schedule" className={buttonClass('sky', 'mt-6')}>Plan an exam</Link></>}
        </NextCard>
      </div>

      <section aria-label="Lessons per teacher">
        <h2 className="mb-4 text-[23px]">Lessons per teacher each week</h2>
        <ul className="grid gap-x-12 gap-y-4 md:grid-cols-2">{load.map(({ name, subjects, count }) => <li key={name} className="grid grid-cols-[1fr_34px] items-center gap-x-3"><span className="text-[15px] font-medium">{name} <span className="font-normal text-slate">{subjects}</span></span><span className="text-right text-[16px] font-semibold tabular-nums">{count}</span><span className="col-span-2 mt-1.5"><Meter value={(100 * count) / most} /></span></li>)}</ul>
      </section>
    </div>
  );
}

function TeacherOverview() {
  const { user } = useAuth();
  const { data, error, reload } = useLoad(async () => {
    const [teachers, classes, lessons, exams] = await Promise.all(['/teachers', '/classes', '/timetables', '/exams'].map((url) => get(url)));
    const me = teachers.find(({ userId }) => userId?._id === user.id);
    const room = classes.find(({ homeroomTeacher }) => me && homeroomTeacher === me._id) ?? classes.find(({ _id }) => me?.classesAssigned.includes(_id)) ?? classes[0];
    const [students, days] = room ? await Promise.all([get('/students', { classId: room._id }), get('/attendance', { classId: room._id })]) : [[], []];
    return { me, room, students: students.sort((a, b) => a.rollNumber.localeCompare(b.rollNumber)), days, lessons: lessons.filter(({ teacherId }) => me && teacherId?._id === me._id), exams };
  }, [user.id]);
  if (error) return <Problem retry={reload}>{error}</Problem>;
  if (!data) return <div className="grid gap-7 xl:grid-cols-[1fr_350px]"><Waiting label="Loading your week" className="h-96" /><Waiting label="Loading your class" className="h-96" /></div>;
  const { room, days, students, lessons } = data;
  const date = registerDay(days);
  const taken = days.some((day) => dayKey(day.date) === date);
  const isToday = date === todayKey();
  const weekend = !isToday && taken;
  return (
    <div className="space-y-9">
      <div className="grid gap-x-7 gap-y-9 xl:grid-cols-[1fr_350px]">
        <section aria-label="Your week"><h2 className="mb-3 text-[23px]">Your week, {lessons.length} lessons</h2><WeekGrid entries={lessons} show="class" tight /></section>
        <div className="flex flex-col gap-6">
          {room && (
            <NextCard className="flex-1">
              <h2 className="text-[27px] leading-[1.45]">{weekend ? 'No register today for' : taken ? 'Register done for' : 'Take the register for'} <Tag>{shortClass(room)}</Tag></h2>
              <p className="mt-3 max-w-[15rem] text-[15px] leading-relaxed text-[#d3d8de]">{weekend ? `It is the weekend. ${niceDay(date)} was the last register, and you can still correct it.` : taken ? `${niceDay(date)} is saved. You can still correct it.` : `${isToday ? 'Today' : niceDay(date)} is not saved yet. ${students.length} students.`}</p>
              <Link to={`/attendance?class=${room._id}&date=${date}`} className={buttonClass('sky', 'mt-6')}>{taken ? 'Open it' : 'Take it now'}</Link>
            </NextCard>
          )}
          <Tile tone="sky" value={percent(presence(statusesOf(days)))} label={`${className(room)} over ${days.length} school days`} badge={shortClass(room)} note="Your class" className="!min-h-[150px]" />
        </div>
      </div>
      {room && (
        <section aria-label="Class attendance">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="text-[23px]">{className(room)} attendance</h2><Link to={`/attendance?class=${room._id}`} className={buttonClass('line')}>Open the register</Link></div>
          <Matrix students={students} days={days} />
        </section>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  if (user.role === 'admin') return <AdminOverview />;
  if (user.role === 'teacher') return <TeacherOverview />;
  return <FamilyPage>{(child) => <StudentView child={child} />}</FamilyPage>;
}
