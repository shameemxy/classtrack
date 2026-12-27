import { useEffect, useRef, useState } from 'react';
import { Close, Down, Tick } from './icons.jsx';
import { STATUS, TONE, initials, niceDay } from './lib/school.js';

const BUTTON = {
  ink: 'bg-coal text-white hover:bg-black',
  sky: 'bg-sky-button text-ink hover:bg-[#a6d0fa]',
  line: 'border border-[#c9d1db] bg-white hover:border-coal',
  rose: 'bg-rose text-rose-text hover:bg-[#f6cdca]'
};
export const buttonClass = (tone = 'ink', extra = '') => `press inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-medium disabled:opacity-55 ${BUTTON[tone]} ${extra}`;
export const Button = ({ tone, className, ...rest }) => <button type="button" {...rest} className={buttonClass(tone, className)} />;

/** Runs a save, then shows a drawn tick with the finished word for a moment. */
export function SaveButton({ action, children, busy = 'Saving', done = 'Saved', tone = 'ink', className = '', ...rest }) {
  const [phase, setPhase] = useState('idle');
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const run = async () => {
    setPhase('busy');
    const ok = await action();
    setPhase(ok === false ? 'idle' : 'done');
    timer.current = setTimeout(() => setPhase('idle'), 1800);
  };
  return (
    <button type="button" {...rest} disabled={rest.disabled || phase === 'busy'} onClick={() => phase === 'idle' && run()} aria-live="polite"
      className={phase === 'done' ? `press inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-mint px-5 text-[15px] font-medium text-mint-text ${className}` : buttonClass(tone, className)}>
      {phase === 'done' && <Tick drawn />}{phase === 'busy' ? busy : phase === 'done' ? done : children}
    </button>
  );
}

export const Select = ({ label, value, onChange, options, className = '' }) => (
  <label className={`press relative inline-flex items-center rounded-full border border-[#c9d1db] bg-white hover:border-coal ${className}`}>
    <span className="sr-only">{label}</span>
    <select value={value} onChange={(event) => onChange(event.target.value)} className="h-11 w-full appearance-none rounded-full bg-transparent pl-4 pr-10 text-[15px] font-medium">
      {options.map(({ value: key, name }) => <option key={key} value={key}>{name}</option>)}
    </select>
    <Down size={17} weight={2.2} className="pointer-events-none absolute right-3.5" />
  </label>
);

export const Tabs = ({ label, value, onChange, options }) => (
  <div role="group" aria-label={label} className="flex max-w-full overflow-x-auto rounded-full bg-mist p-1">
    {options.map(({ value: key, name }) => (
      <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)} className={`press min-h-10 whitespace-nowrap rounded-full px-4 text-[15px] font-medium ${value === key ? 'bg-coal text-white' : 'text-[#3c4552] hover:bg-white'}`}>{name}</button>
    ))}
  </div>
);

export const Field = ({ label, hint, as: Tag = 'input', children, ...rest }) => (
  <label className="block">
    <span className="mb-1.5 block text-[15px] font-medium">{label}</span>
    <Tag {...rest} className="field">{children}</Tag>
    {hint && <span className="mt-1.5 block text-[13px] text-slate">{hint}</span>}
  </label>
);

/** The dark square that stands for a person or a class in every list. */
export const Badge = ({ name, tone, size = 'size-10' }) => (
  <span aria-hidden="true" className={`grid ${size} shrink-0 place-items-center rounded-[11px] text-[13px] font-semibold ${tone ? `${TONE[tone].box} ${TONE[tone].text}` : 'bg-coal text-white'}`}>{/\d/.test(name) || name.length < 4 ? name : initials(name)}</span>
);

export const Who = ({ name, note, badge, tone }) => (
  <span className="flex items-center gap-3.5 text-left">
    <Badge name={badge ?? name} tone={tone} />
    <span className="min-w-0"><span className="block text-[16px] font-semibold leading-tight">{name}</span>{note && <span className="block text-[13px] text-slate">{note}</span>}</span>
  </span>
);

/** A pastel tile: a figure, what it is, and an icon with a remark at the foot. */
export function Tile({ tone, value, label, icon: Icon, badge, note, className = '', children }) {
  return (
    <div className={`flex min-h-[176px] flex-col rounded-tile p-5 ${TONE[tone].box} ${className}`}>
      <p className="text-[23px] font-semibold leading-tight tracking-[-0.02em]">{value}</p>
      <p className="mt-0.5 text-[14px]">{label}</p>
      {children}
      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-[13px] font-semibold">{Icon ? <Icon /> : badge}</span>
        {note && <span className={`text-right text-[14px] font-medium leading-snug ${TONE[tone].text}`}>{note}</span>}
      </div>
    </div>
  );
}

/** The one dark card on a page: what to do next, with two sheets tucked behind it. */
export function NextCard({ children, className = '' }) {
  return (
    <div className={`on-dark relative pb-5 ${className}`}>
      <span aria-hidden="true" className="absolute inset-x-12 bottom-0 h-14 rounded-b-[22px] bg-[#edeef1]" />
      <span aria-hidden="true" className="absolute inset-x-6 bottom-2.5 h-14 rounded-b-[22px] bg-lilac" />
      <div className="relative isolate h-full overflow-hidden rounded-[22px] bg-coal p-7 text-white">
        <svg aria-hidden="true" viewBox="0 0 160 150" className="absolute -bottom-8 -right-12 -z-10 w-36 sm:-bottom-6 sm:-right-8 sm:w-44" fill="none" stroke="#c7bde0" strokeWidth="1.1">
          <rect x="40" y="12" width="140" height="96" rx="6" transform="rotate(-6 40 12)" /><rect x="24" y="42" width="140" height="96" rx="6" transform="rotate(-20 24 42)" /><rect x="22" y="88" width="140" height="96" rx="6" transform="rotate(-34 22 88)" />
        </svg>
        {children}
      </div>
    </div>
  );
}
export const Tag = ({ children }) => <span className="mx-1 inline-block -rotate-3 rounded-lg border-[1.5px] border-[#d5cbec] bg-coal px-2.5 pb-0.5 text-[#d5cbec] shadow-[5px_-5px_0_-1px_#d5cbec]">{children}</span>;

export const StatusCell = ({ status, date, today = false }) => {
  const info = STATUS[status];
  return (
    <span className={`inline-grid size-8 place-items-center rounded-lg text-[13px] font-semibold ${info ? info.cell : 'bg-mist text-[#5b6573]'} ${today ? 'ring-2 ring-coal' : ''}`} title={`${niceDay(date)}: ${info ? info.name : 'not taken'}`}>
      <span aria-hidden="true">{info ? info.letter : '-'}</span><span className="sr-only">{info ? info.name : 'Not taken'}</span>
    </span>
  );
};
export const StatusKey = () => (
  <p className="flex flex-wrap gap-x-5 gap-y-1.5 text-[14px]">{Object.values(STATUS).map(({ letter, name, cell }) => <span key={name} className="flex items-center gap-2"><span aria-hidden="true" className={`grid size-6 place-items-center rounded-md text-[12px] font-semibold ${cell}`}>{letter}</span>{name}</span>)}</p>
);

export const Meter = ({ value, tone = 'sky' }) => (
  <span className="block h-2 w-full rounded-full bg-[#dfe6ee]" aria-hidden="true"><span className={`block h-2 rounded-full ${{ sky: 'bg-sky-deep', mint: 'bg-[#4fa878]', rose: 'bg-[#d9675f]', lilac: 'bg-[#9a83cc]', cream: 'bg-[#cfa634]' }[tone]}`} style={{ width: `${Math.max(2, Math.min(100, value ?? 0))}%` }} /></span>
);

export function Drawer({ open, title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (open && !ref.current.open) ref.current.showModal();
    if (!open && ref.current.open) ref.current.close();
  }, [open]);
  return (
    <dialog ref={ref} className="drawer" aria-label={title} onClose={onClose} onClick={(event) => event.target === ref.current && onClose()}>
      <div className="flex min-h-full flex-col p-7">
        <div className="mb-6 flex items-start justify-between gap-4"><h2 className="text-[26px] leading-tight">{title}</h2><button type="button" onClick={onClose} aria-label="Close" className="press grid size-11 shrink-0 place-items-center rounded-full bg-mist hover:bg-sky"><Close /></button></div>
        {open && children}
      </div>
    </dialog>
  );
}

export const Problem = ({ children, retry }) => children
  ? <div role="alert" className="arrive flex flex-wrap items-center gap-4 rounded-tile bg-rose px-5 py-4 text-[15px] text-[#7a201c]"><span className="flex-1">{children}</span>{retry && <Button tone="line" onClick={retry}>Try again</Button>}</div>
  : null;
export const Empty = ({ children }) => <p className="rounded-tile bg-mist px-6 py-10 text-center text-[16px] text-[#3c4552]">{children}</p>;
export const Waiting = ({ label, className = 'h-72' }) => <div role="status" aria-label={label} className={`waiting rounded-tile ${className}`} />;

export const Th = ({ children, className = '' }) => <th scope="col" className={`whitespace-nowrap px-3 pb-3 text-left text-[14px] font-normal text-slate first:pl-0 last:pr-0 ${className}`}>{children}</th>;
export const Td = ({ children, className = '' }) => <td className={`px-3 py-2.5 text-[16px] first:pl-0 last:pr-0 ${className}`}>{children}</td>;
export const Scroll = ({ label, children, className = '' }) => <div role="region" aria-label={label} tabIndex={0} className={`slim-scroll relative overflow-x-auto pb-1 ${className}`}>{children}</div>;
