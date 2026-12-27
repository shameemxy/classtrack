import { daysAway, whenText } from './school.js';

/** What a student should know about one piece of homework, in a word or two. */
export const homeworkState = (work, studentId) => {
  const mine = [...(work.submissions ?? [])].reverse().find((entry) => entry.studentId === studentId);
  if (mine?.grade) return { name: `Grade ${mine.grade}`, tone: 'mint', mine };
  if (mine) return { name: 'Handed in', tone: 'mint', mine };
  if (!work.dueDate) return { name: 'No due date', tone: 'sky' };
  if (daysAway(work.dueDate) < 0) return { name: 'Missed', tone: 'rose' };
  return { name: `Due ${whenText(work.dueDate)}`, tone: daysAway(work.dueDate) < 2 ? 'cream' : 'sky' };
};
