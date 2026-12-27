// Icons used by the app, drawn on a 24 grid with one line weight.
const icon = (...paths) => function Icon({ size = 22, weight = 1.8, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {paths.map((d) => <path key={d} d={d} />)}
    </svg>
  );
};

export const Overview = icon('M4 4h7v7H4zM13.5 4H20v7h-6.5zM4 13.5h7V20H4zM13.5 13.5H20V20h-6.5z');
export const People = icon('M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.8 19.5c.5-3.3 3-5 6.2-5s5.7 1.7 6.2 5', 'M15.5 4.9a3.5 3.5 0 0 1 0 6.2M17.5 14.9c2 .6 3.3 2.1 3.7 4.6');
export const Staff = icon('M12 4 2.5 8.5 12 13l9.5-4.5Z', 'M6.5 10.5v5c1.5 1.6 3.3 2.4 5.5 2.4s4-.8 5.5-2.4v-5M21.5 8.5v6');
export const Register = icon('M6 4.5h12A1.5 1.5 0 0 1 19.5 6v13a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V6A1.5 1.5 0 0 1 6 4.5ZM8.5 2.8v3.4M15.5 2.8v3.4', 'm8.3 13.2 2.5 2.5 5-5.2');
export const Homework = icon('M5 5.5A1.5 1.5 0 0 1 6.5 4H18v13H6.5A1.5 1.5 0 0 0 5 18.5Z', 'M5 18.5A1.5 1.5 0 0 0 6.5 20H18v-3M9 8.5h5');
export const Marks = icon('M4.5 20V11.5h3.7V20ZM10.2 20V4.5h3.7V20ZM15.9 20v-6h3.7v6Z');
export const Timetable = icon('M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17Z', 'M12 7.3V12l3.2 2');
export const News = icon('M4 10v4a1.5 1.5 0 0 0 1.5 1.5H8L16 20V4L8 8.5H5.5A1.5 1.5 0 0 0 4 10Z', 'M19 9.5a3.5 3.5 0 0 1 0 5M8 15.5V19h2.5v-2');
export const Person = icon('M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.5c.6-4 3.5-6 7.5-6s6.9 2 7.5 6');
export const Exit = icon('M13.5 5V4H5v16h8.5v-1', 'M20 12H9.5M13 8.5 9.5 12l3.5 3.5');
export const Search = icon('M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Z', 'm20 20-4.8-4.8');
export const Bell = icon('M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15Z', 'M10 20.5h4');
export const Down = icon('m6 9.5 6 6 6-6');
export const Next = icon('m9.5 6 6 6-6 6');
export const Plus = icon('M12 5v14M5 12h14');
export const Close = icon('m6 6 12 12M18 6 6 18');
export const Bin = icon('M4 6.5h16M9 6.5V4h6v2.5M6 6.5 7 20h10l1-13.5');
export const More = icon('M5 7h14M5 12h14M5 17h14');
export const Tick = ({ size = 18, drawn = false }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path className={drawn ? 'draw' : ''} d="m4.5 12.5 5 5L19.5 7" /></svg>
);
