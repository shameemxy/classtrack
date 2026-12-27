import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { messageOf } from '../lib/school.js';
import api from '../services/api.js';
import { Field, Problem, SaveButton } from '../ui.jsx';

const BLANK = { name: '', email: '', password: '', role: 'student' };

/** The office creates logins here. The office stays signed in as itself. */
export default function Signup() {
  const { user } = useAuth();
  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState('');
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const create = async () => {
    setError('');
    if (!form.name.trim() || !form.email.includes('@') || form.password.length < 6) { setError('Fill in the name, a valid email and a password of at least 6 characters.'); return false; }
    try { await api.post('/auth/signup', form); setForm(BLANK); return true; } catch (failure) { setError(messageOf(failure, 'The login was not created. Try again.')); return false; }
  };
  return (
    <div className="max-w-xl space-y-5">
      <p className="text-[16px] leading-relaxed text-slate">Students also need a student record, and parents are linked by the guardian email on that record.</p>
      <Problem>{error}</Problem>
      <Field label="Full name" value={form.name} onChange={set('name')} />
      <Field label="Email" type="email" value={form.email} onChange={set('email')} />
      <Field label="First password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} hint="At least 6 characters." />
      <Field label="Role" as="select" value={form.role} onChange={set('role')}><option value="student">Student</option><option value="parent">Parent</option><option value="teacher">Teacher</option><option value="admin">Admin</option></Field>
      <SaveButton action={create} busy="Creating" done="Created">Create login</SaveButton>
    </div>
  );
}
