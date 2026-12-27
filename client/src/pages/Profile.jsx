import { useAuth } from '../context/AuthContext.jsx';
import { get, isStaff, useLoad } from '../lib/school.js';
import { Badge, Button, Problem, Waiting } from '../ui.jsx';

const SEES = {
  admin: 'Every class, teacher and student in the school.',
  teacher: 'Every class. Registers, marks and homework can be changed.',
  student: 'Your own attendance, marks and homework. Nobody else can open them except your teachers and your parents.',
  parent: 'The records of your own children, linked by your email address on the school record.'
};

export default function Profile() {
  const { logout } = useAuth();
  const { data, error, reload } = useLoad(() => get('/auth/me'), []);
  if (error) return <Problem retry={reload}>{error}</Problem>;
  if (!data) return <Waiting label="Loading your account" className="h-60 max-w-2xl" />;
  const { user } = data;
  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-5 rounded-tile bg-sky p-6"><Badge name={user.name} size="size-16" /><div className="min-w-0"><h2 className="text-[26px] leading-tight">{user.name}</h2><p className="truncate text-[16px]">{user.email}</p></div></div>
      <dl className="mt-6"><div className="grid gap-1 border-b border-line py-4 sm:grid-cols-[180px_1fr]"><dt className="text-slate">Role</dt><dd className="font-medium capitalize">{user.role}</dd></div><div className="grid gap-1 py-4 sm:grid-cols-[180px_1fr]"><dt className="text-slate">What you can see</dt><dd className="leading-relaxed">{SEES[user.role]}</dd></div></dl>
      {!isStaff(user) && <p className="mt-2 text-[15px] text-slate">Something wrong with a record? Ask the class teacher to correct it.</p>}
      <Button tone="line" className="mt-6" onClick={logout}>Sign out</Button>
    </div>
  );
}
