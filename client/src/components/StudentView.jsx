import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { relevant } from '../lib/news.js';
import { TONE, className, daysAway, get, mean, niceDay, percent, presence, schoolDay, subjectTone, useLoad, whenText } from '../lib/school.js';
import { Badge, Empty, NextCard, Problem, StatusCell, Tag, Tile, Waiting, buttonClass } from '../ui.jsx';
import { homeworkState } from '../lib/homework.js';

/** One student's day, for the student and for a parent looking at a child. */
export default function StudentView({ child }) {
  const { user } = useAuth();
  const own = user.role === 'student';
  const { data, error, reload } = useLoad(() => Promise.all([get('/assignments', { classId: child.classId }), get('/timetables'), get('/announcements')]), [child._id]);
  const recent = child.history.slice(-15);
  const latest = useMemo(() => {
    const type = [...child.marks].sort((a, b) => new Date(b.exam.date) - new Date(a.exam.date))[0]?.exam.type;
    return { type, marks: child.marks.filter(({ exam }) => exam.type === type).sort((a, b) => a.exam.subject.localeCompare(b.exam.subject)) };
  }, [child]);
  const next = child.exams.filter(({ date }) => daysAway(date) >= 0).sort((a, b) => new Date(a.date) - new Date(b.date))[0];
  const { day, today } = schoolDay();
  const first = child.name.split(' ')[0];
  const away = recent.filter(({ status }) => status === 'absent').length;

  return (
    <div className="space-y-9">
      <div className="grid gap-x-7 gap-y-9 xl:grid-cols-[390px_1fr]">
        <section aria-label="Attendance" className="flex flex-col">
          <h2 className="mb-4 text-[23px]">Attendance</h2>
          <div className="flex min-h-[250px] flex-1 flex-col rounded-tile bg-sky p-6">
            <p className="text-[28px] font-semibold leading-tight tracking-[-0.02em]">{percent(presence(recent.map(({ status }) => status)))}</p>
            <p className="text-[14px]">{own ? 'You' : first} over the last {recent.length} school days</p>
            <div className="mt-auto grid grid-cols-5 gap-x-2 gap-y-2 pt-5">{recent.map(({ date, status }) => <span key={date} className="flex items-center gap-1.5 text-[12.5px] text-[#33475b]"><StatusCell status={status} date={date} />{niceDay(date, { day: 'numeric' })}</span>)}</div>
            <Link to="/attendance" className="mt-4 self-start text-[14px] font-medium text-sky-text underline underline-offset-4">{away ? `${away} ${away === 1 ? 'day' : 'days'} absent, see which` : 'See every day'}</Link>
          </div>
        </section>
        <section aria-label="Marks">
          <h2 className="mb-4 text-[23px]">{latest.type ? `${latest.type} marks` : 'Marks'}</h2>
          {latest.marks.length ? (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 2xl:grid-cols-5">
              {latest.marks.map(({ _id, marks, exam, share }) => <Tile key={_id} tone={subjectTone(exam.subject)} value={`${marks} of ${exam.maxMarks}`} label={exam.subject} badge={exam.subject.split(' ').map((word) => word[0]).join('')} note={percent(share)} className="!min-h-[118px] !p-4" />)}
              <Tile tone="sky" value={percent(mean(latest.marks.map(({ share }) => share)))} label="Average" badge="All" note="5 subjects" className="!min-h-[118px] !p-4 2xl:hidden" />
            </div>
          ) : <Empty>No marks have been entered yet.</Empty>}
        </section>
      </div>

      <Problem retry={reload}>{error}</Problem>
      {!data && !error && <Waiting label="Loading homework and lessons" />}
      {data && (
        <div className="grid gap-x-7 gap-y-9 xl:grid-cols-[1fr_350px]">
          <section aria-label="Homework">
            <div className="mb-3 flex items-center justify-between gap-4"><h2 className="text-[23px]">Homework</h2><Link to="/assignments" className={buttonClass('line')}>{own ? 'Hand something in' : 'See all homework'}</Link></div>
            <ul>
              {[...data[0]].sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate)).slice(0, 5).map((work) => { const state = homeworkState(work, child._id); return (
                <li key={work._id} className="flex items-center gap-4 border-b border-line py-3 last:border-0">
                  <Badge name={niceDay(work.dueDate, { day: 'numeric' })} />
                  <span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold leading-tight">{work.title}</span><span className="block truncate text-[14px] text-slate">{work.description}</span></span>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-[14px] font-medium ${TONE[state.tone].box} ${TONE[state.tone].text}`}>{state.name}</span>
                </li>
              ); })}
              {data[0].length === 0 && <Empty>No homework has been set for {className(child.room)}.</Empty>}
            </ul>
          </section>
          <NextCard>
            {next ? (
              <><h2 className="text-[27px] leading-[1.45]">{next.type} starts <Tag>{whenText(next.date)}</Tag></h2><p className="mt-3 max-w-[15rem] text-[15px] leading-relaxed text-[#d3d8de]">The first paper is {next.subject} on {niceDay(next.date)}, out of {next.maxMarks}.</p><Link to="/exams?view=schedule" className={buttonClass('sky', 'mt-6')}>See every date</Link></>
            ) : <><h2 className="text-[27px] leading-tight">No exams are planned</h2><p className="mt-3 text-[15px] text-[#d3d8de]">Dates appear here once a teacher adds them.</p></>}
          </NextCard>
          <section aria-label="Lessons">
            <h2 className="mb-4 text-[23px]">{today ? 'Lessons today' : 'Lessons on Monday'}</h2>
            <ol className="grid gap-2.5 sm:grid-cols-5">
              {data[1].filter((entry) => entry.classId?._id === child.classId && entry.dayOfWeek === day).sort((a, b) => a.startTime.localeCompare(b.startTime)).map((entry) => (
                <li key={entry._id} className={`rounded-xl px-3.5 py-3 ${TONE[subjectTone(entry.subject)].box}`}><span className="block text-[14px]">{entry.startTime}</span><span className="block text-[15px] font-semibold leading-tight">{entry.subject}</span><span className={`block text-[13px] ${TONE[subjectTone(entry.subject)].text}`}>{entry.teacherId?.userId?.name}</span></li>
              ))}
            </ol>
          </section>
          <section aria-label="News">
            <h2 className="mb-3 text-[23px]">News</h2>
            <ul>{data[2].filter((item) => relevant(item, user, [child.classId])).slice(0, 3).map((item) => <li key={item._id} className="border-b border-line py-2.5 last:border-0"><Link to="/announcements" className="text-[15px] font-semibold leading-snug hover:underline">{item.title}</Link></li>)}</ul>
          </section>
        </div>
      )}
    </div>
  );
}
