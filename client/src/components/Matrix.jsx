import { byStudent, dayKey, isLow, niceDay, percent, presence } from '../lib/school.js';
import { Scroll, StatusCell, StatusKey, Td, Th, Who } from '../ui.jsx';

/** Students down, school days across. `mark` adds a last column to fill in for one date. */
export default function Matrix({ students, days, mark, count = 15 }) {
  const history = byStudent(days);
  const dates = [...new Set(days.map(({ date }) => dayKey(date)))].sort().filter((date) => !mark || date !== mark.date).slice(-count);
  return (
    <>
      <Scroll label="Attendance by student and day">
        <table className="w-full" style={{ minWidth: 260 + dates.length * 38 + (mark ? 300 : 90) }}>
          <thead>
            <tr>
              <Th className="sticky left-0 z-10 bg-white">Student</Th>
              {dates.map((date) => <Th key={date} className="!px-0.5 text-center"><span className="block text-[12.5px]">{niceDay(date, { weekday: 'short' })}</span><span className="block font-medium text-ink">{niceDay(date, { day: 'numeric' })}</span></Th>)}
              <Th className="text-right">Present</Th>
              {mark && <Th className="pl-6"><span className="font-medium text-ink">{niceDay(mark.date, { weekday: 'long', day: 'numeric', month: 'long' })}</span></Th>}
            </tr>
          </thead>
          <tbody>
            {students.map((student) => {
              const own = Object.fromEntries((history[student._id] ?? []).map(({ date, status }) => [date, status]));
              const share = presence(Object.values(own));
              return (
                <tr key={student._id}>
                  <Td className="sticky left-0 z-10 bg-white !py-1.5"><Who name={student.name} note={student.rollNumber} /></Td>
                  {dates.map((date) => <Td key={date} className="!px-0.5 !py-1.5 text-center"><StatusCell status={own[date]} date={date} /></Td>)}
                  <Td className={`text-right font-medium tabular-nums ${isLow(share, 'presence') ? 'text-rose-text' : ''}`}>{share === null ? '-' : percent(share)}</Td>
                  {mark && <Td className="!py-1.5 pl-6">{mark.render(student)}</Td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Scroll>
      <div className="mt-4"><StatusKey /></div>
    </>
  );
}
