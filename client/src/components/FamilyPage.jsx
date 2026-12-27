import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { className, loadFamily, useLoad } from '../lib/school.js';
import { Empty, Problem, Tabs, Waiting } from '../ui.jsx';

/** Loads the student's own record, or a parent's children with a way to switch between them. */
export default function FamilyPage({ children }) {
  const { user } = useAuth();
  const { data, error, reload } = useLoad(loadFamily, [user.id]);
  const [chosen, setChosen] = useState('');
  if (error) return <Problem retry={reload}>{error}</Problem>;
  if (!data) return <div className="grid gap-7 xl:grid-cols-[390px_1fr]"><Waiting label="Loading your record" /><Waiting label="Loading marks" /></div>;
  if (!data.length) return <Empty>No student record is linked to this account yet. Ask the school office to link it.</Empty>;
  const child = data.find(({ _id }) => _id === chosen) ?? data[0];
  return (
    <>
      {user.role === 'parent' && (
        <div className="mb-7 flex flex-wrap items-center gap-x-5 gap-y-3">
          {data.length > 1 ? <Tabs label="Child" value={child._id} onChange={setChosen} options={data.map(({ _id, name }) => ({ value: _id, name }))} /> : <p className="text-[18px] font-semibold">{child.name}</p>}
          <p className="text-[15px] text-slate">{className(child.room)}, roll number {child.rollNumber}</p>
        </div>
      )}
      <div key={child._id}>{children(child)}</div>
    </>
  );
}
