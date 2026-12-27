import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Bell, Close, Down, More, Search } from '../../icons.jsx';
import { DEMO, DEMO_ON } from '../../lib/demo.js';
import { get, initials, isStaff, useLoad } from '../../lib/school.js';
import { relevant } from '../../lib/news.js';
import { linksFor, TITLES } from './nav.js';

function UserMenu() {
  const { user, login, logout } = useAuth();
  const ref = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => { if (ref.current) ref.current.open = false; }, [pathname, user]);
  useEffect(() => {
    const close = (event) => { if (ref.current?.open && (event.key === 'Escape' || (event.type === 'click' && !ref.current.contains(event.target)))) ref.current.open = false; };
    document.addEventListener('click', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', close); };
  }, []);
  const switchTo = async ({ email, password }) => {
    try { await login(email, password); navigate('/dashboard'); } catch { logout(); }
  };
  return (
    <details ref={ref} className="relative">
      <summary className="press flex min-h-11 items-center gap-2.5 rounded-full bg-mist pr-4 text-[15px] font-medium hover:bg-sky">
        <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-cream text-[14px] font-semibold">{initials(user.name)}</span>
        <span className="max-sm:sr-only">{user.name.split(' ')[0]} {user.name.split(' ')[1]?.[0]}.</span><Down size={16} weight={2.2} />
      </summary>
      <div className="arrive absolute right-0 z-30 mt-2 w-72 rounded-[20px] border border-line bg-white p-3 shadow-[0_18px_50px_rgb(30_50_80/0.22)]">
        <p className="px-3 pb-2 pt-1"><span className="block text-[16px] font-semibold">{user.name}</span><span className="block text-[14px] capitalize text-slate">{user.role}</span></p>
        <Link to="/profile" className="flex min-h-11 items-center rounded-xl px-3 text-[15px] hover:bg-mist">Your account</Link>
        <button type="button" onClick={logout} className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-[15px] hover:bg-mist">Sign out</button>
        {DEMO_ON && (
          <div className="mt-2 border-t border-line pt-3">
            <p className="px-3 pb-1 text-[13px] text-slate">Look at the demo as</p>
            <div className="grid grid-cols-2 gap-1.5">{DEMO.map(({ role, people }) => <button key={role} type="button" onClick={() => switchTo(people[0])} className="press min-h-11 rounded-xl bg-mist text-[15px] font-medium hover:bg-sky">{role}</button>)}</div>
          </div>
        )}
      </div>
    </details>
  );
}

function MobileNav() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const links = linksFor(user);
  const item = ({ isActive }) => `press flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[12px] font-medium ${isActive ? 'bg-white text-ink' : 'text-[#d3d8de]'}`;
  return (
    <div className="on-dark fixed inset-x-3 bottom-3 z-20 rounded-[24px] bg-coal p-1.5 shadow-[0_12px_34px_rgb(20_30_45/0.45)] md:hidden">
      {open && <nav aria-label="More pages" className="arrive mb-1 grid grid-cols-3 gap-1">{links.slice(4).map(({ to, name, icon: Icon }) => <NavLink key={to} to={to} className={item}><Icon size={20} />{name}</NavLink>)}</nav>}
      <nav aria-label="Main" className="flex gap-1">
        {links.slice(0, 4).map(({ to, name, icon: Icon }) => <NavLink key={to} to={to} className={item}><Icon size={20} />{name}</NavLink>)}
        <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className={item({ isActive: false })}>{open ? <Close size={20} /> : <More size={20} />}{open ? 'Close' : 'More'}</button>
      </nav>
    </div>
  );
}

export default function Navbar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [finding, setFinding] = useState(false);
  const { data: news } = useLoad(() => get('/announcements'), [user.id]);
  const fresh = (news ?? []).filter((item) => relevant(item, user) && Date.now() - new Date(item.createdAt) < 3 * 86400000).length;
  const find = (event) => {
    event.preventDefault();
    const words = new FormData(event.currentTarget).get('q').trim();
    setFinding(false);
    navigate(`/students${words ? `?q=${encodeURIComponent(words)}` : ''}`);
  };
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-2 gap-y-3 px-5 pb-5 pt-6 md:px-10 md:pt-8">
      <h1 className="text-[27px] leading-none md:text-[36px]">{TITLES[pathname] ?? 'ClassTrack'}</h1>
      <div className="flex items-center gap-1.5 sm:gap-2.5">
        {isStaff(user) && (finding
          ? <form role="search" onSubmit={find} className="arrive flex h-11 items-center rounded-full bg-mist pl-4"><input autoFocus name="q" aria-label="Find a student" placeholder="Find a student" className="w-40 bg-transparent text-[15px] outline-none placeholder:text-[#5b6573] sm:w-52" /><button type="submit" aria-label="Search" className="press grid size-11 place-items-center rounded-full bg-coal text-white"><Search size={19} /></button></form>
          : <button type="button" onClick={() => setFinding(true)} aria-label="Find a student" className="press grid size-11 place-items-center rounded-full bg-mist hover:bg-sky"><Search size={20} /></button>)}
        <Link to="/announcements" aria-label={fresh ? `News, ${fresh} new` : 'News'} className="press relative grid size-11 place-items-center rounded-full bg-mist hover:bg-sky"><Bell size={20} />{fresh > 0 && <span className="absolute right-2.5 top-2.5 size-2.5 rounded-full border-2 border-mist bg-[#e5484d]" />}</Link>
        <UserMenu />
      </div>
      <MobileNav />
    </header>
  );
}
