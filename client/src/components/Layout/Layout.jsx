import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import Sidebar from './Sidebar.jsx';
import Navbar from './Navbar.jsx';

/** Pale blue wall with a few thin construction lines, as if the page lay on a drawing board. */
export const Wall = () => (
  <svg aria-hidden="true" className="fixed inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 1200 900" fill="none" stroke="#8fc6f3" strokeWidth="1">
    <path vectorEffect="non-scaling-stroke" d="M-10 214 800-4M1062-4 1210 560M-6 420 136 904M400 902 1210 684" />
  </svg>
);

export default function Layout() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="relative min-h-dvh">
      <Wall />
      <div className="relative mx-auto max-w-[1520px] md:p-6">
        <div className="bg-coal md:flex md:items-start md:rounded-[44px] md:py-2.5 md:pr-2.5 md:shadow-[0_40px_90px_-20px_rgb(40_60_110/0.45)]">
          <Sidebar />
          <div className="min-h-dvh min-w-0 flex-1 bg-white pb-28 md:min-h-[calc(100dvh-68px)] md:rounded-panel md:pb-10">
            <Navbar />
            <main key={user.id} className="px-5 md:px-10"><Outlet /></main>
          </div>
        </div>
      </div>
    </div>
  );
}
