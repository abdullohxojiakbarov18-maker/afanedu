const express = require('express');
const { z } = require('zod');
const { readStore, updateStore, getNextId } = require('../data/store');
const { paginateAndSort, matchesSearch } = require('../data/query');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');

const router = express.Router();

const markAttendanceSchema = z.object({
  groupId: z.coerce.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  records: z
    .array(
      z.object({
        studentId: z.coerce.number().int().positive(),
        status: z.enum(['present', 'late', 'absent']),
        checkIn: z.string().nullable().optional(),
        checkOut: z.string().nullable().optional(),
        note: z.string().optional().default(''),
      })
    )
    .min(1),
});

// GET /api/attendance
router.get('/', verifyToken, authorizeRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const db = await readStore();
    let list = db.attendance.map((a) => {
      const student = db.students.find((s) => s.id === a.studentId);
      const group = db.groups.find((g) => g.id === a.groupId);
      return {
        ...a,
        studentName: student ? student.fullName : `Student #${a.studentId}`,
        passportId: student ? student.passportId : '',
        groupName: group ? group.name : `Group #${a.groupId}`,
      };
    });

    if (req.user.role === 'teacher') {
      const teacherGroups = db.groups.filter((g) => g.teacherId === req.user.teacherId).map((g) => g.id);
      list = list.filter((a) => teacherGroups.includes(Number(a.groupId)));
    }

    const { search, groupId, teacherId, date, status, studentId } = req.query;
    if (search) list = list.filter((a) => matchesSearch(a, search, ['studentName', 'passportId', 'groupName', 'status', 'date']));
    if (groupId) list = list.filter((a) => Number(a.groupId) === Number(groupId));
    if (teacherId) list = list.filter((a) => Number(a.teacherId) === Number(teacherId));
    if (studentId) list = list.filter((a) => Number(a.studentId) === Number(studentId));
    if (date) list = list.filter((a) => a.date === date);
    if (status) list = list.filter((a) => a.status === status);

    const result = paginateAndSort(list, { ...req.query, limit: req.query.limit || 50 }, 'date');
    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
});

// POST /api/attendance/bulk — Mark or update attendance for a group & date
router.post('/bulk', verifyToken, authorizeRoles('admin', 'teacher'), validate(markAttendanceSchema), async (req, res, next) => {
  try {
    const { groupId, date, records } = req.body;
    const saved = await updateStore((db) => {
      const group = db.groups.find((g) => g.id === Number(groupId));
      if (!group) {
        const err = new Error('Group not found.');
        err.statusCode = 404;
        throw err;
      }

      if (req.user.role === 'teacher' && group.teacherId !== req.user.teacherId) {
        const err = new Error('You can only mark attendance for your own assigned groups.');
        err.statusCode = 403;
        throw err;
      }

      const out = [];
      for (const rec of records) {
        const existingIdx = db.attendance.findIndex(
          (a) => a.studentId === Number(rec.studentId) && a.date === date && a.groupId === Number(groupId)
        );
        const entry = {
          id: existingIdx !== -1 ? db.attendance[existingIdx].id : getNextId(db.attendance),
          studentId: Number(rec.studentId),
          groupId: Number(groupId),
          teacherId: group.teacherId,
          date,
          status: rec.status,
          checkIn: rec.status === 'absent' ? null : rec.checkIn || new Date().toTimeString().slice(0, 5),
          checkOut: rec.status === 'absent' ? null : rec.checkOut || null,
          note: rec.note || '',
          markedBy: req.user.name,
          updatedAt: new Date().toISOString(),
        };

        if (existingIdx !== -1) {
          db.attendance[existingIdx] = entry;
        } else {
          db.attendance.push(entry);
        }

        // Mirror into student.attendanceRecords for fast profile reads
        const student = db.students.find((s) => s.id === Number(rec.studentId));
        if (student) {
          if (!Array.isArray(student.attendanceRecords)) student.attendanceRecords = [];
          const stIdx = student.attendanceRecords.findIndex((r) => r.date === date);
          const summary = {
            date,
            status: entry.status,
            checkIn: entry.checkIn,
            checkOut: entry.checkOut,
          };
          if (stIdx !== -1) student.attendanceRecords[stIdx] = summary;
          else student.attendanceRecords.push(summary);
          student.attendanceRecords.sort((a, b) => a.date.localeCompare(b.date));
          if (student.attendanceRecords.length > 30) {
            student.attendanceRecords = student.attendanceRecords.slice(-30);
          }
        }

        out.push(entry);
      }

      return out;
    });

    return res.status(201).json({
      success: true,
      message: `Attendance saved for ${saved.length} students on ${date}.`,
      data: saved,
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/attendance/:id (Admin only)
router.delete('/:id', verifyToken, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await updateStore((db) => {
      const idx = db.attendance.findIndex((a) => a.id === id);
      if (idx === -1) {
        const err = new Error('Attendance record not found.');
        err.statusCode = 404;
        throw err;
      }
      db.attendance.splice(idx, 1);
    });
    return res.json({ success: true, message: 'Attendance record deleted.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

