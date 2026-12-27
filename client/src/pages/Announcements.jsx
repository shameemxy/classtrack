import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { Plus } from '../icons.jsx';
import { AUDIENCE, relevant } from '../lib/news.js';
import { TONE, className, get, isStaff, loadFamily, messageOf, useLoad, whenText } from '../lib/school.js';
import api from '../services/api.js';
import { Button, Drawer, Empty, Field, Problem, SaveButton, Waiting } from '../ui.jsx';

const AUDIENCE_TONE = { all: 'sky', teachers: 'mint', students: 'cream', parents: 'rose', class: 'lilac' };

function Write({ classes, userId, onSaved }) {
  const [form, setForm] = useState({ title: '', content: '', targetAudience: 'all', classId: classes[0]?._id ?? '' });
  const [error, setError] = useState('');
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const save = async () => {
    if (!form.title.trim() || !form.content.trim()) { setError('Write a title and a message.'); return false; }
    setError('');
    const { classId, ...rest } = form;
    try { await api.post('/announcements', { ...rest, createdBy: userId, ...(form.targetAudience === 'class' && { classId }) }); await onSaved(); setForm({ ...form, title: '', content: '' }); return true; } catch (failure) { setError(messageOf(failure, 'The announcement was not sent. Try again.')); return false; }
  };
  return (
    <div className="space-y-5">
      <Problem>{error}</Problem>
      <Field label="For" as="select" value={form.targetAudience} onChange={set('targetAudience')}>{Object.entries(AUDIENCE).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</Field>
      {form.targetAudience === 'class' && <Field label="Class" as="select" value={form.classId} onChange={set('classId')}>{classes.map((room) => <option key={room._id} value={room._id}>{className(room)}</option>)}</Field>}
      <Field label="Title" value={form.title} onChange={set('title')} />
      <Field label="Message" as="textarea" rows={5} value={form.content} onChange={set('content')} />
      <SaveButton action={save} busy="Sending" done="Sent" className="w-full">Send announcement</SaveButton>
    </div>
  );
}

export default function Announcements() {
  const { user } = useAuth();
  const staff = isStaff(user);
  const { data, error, reload } = useLoad(async () => {
    const [items, classes, family] = await Promise.all([get('/announcements'), get('/classes'), staff ? [] : loadFamily()]);
    return { classes, items: items.filter((item) => relevant(item, user, staff ? null : family.map(({ classId }) => classId))) };
  }, [user.id]);
  const [open, setOpen] = useState(false);
  if (error) return <Problem retry={reload}>{error}</Problem>;
  if (!data) return <Waiting label="Loading news" className="h-96" />;
  return (
    <div className="space-y-5">
      {staff && <Button onClick={() => setOpen(true)}><Plus size={18} weight={2.2} />Write an announcement</Button>}
      {data.items.length === 0 && <Empty>Nothing new.</Empty>}
      <ul className="max-w-4xl">
        {data.items.map((item) => {
          const tone = TONE[AUDIENCE_TONE[item.targetAudience]];
          const days = item.createdAt.slice(0, 10);
          return <li key={item._id} className="grid gap-x-8 gap-y-2 border-b border-line py-5 last:border-0 sm:grid-cols-[130px_1fr]"><span><span className={`inline-block rounded-full px-3 py-1 text-[14px] font-medium ${tone.box} ${tone.text}`}>{item.targetAudience === 'class' ? className(data.classes.find(({ _id }) => _id === item.classId)) : AUDIENCE[item.targetAudience]}</span><span className="ml-3 text-[14px] text-slate sm:ml-1 sm:mt-1.5 sm:block">{whenText(days)}</span></span><span><h2 className="text-[20px] leading-tight">{item.title}</h2><p className="mt-1.5 text-[16px] leading-relaxed text-[#3c4552]">{item.content}</p></span></li>;
        })}
      </ul>
      <Drawer open={open} title="Write an announcement" onClose={() => setOpen(false)}><Write classes={data.classes} userId={user.id} onSaved={reload} /></Drawer>
    </div>
  );
}
