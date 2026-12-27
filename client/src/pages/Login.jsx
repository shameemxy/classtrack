import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Wall } from '../components/Layout/Layout.jsx';
import { Mark } from '../components/Layout/Sidebar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { DEMO, DEMO_ON } from '../lib/demo.js';
import { TONE, messageOf } from '../lib/school.js';
import { Badge, Button, Field, Problem } from '../ui.jsx';

/** Sign-in for teachers, students and parents at /login, and for the office at /admin. */
export default function Login() {
  const { login, logout, loading } = useAuth();
  const navigate = useNavigate();
  const office = useLocation().pathname === '/admin';
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [entering, setEntering] = useState('');

  const enter = async (email, password, check) => {
    setError('');
    setEntering(email);
    try {
      const user = await login(email, password);
      const problem = check?.(user);
      if (problem) { logout(); setError(problem); return; }
      navigate('/dashboard');
    } catch (failure) {
      setError(failure.response ? messageOf(failure, 'Sign-in failed. Try again.') : 'The server is not answering. Start it, then try again.');
    } finally {
      setEntering('');
    }
  };
  const submit = (event) => {
    event.preventDefault();
    enter(form.email, form.password, ({ role }) => (office
      ? role !== 'admin' && 'Only the school office signs in here.'
      : role === 'admin' && 'The school office signs in at the office page.'));
  };

  return (
    <div className="relative min-h-dvh">
      <Wall />
      <div className="relative mx-auto grid min-h-dvh max-w-[1240px] items-center md:p-6">
        <div className="grid bg-coal md:rounded-[44px] md:p-2.5 md:shadow-[0_40px_90px_-20px_rgb(40_60_110/0.45)] lg:grid-cols-[0.8fr_1.2fr]">
          <div className="on-dark p-7 text-white md:p-10">
            <Mark />
            <h1 className="mt-8 text-[36px] leading-[1.06] md:text-[44px]">{office ? 'School office' : 'Your school day in one place'}</h1>
            <p className="mt-3 max-w-sm text-[17px] leading-relaxed text-[#d3d8de]">{office ? 'Every class, teacher and student.' : 'Attendance, marks, homework and timetables. Each person sees only what is theirs.'}</p>
            <form onSubmit={submit} className="mt-8 space-y-4 rounded-[26px] bg-white p-6 text-ink">
              <Problem>{error}</Problem>
              <Field label="Email" type="email" autoComplete="username" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
              <Field label="Password" type="password" autoComplete="current-password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
              <Button type="submit" disabled={loading} className="w-full">{loading && entering === form.email ? 'Signing in' : 'Sign in'}</Button>
            </form>
            <p className="mt-5 text-[15px]">{office ? 'Teacher, student or parent? ' : 'Working in the office? '}<Link to={office ? '/login' : '/admin'} className="inline-flex min-h-8 items-center font-medium text-sky-button underline underline-offset-4">{office ? 'Sign in here' : 'Office sign-in'}</Link></p>
          </div>

          <div className="bg-white p-6 md:rounded-panel md:p-10">
            {DEMO_ON ? (
              <>
                <h2 className="text-[26px]">Look around the demo school</h2>
                <p className="mt-1.5 text-[16px] text-slate">Choose a person. No password needed.</p>
                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  {DEMO.map(({ role, tone, note, people, foot }) => (
                    <section key={role} aria-label={role} className={`flex flex-col rounded-tile p-5 ${TONE[tone].box}`}>
                      <h3 className="text-[23px] leading-tight">{role}</h3>
                      <p className="text-[14px]">{note}</p>
                      <div className="mt-5 space-y-2">
                        {people.map(({ name, detail, email, password }) => (
                          <button key={email} type="button" disabled={loading} onClick={() => enter(email, password)} className="press flex w-full items-center gap-3 rounded-[14px] bg-white p-2 pr-4 text-left hover:shadow-[0_6px_18px_rgb(30_50_80/0.16)] disabled:opacity-60">
                            <Badge name={name} />
                            <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold leading-tight">{name}</span><span className="text-[13px] text-slate">{entering === email ? 'Opening' : detail}</span></span>
                          </button>
                        ))}
                      </div>
                      {foot && <p className={`mt-auto pt-4 text-[14px] font-medium ${TONE[tone].text}`}>{foot}</p>}
                    </section>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex h-full flex-col justify-center">
                <h2 className="text-[30px] leading-tight">New here?</h2>
                <p className="mt-3 max-w-md text-[17px] leading-relaxed text-slate">The school office creates your login. Parents are linked to their children by the email address on the school record.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
