const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const { readStore, updateStore, getNextId } = require('../data/store');
const { paginateAndSort, matchesSearch } = require('../data/query');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');

const router = express.Router();

const teacherSchema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(7),
  specialty: z.enum(['GKS', 'IELTS', 'TOPIK', 'German', 'Turkish', 'Chinese', 'Local']),
  language: z.enum(['English', 'Korean', 'German', 'Turkish', 'Chinese']).optional().default('English'),
  experienceYears: z.coerce.number().int().min(0).max(40).default(3),
  bio: z.string().optional().default(''),
  status: z.enum(['active', 'inactive']).optional().default('active'),
});

// GET /api/teachers
router.get('/', verifyToken, authorizeRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const db = await readStore();
    let list = db.teachers.map((t) => {
      const assignedGroups = db.groups.filter((g) => g.teacherId === t.id);
      const studentCount = db.students.filter((s) => s.teacherId === t.id).length;
      return {
        ...t,
        groupCount: assignedGroups.length,
        groups: assignedGroups.map((g) => ({
          id: g.id,
          name: g.name,
          program: g.program,
          studentCount: db.students.filter((s) => s.groupId === g.id).length,
          maxCapacity: g.maxCapacity,
        })),
        studentCount,
      };
    });

    if (req.user.role === 'teacher') {
      list = list.filter((t) => t.id === req.user.teacherId);
    }

    const { search, program, status } = req.query;
    if (search) list = list.filter((t) => matchesSearch(t, search, ['firstName', 'lastName', 'fullName', 'email', 'phone', 'specialty']));
    if (program) list = list.filter((t) => t.specialty.toLowerCase() === String(program).toLowerCase());
    if (status) list = list.filter((t) => t.status === status);

    const result = paginateAndSort(list, req.query, 'id');
    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
});

// GET /api/teachers/:id
router.get('/:id', verifyToken, authorizeRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (req.user.role === 'teacher' && req.user.teacherId !== id) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    const db = await readStore();
    const teacher = db.teachers.find((t) => t.id === id);
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found.' });
    }
    const groups = db.groups.filter((g) => g.teacherId === id);
    return res.json({ success: true, data: { ...teacher, groups } });
  } catch (err) {
    return next(err);
  }
});

// POST /api/teachers (Admin only)
router.post('/', verifyToken, authorizeRoles('admin'), validate(teacherSchema), async (req, res, next) => {
  try {
    const created = await updateStore(async (db) => {
      if (db.teachers.some((t) => t.email.toLowerCase() === req.body.email.toLowerCase())) {
        const err = new Error('A teacher with this email already exists.');
        err.statusCode = 400;
        throw err;
      }

      const id = getNextId(db.teachers);
      const fullName = `${req.body.firstName} ${req.body.lastName}`;
      const initials = `${req.body.firstName[0]}${req.body.lastName[0]}`.toUpperCase();
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="64" fill="#188038"/><text x="64" y="76" font-family="Inter, Arial, sans-serif" font-size="46" font-weight="600" fill="#ffffff" text-anchor="middle">${initials}</text></svg>`;

      const teacher = {
        id,
        ...req.body,
        fullName,
        avatarUrl: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
        createdAt: new Date().toISOString(),
      };
      db.teachers.push(teacher);

      const passwordHash = await bcrypt.hash('Teacher123!', 10);
      db.users.push({
        id: getNextId(db.users),
        name: fullName,
        email: req.body.email,
        passwordHash,
        role: 'teacher',
        teacherId: id,
        createdAt: new Date().toISOString(),
      });

      return teacher;
    });

    return res.status(201).json({ success: true, message: 'Teacher created successfully.', data: created });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/teachers/:id (Admin only)
router.put('/:id', verifyToken, authorizeRoles('admin'), validate(teacherSchema.partial()), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const updated = await updateStore((db) => {
      const idx = db.teachers.findIndex((t) => t.id === id);
      if (idx === -1) {
        const err = new Error('Teacher not found.');
        err.statusCode = 404;
        throw err;
      }
      const merged = { ...db.teachers[idx], ...req.body };
      merged.fullName = `${merged.firstName} ${merged.lastName}`;
      db.teachers[idx] = merged;
      return merged;
    });

    return res.json({ success: true, message: 'Teacher updated successfully.', data: updated });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/teachers/:id (Admin only)
router.delete('/:id', verifyToken, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await updateStore((db) => {
      const idx = db.teachers.findIndex((t) => t.id === id);
      if (idx === -1) {
        const err = new Error('Teacher not found.');
        err.statusCode = 404;
        throw err;
      }
      db.teachers.splice(idx, 1);
      db.users = db.users.filter((u) => u.teacherId !== id);
    });

    return res.json({ success: true, message: 'Teacher deleted successfully.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

