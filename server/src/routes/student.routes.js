const express = require('express');
const StudentProfile = require('../models/StudentProfile');
const { authenticate, authorize } = require('../middleware/auth');
const { createOne, getMany, getOne, updateOne, deleteOne } = require('../controllers/generic.controller');
const { ownStudentIds, isStaff, isObjectId } = require('../lib/ownStudents');
const asyncHandler = require('../lib/asyncHandler');

const router = express.Router();

router.use(authenticate);

// Students and parents may only open their own or their child's profile.
const staffOrOwnProfile = asyncHandler(async (req, res, next) => {
  if (isStaff(req.user)) return next();
  if (!isObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });
  const ownIds = await ownStudentIds(req.user);
  if (!ownIds.includes(req.params.id.toLowerCase())) return res.status(403).json({ message: 'Forbidden' });
  next();
});

router.post('/', authorize('admin', 'teacher'), createOne(StudentProfile));
router.get(
  '/',
  authorize('admin', 'teacher'),
  getMany(StudentProfile, (req) => {
    const filter = {};
    if (req.query.classId) filter.classId = req.query.classId;
    return filter;
  })
);
router.get('/:id', authorize('admin', 'teacher', 'parent', 'student'), staffOrOwnProfile, getOne(StudentProfile));
router.put('/:id', authorize('admin', 'teacher'), updateOne(StudentProfile));
router.delete('/:id', authorize('admin'), deleteOne(StudentProfile));

module.exports = router;