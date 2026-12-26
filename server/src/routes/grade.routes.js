const express = require('express');
const Grade = require('../models/Grade');
const { authenticate, authorize } = require('../middleware/auth');
const { createOne, updateOne, deleteOne } = require('../controllers/generic.controller');
const { ownStudentIds } = require('../lib/ownStudents');

const router = express.Router();
router.use(authenticate);

// Rejects objects and arrays such as ?studentId[$ne]=x before they reach MongoDB.
const isObjectId = (value) => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
const isStaff = (user) => user.role === 'admin' || user.role === 'teacher';

router.post('/', authorize('admin', 'teacher'), createOne(Grade));

router.get('/', authorize('admin', 'teacher', 'student', 'parent'), async (req, res, next) => {
  try {
    const { examId, studentId } = req.query;
    if ([examId, studentId].some((id) => id !== undefined && !isObjectId(id))) {
      return res.status(400).json({ message: 'Invalid ID' });
    }

    const filter = {};
    if (examId) filter.examId = examId;
    if (studentId) filter.studentId = studentId;

    if (!isStaff(req.user)) {
      const ownIds = await ownStudentIds(req.user);
      if (studentId && !ownIds.includes(studentId.toLowerCase())) {
        return res.status(403).json({ message: 'Forbidden' });
      }
      if (!studentId) filter.studentId = { $in: ownIds };
    }

    res.json(await Grade.find(filter).sort({ createdAt: -1 }));
  } catch (error) {
    next(error);
  }
});

router.get('/:id', authorize('admin', 'teacher', 'student', 'parent'), async (req, res, next) => {
  try {
    if (!isObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid ID' });

    const grade = await Grade.findById(req.params.id);
    if (!grade) return res.status(404).json({ message: 'Not found' });

    if (!isStaff(req.user)) {
      const ownIds = await ownStudentIds(req.user);
      if (!ownIds.includes(String(grade.studentId))) return res.status(403).json({ message: 'Forbidden' });
    }

    res.json(grade);
  } catch (error) {
    next(error);
  }
});

router.put('/:id', authorize('admin', 'teacher'), updateOne(Grade));
router.delete('/:id', authorize('admin'), deleteOne(Grade));

module.exports = router;
