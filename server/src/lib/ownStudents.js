const StudentProfile = require('../models/StudentProfile');

const isStaff = (user) => user.role === 'admin' || user.role === 'teacher';

// A plain 24-character hex string. Objects such as { $ne: x } and arrays fail this.
const isObjectId = (value) => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);

// IDs of the student profiles a student or parent is allowed to see.
const ownStudentIds = async (user) => {
  let query;
  if (user.role === 'student') {
    query = StudentProfile.find({ userId: user._id });
  } else if (user.role === 'parent' && user.email) {
    // A parent is linked by guardian email; this collation ignores case.
    query = StudentProfile.find({ 'guardians.email': user.email }).collation({ locale: 'en', strength: 2 });
  } else {
    return [];
  }
  const profiles = await query.select('_id').lean();
  return profiles.map((profile) => String(profile._id));
};

module.exports = { ownStudentIds, isStaff, isObjectId };
