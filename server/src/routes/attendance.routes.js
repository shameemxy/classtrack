// server/src/routes/attendance.routes.js

const express = require('express');
const Attendance = require('../models/Attendance');
const { ownStudentIds, isStaff } = require('../lib/ownStudents');
const asyncHandler = require('../lib/asyncHandler');
const { authenticate, authorize } = require('../middleware/auth');
const { createOne, getOne, updateOne, deleteOne } = require('../controllers/generic.controller');

const router = express.Router();
router.use(authenticate);

// --- Custom GET route to handle different roles ---
router.get('/', authorize('admin', 'teacher', 'student', 'parent'), asyncHandler(async (req, res) => {
  if (isStaff(req.user)) {
    // Teacher/Admin: Filter by class and date from query
    const filter = {};
    if (req.query.classId) filter.classId = req.query.classId;
    if (req.query.date) filter.date = new Date(req.query.date);
    return res.json(await Attendance.find(filter).sort({ date: -1 }));
  }

  // Student/Parent: only days that include them, with classmates' entries removed
  const ownIds = await ownStudentIds(req.user);
  const days = await Attendance.find({ 'records.studentId': { $in: ownIds } }).sort({ date: -1 });
  res.json(days.map((day) => {
    const data = day.toJSON();
    data.records = data.records.filter((record) => ownIds.includes(String(record.studentId)));
    return data;
  }));
}));

router.post('/', authorize('admin', 'teacher'), createOne(Attendance));
router.get('/:id', authorize('admin', 'teacher'), getOne(Attendance));
router.put('/:id', authorize('admin', 'teacher'), updateOne(Attendance));
router.delete('/:id', authorize('admin'), deleteOne(Attendance));

module.exports = router;