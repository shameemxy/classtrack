const express = require('express');
const Assignment = require('../models/Assignment');
const StudentProfile = require('../models/StudentProfile');
const { authenticate, authorize } = require('../middleware/auth');
const { createOne, updateOne, deleteOne } = require('../controllers/generic.controller');
const { ownStudentIds, isStaff, isObjectId } = require('../lib/ownStudents');
const asyncHandler = require('../lib/asyncHandler');

const router = express.Router();
router.use(authenticate);

// Returns a function that strips other students' submissions for students and parents.
const submissionFilter = async (user) => {
  if (isStaff(user)) return (assignment) => assignment.toJSON();
  const ownIds = await ownStudentIds(user);
  return (assignment) => {
    const data = assignment.toJSON();
    data.submissions = data.submissions.filter((entry) => ownIds.includes(String(entry.studentId)));
    return data;
  };
};

router.post('/', authorize('admin', 'teacher'), createOne(Assignment));

router.get('/', authorize('admin', 'teacher', 'student', 'parent'), asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.classId) filter.classId = req.query.classId;
  const assignments = await Assignment.find(filter).sort({ createdAt: -1 });
  res.json(assignments.map(await submissionFilter(req.user)));
}));

router.get('/:id', authorize('admin', 'teacher', 'student', 'parent'), asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) return res.status(404).json({ message: 'Not found' });
  const visible = await submissionFilter(req.user);
  res.json(visible(assignment));
}));

router.put('/:id', authorize('admin', 'teacher'), updateOne(Assignment));
router.delete('/:id', authorize('admin'), deleteOne(Assignment));

// Add submission to an assignment
router.post('/:id/submissions', authorize('student', 'teacher', 'admin'), asyncHandler(async (req, res) => {
  const { attachmentUrl, grade, feedback } = req.body;
  let { studentId } = req.body;

  if (isStaff(req.user)) {
    if (!isObjectId(studentId) || !(await StudentProfile.exists({ _id: studentId }))) {
      return res.status(400).json({ message: 'A valid studentId is required' });
    }
  } else {
    // A student submits only as themselves and cannot grade.
    const ownIds = await ownStudentIds(req.user);
    const namesOther = studentId !== undefined && !(isObjectId(studentId) && ownIds.includes(studentId.toLowerCase()));
    if (!ownIds.length || namesOther || grade !== undefined || feedback !== undefined) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    studentId = studentId || ownIds[0];
  }

  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) return res.status(404).json({ message: 'Not found' });
  assignment.submissions.push({ studentId, attachmentUrl, grade, feedback });
  await assignment.save();

  const visible = await submissionFilter(req.user);
  res.status(201).json(visible(assignment));
}));

module.exports = router;
