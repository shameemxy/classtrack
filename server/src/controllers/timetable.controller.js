// server/src/controllers/timetable.controller.js

const Timetable = require('../models/Timetable');
const asyncHandler = require('../lib/asyncHandler');

exports.getTimetableEntries = asyncHandler(async (req, res) => {
  const entries = await Timetable.find({})
    .populate({ path: 'classId', select: 'name section' })
    .populate({ path: 'teacherId', populate: { path: 'userId', select: 'name' } });
  res.json(entries);
});

exports.createTimetableEntry = asyncHandler(async (req, res) => {
  const newEntry = await Timetable.create(req.body);
  res.status(201).json(newEntry);
});

exports.deleteTimetableEntry = asyncHandler(async (req, res) => {
  const deletedEntry = await Timetable.findByIdAndDelete(req.params.id);
  if (!deletedEntry) return res.status(404).json({ message: 'Entry not found.' });
  res.json({ ok: true });
});
