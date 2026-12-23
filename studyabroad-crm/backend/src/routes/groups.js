const express = require('express');
const { z } = require('zod');
const { readStore, updateStore, getNextId } = require('../data/store');
const { paginateAndSort, matchesSearch } = require('../data/query');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');

const router = express.Router();

const groupSchema = z.object({
  name: z.string().min(2),
  program: z.enum(['GKS', 'IELTS', 'TOPIK', 'German', 'Turkish', 'Chinese', 'Local']),
  language: z.enum(['English', 'Korean', 'German', 'Turkish', 'Chinese']).optional().default('English'),
  teacherId: z.coerce.number().int().positive(),
  room: z.string().min(2).optional().default('Room 201'),
  schedule: z.string().min(3).optional().default('Mon / Wed / Fri • 09:00–11:00'),
  maxCapacity: z.coerce.number().int().min(1).max(30).optional().default(15),
  status: z.enum(['active', 'inactive']).optional().default('active'),
});

// GET /api/groups
router.get('/', verifyToken, authorizeRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const db = await readStore();
    let list = db.groups.map((g) => {
      const teacher = db.teachers.find((t) => t.id === g.teacherId);
      const studentCount = db.students.filter((s) => Number(s.groupId) === g.id).length;
      return {
        ...g,
        teacherName: teacher ? teacher.fullName : 'Unassigned',
        studentCount,
        availableSlots: Math.max(0, g.maxCapacity - studentCount),
      };
    });

    if (req.user.role === 'teacher') {
      list = list.filter((g) => g.teacherId === req.user.teacherId);
    }

    const { search, teacherId, program, status } = req.query;
    if (search) list = list.filter((g) => matchesSearch(g, search, ['name', 'program', 'teacherName', 'room', 'schedule']));
    if (teacherId) list = list.filter((g) => Number(g.teacherId) === Number(teacherId));
    if (program) list = list.filter((g) => g.program.toLowerCase() === String(program).toLowerCase());
    if (status) list = list.filter((g) => g.status === status);

    const result = paginateAndSort(list, req.query, 'id');
    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
});

// GET /api/groups/:id
router.get('/:id', verifyToken, authorizeRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = await readStore();
    const group = db.groups.find((g) => g.id === id);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found.' });
    }
    if (req.user.role === 'teacher' && group.teacherId !== req.user.teacherId) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const teacher = db.teachers.find((t) => t.id === group.teacherId);
    const students = db.students.filter((s) => Number(s.groupId) === id);
    return res.json({
      success: true,
      data: {
        ...group,
        teacherName: teacher ? teacher.fullName : 'Unassigned',
        studentCount: students.length,
        students,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/groups (Admin only)
router.post('/', verifyToken, authorizeRoles('admin'), validate(groupSchema), async (req, res, next) => {
  try {
    const created = await updateStore((db) => {
      const teacher = db.teachers.find((t) => t.id === Number(req.body.teacherId));
      if (!teacher) {
        const err = new Error('Selected teacher does not exist.');
        err.statusCode = 400;
        throw err;
      }

      const group = {
        id: getNextId(db.groups),
        ...req.body,
        createdAt: new Date().toISOString(),
      };
      db.groups.push(group);
      return { ...group, teacherName: teacher.fullName, studentCount: 0 };
    });

    return res.status(201).json({ success: true, message: 'Group created successfully.', data: created });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/groups/:id (Admin only)
router.put('/:id', verifyToken, authorizeRoles('admin'), validate(groupSchema.partial()), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const updated = await updateStore((db) => {
      const idx = db.groups.findIndex((g) => g.id === id);
      if (idx === -1) {
        const err = new Error('Group not found.');
        err.statusCode = 404;
        throw err;
      }
      db.groups[idx] = { ...db.groups[idx], ...req.body };

      // Keep student teacherId in sync if group teacher changed
      if (req.body.teacherId) {
        db.students.forEach((s) => {
          if (Number(s.groupId) === id) {
            s.teacherId = Number(req.body.teacherId);
          }
        });
      }
      return db.groups[idx];
    });

    return res.json({ success: true, message: 'Group updated successfully.', data: updated });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/groups/:id (Admin only)
router.delete('/:id', verifyToken, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await updateStore((db) => {
      const idx = db.groups.findIndex((g) => g.id === id);
      if (idx === -1) {
        const err = new Error('Group not found.');
        err.statusCode = 404;
        throw err;
      }
      const studentCount = db.students.filter((s) => Number(s.groupId) === id).length;
      if (studentCount > 0) {
        const err = new Error(`Cannot delete group with ${studentCount} enrolled students. Reassign students first.`);
        err.statusCode = 400;
        throw err;
      }
      db.groups.splice(idx, 1);
    });

    return res.json({ success: true, message: 'Group deleted successfully.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

