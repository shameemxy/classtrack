/** Which announcements are meant for this person. Admins see all of them. */
export const relevant = ({ targetAudience, classId }, user, ownClasses = null) => {
  if (user.role === 'admin' || targetAudience === 'all') return true;
  if (targetAudience === 'class') return user.role === 'teacher' || (ownClasses ? ownClasses.includes(classId) : false);
  return targetAudience === `${user.role}s`;
};
export const AUDIENCE = { all: 'Everyone', teachers: 'Teachers', students: 'Students', parents: 'Parents', class: 'One class' };
