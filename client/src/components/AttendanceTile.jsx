import { useMemo, useState } from 'react';
import { niceDay, percent, presence } from '../lib/school.js';

const RANGES = [[5, '1 week'], [10, '2 weeks'], [15, '3 weeks']];
const FLOOR = 60;

/** Attendance as one figure and a line of the last school days. Hover or use the arrow keys to read a day. */
export default function AttendanceTile({ days, label, className = '' }) {
  const [range, setRange] = useState(15);
  const [at, setAt] = useState(null);
  const points = useMemo(() => {
    const byDate = {};
    days.forEach(({ date, records }) => { (byDate[date] ??= []).push(...records.map(({ status }) => status)); });
    return Object.entries(byDate).sort(([a], [b]) => a.localeCompare(b)).slice(-range).map(([date, statuses]) => ({ date, value: presence(statuses), away: statuses.filter((status) => status === 'absent').length }));
  }, [days, range]);
  const all = presence(days.filter(({ date }) => points.some((point) => point.date === date)).flatMap(({ records }) => records.map(({ status }) => status)));
  const last = points.length - 1;
  const chosen = at === null ? null : points[Math.min(at, last)];
  const x = (index) => (last ? 4 + (index / last) * 92 : 50);
  const y = (value) => 100 - ((Math.max(FLOOR, value) - FLOOR) / (100 - FLOOR)) * 100;
  const line = points.map(({ value }, index) => `${index ? 'L' : 'M'}${x(index)} ${y(value)}`).join('');
  const move = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    setAt(Math.max(0, Math.min(last, Math.round((((event.clientX - box.left) / box.width - 0.04) / 0.92) * last))));
  };
  const keys = (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (step) { event.preventDefault(); setAt((value) => Math.max(0, Math.min(last, (value ?? last + 1) + step))); }
  };
  if (!points.length) return <div className={`rounded-tile bg-sky p-6 ${className}`}><p className="text-[23px] font-semibold">No registers yet</p><p className="text-[14px]">{label}</p></div>;
  return (
    <div className={`flex min-h-[250px] flex-col overflow-hidden rounded-tile bg-sky pt-6 ${className}`}>
      <div className="px-6"><p className="text-[28px] font-semibold leading-tight tracking-[-0.02em]">{percent(all)}</p><p className="text-[14px]">{label}</p></div>
      <div className="relative mt-9 flex-1" onMouseMove={move} onMouseLeave={() => setAt(null)} onKeyDown={keys} onFocus={() => setAt(last)} onBlur={() => setAt(null)} tabIndex={0} role="img" aria-label={`Attendance over ${points.length} school days, from ${percent(points[0].value)} to ${percent(points[last].value)}${chosen ? `. ${niceDay(chosen.date)}: ${percent(chosen.value)}` : ''}`}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full min-h-[84px] w-full overflow-visible" aria-hidden="true">
          <path d={`M0 ${y(points[0].value)}${line.replace('M', 'L')}L100 ${y(points[last].value)}V118H0Z`} fill="#cde4fa" />
          <path d={`M0 ${y(points[0].value)}${line.replace('M', 'L')}L100 ${y(points[last].value)}`} fill="none" stroke="#4f9be0" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          {chosen && <path d={`M${x(points.indexOf(chosen))} -14V118`} stroke="#4f9be0" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
        </svg>
        {chosen && (
          <>
            <span aria-hidden="true" className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[#4f9be0] shadow" style={{ left: `${x(points.indexOf(chosen))}%`, top: `${y(chosen.value)}%` }} />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-[calc(100%-2px)] z-10 -translate-x-1/2 whitespace-nowrap rounded-xl bg-coal px-3.5 py-2 text-center text-[13px] font-semibold text-white" style={{ left: `clamp(62px, ${x(points.indexOf(chosen))}%, calc(100% - 62px))` }}>{percent(chosen.value)}<span className="block text-[12px] font-normal text-[#d3d8de]">{niceDay(chosen.date)}, {chosen.away} absent</span></span>
          </>
        )}
      </div>
      <div role="group" aria-label="Period" className="relative flex gap-1 rounded-b-tile bg-[#cde4fa] px-4 pb-3 pt-3">
        {RANGES.map(([count, name]) => <button key={count} type="button" aria-pressed={range === count} onClick={() => { setRange(count); setAt(null); }} className={`press min-h-9 rounded-full px-3 text-[14px] ${range === count ? 'bg-white font-semibold' : 'text-[#33475b] hover:bg-white/60'}`}>{name}</button>)}
      </div>
    </div>
  );
}
