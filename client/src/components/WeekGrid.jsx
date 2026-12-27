import { useState } from 'react';
import { DAYS, TONE, schoolDay, shortClass, subjectTone } from '../lib/school.js';
import { Empty, Scroll } from '../ui.jsx';

/** A school week. Each lesson shows its subject and either the class or the teacher. */
export default function WeekGrid({ entries, show = 'teacher', onPick, tight = false }) {
  const { day: focus, today } = schoolDay();
  const [day, setDay] = useState(focus);
  if (!entries.length) return <Empty>No lessons are planned yet.</Empty>;
  const times = [...new Set(entries.map(({ startTime }) => startTime))].sort();
  const endOf = Object.fromEntries(entries.map(({ startTime, endTime }) => [startTime, endTime]));
  const find = (name, time) => entries.filter((entry) => entry.dayOfWeek === name && entry.startTime === time);
  const second = (entry) => (show === 'class' ? shortClass(entry.classId) : entry.teacherId?.userId?.name ?? 'No teacher');
  const lesson = (entry) => {
    const tone = TONE[subjectTone(entry.subject)];
    const body = <><span className="block text-[15px] font-semibold leading-tight">{show === 'class' ? `Grade ${second(entry)}` : entry.subject}</span><span className={`block text-[13px] ${tone.text}`}>{show === 'class' ? entry.subject : second(entry)}</span></>;
    const box = `block w-full rounded-xl px-3 text-left ${tight ? 'min-h-[54px] py-1.5' : 'min-h-[74px] py-3.5'} ${tone.box}`;
    return onPick ? <button key={entry._id} type="button" onClick={() => onPick(entry)} className={`press hover:brightness-95 ${box}`}>{body}</button> : <span key={entry._id} className={box}>{body}</span>;
  };
  return (
    <>
      <Scroll label="Week timetable" className="max-md:hidden">
        <table className="w-full min-w-[680px] table-fixed border-separate border-spacing-x-1.5 border-spacing-y-1.5">
          <thead><tr><td className="w-[62px]" />{DAYS.map((name) => <th key={name} scope="col" className="pb-1 text-left text-[14px] font-normal text-slate"><span className={name === focus && today ? 'rounded-full bg-coal px-3 py-1 font-medium text-white' : 'px-1'}>{name}</span></th>)}</tr></thead>
          <tbody>
            {times.map((time) => (
              <tr key={time}>
                <th scope="row" className="align-middle text-left text-[14px] font-medium leading-tight">{time}<span className="block text-[12.5px] font-normal text-slate">{endOf[time]}</span></th>
                {DAYS.map((name) => { const here = find(name, time); return <td key={name} className="align-middle">{here.length ? here.map(lesson) : <span className={`grid place-items-center rounded-xl bg-mist text-[13px] text-slate ${tight ? 'min-h-[54px]' : 'min-h-[74px]'}`}>Free</span>}</td>; })}
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>
      <div className="md:hidden">
        <div role="group" aria-label="Day" className="mb-3 grid grid-cols-5 gap-1 rounded-full bg-mist p-1">{DAYS.map((name) => <button key={name} type="button" aria-pressed={day === name} onClick={() => setDay(name)} className={`press relative min-h-11 rounded-full text-[14px] font-medium ${day === name ? 'bg-coal text-white' : ''}`}>{name.slice(0, 3)}<span className="sr-only">{name.slice(3)}</span></button>)}</div>
        <ul className="space-y-1.5">{times.map((time) => { const here = find(day, time); return <li key={time} className="grid grid-cols-[58px_1fr] items-center gap-2"><span className="text-[14px] font-medium">{time}</span>{here.length ? here.map(lesson) : <span className="rounded-xl bg-mist px-3 py-3 text-[14px] text-slate">Free</span>}</li>; })}</ul>
      </div>
    </>
  );
}
