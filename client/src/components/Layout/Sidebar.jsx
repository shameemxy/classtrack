import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Exit } from '../../icons.jsx';
import { linksFor } from './nav.js';

export const Mark = ({ className = 'size-14' }) => (
  <span className={`grid place-items-center rounded-[18px] bg-cream text-coal ${className}`}>
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M4 8.5 14 3.5 24 8.5 14 13.5Z" fill="currentColor" /><path d="m4 14 10 5 10-5M4 19.5l10 5 10-5" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round" /></svg>
  </span>
);

export default function Sidebar() {
  const { user, logout } = useAuth();
  return (
    <aside className="on-dark sticky top-0 hidden h-[calc(100dvh-68px)] w-[108px] shrink-0 flex-col items-center py-6 text-[#c4c9d0] md:flex">
      <NavLink to="/dashboard" aria-label="ClassTrack overview" className="press rounded-[18px]"><Mark /></NavLink>
      <nav aria-label="Main" className="slim-scroll mt-7 flex w-full flex-1 flex-col gap-1 overflow-y-auto">
        {linksFor(user).map(({ to, name, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `press relative flex flex-col items-center gap-1 py-2.5 text-[12.5px] font-medium hover:text-white ${isActive ? 'text-white before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-r-full before:bg-white' : ''}`}><Icon />{name}</NavLink>
        ))}
      </nav>
      <button type="button" onClick={logout} className="press mt-3 flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[12.5px] font-medium hover:text-white"><Exit />Sign out</button>
    </aside>
  );
}
