const express = require('express');
const { z } = require('zod');
const { readStore, updateStore, getNextId } = require('../data/store');
const { paginateAndSort, matchesSearch } = require('../data/query');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');
const { avatarUpload } = require('../middlewares/upload');

const router = express.Router();

const createStudentSchema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  patronymic: z.string().min(2).optional().default(''),
  gender: z.enum(['male', 'female']).default('male'),
  age: z.coerce.number().int().min(14).max(60),
  passportId: z.string().min(5).max(20),
  phone: z.string().min(7).max(30),
  region: z.string().min(2),
  district: z.string().min(2),
  streetAddress: z.string().min(2).optional().default(''),
  groupId: z.coerce.number().int().positive(),
  teacherId: z.coerce.number().int().positive().optional(),
  program: z.enum(['GKS', 'IELTS', 'TOPIK', 'German', 'Turkish', 'Chinese', 'Local']),
  language: z.enum(['English', 'Korean', 'German', 'Turkish', 'Chinese']).optional().default('English'),
  studyStage: z.enum(['started', 'in_progress', 'graduated']).optional().default('started'),
  ielts: z
    .object({
      hasCertificate: z.boolean().default(false),
      score: z.coerce.number().min(1).max(9).nullable().optional(),
      certId: z.string().nullable().optional(),
    })
    .optional(),
  topik: z
    .object({
      hasCertificate: z.boolean().default(false),
      level: z.coerce.number().int().min(1).max(6).nullable().optional(),
      certId: z.string().nullable().optional(),
    })
    .optional(),
  monthlyFee: z.coerce.number().min(100000).max(20000000).optional().default(1000000),
  paymentStatus: z.enum(['paid', 'pending', 'unpaid', 'overdue']).optional().default('unpaid'),
});

const updateStudentSchema = createStudentSchema.partial();

function enrichStudent(student, db) {
  const group = db.groups.find((g) => g.id === Number(student.groupId));
  const teacher = db.teachers.find((t) => t.id === Number(student.teacherId));
  return {
    ...student,
    groupName: group ? group.name : 'Unassigned',
    teacherName: teacher ? teacher.fullName : 'Unassigned',
  };
}

// GET /api/students
router.get('/', verifyToken, authorizeRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const db = await readStore();
    let list = db.students.map((s) => enrichStudent(s, db));

    // RBAC: teachers can only view students inside their assigned groups
    if (req.user.role === 'teacher') {
      const teacherGroups = db.groups.filter((g) => g.teacherId === req.user.teacherId).map((g) => g.id);
      list = list.filter((s) => teacherGroups.includes(Number(s.groupId)));
    }

    const { search, region, district, groupId, teacherId, status, program, language, ieltsMin, topikLevel, studyStage } = req.query;

    if (search) {
      list = list.filter((s) =>
        matchesSearch(s, search, [
          'firstName',
          'lastName',
          'patronymic',
          'fullName',
          'passportId',
          'phone',
          'region',
          'district',
          'groupName',
          'teacherName',
          'program',
        ])
      );
    }
    if (region) list = list.filter((s) => s.region.toLowerCase() === String(region).toLowerCase());
    if (district) list = list.filter((s) => s.district.toLowerCase() === String(district).toLowerCase());
    if (groupId) list = list.filter((s) => Number(s.groupId) === Number(groupId));
    if (teacherId) list = list.filter((s) => Number(s.teacherId) === Number(teacherId));
    if (status) list = list.filter((s) => s.paymentStatus === status);
    if (studyStage) list = list.filter((s) => s.studyStage === studyStage);
    if (program) list = list.filter((s) => s.program.toLowerCase() === String(program).toLowerCase());
    if (language) list = list.filter((s) => (s.language || '').toLowerCase() === String(language).toLowerCase());
    if (ieltsMin !== undefined && ieltsMin !== '') {
      const minScore = Number(ieltsMin);
      list = list.filter((s) => s.ielts && s.ielts.hasCertificate && Number(s.ielts.score) >= minScore);
    }
    if (topikLevel !== undefined && topikLevel !== '') {
      const minLevel = Number(topikLevel);
      list = list.filter((s) => s.topik && s.topik.hasCertificate && Number(s.topik.level) >= minLevel);
    }

    const result = paginateAndSort(list, req.query, 'id');
    return res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/students/:id
router.get('/:id', verifyToken, authorizeRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = await readStore();
    const student = db.students.find((s) => s.id === id);

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    if (req.user.role === 'teacher' && Number(student.teacherId) !== Number(req.user.teacherId)) {
      return res.status(403).json({ success: false, message: 'You can only view students in your own groups.' });
    }

    const paymentHistory = db.payments
      .filter((p) => p.studentId === id)
      .sort((a, b) => (b.month || '').localeCompare(a.month || ''));

    const attendanceHistory = db.attendance
      .filter((a) => a.studentId === id)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    return res.json({
      success: true,
      data: {
        ...enrichStudent(student, db),
        paymentHistory,
        attendanceHistory,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/students (Admin only)
router.post('/', verifyToken, authorizeRoles('admin'), validate(createStudentSchema), async (req, res, next) => {
  try {
    const payload = req.body;
    const created = await updateStore((db) => {
      const group = db.groups.find((g) => g.id === Number(payload.groupId));
      if (!group) {
        const err = new Error('Selected group does not exist.');
        err.statusCode = 400;
        throw err;
      }

      const groupCount = db.students.filter((s) => Number(s.groupId) === group.id).length;
      if (groupCount >= group.maxCapacity) {
        const err = new Error(`Group ${group.name} is already at max capacity (${group.maxCapacity} students).`);
        err.statusCode = 400;
        throw err;
      }

      const newId = getNextId(db.students);
      const fullName = `${payload.lastName} ${payload.firstName}${payload.patronymic ? ` ${payload.patronymic}` : ''}`;
      const initials = `${payload.firstName[0]}${payload.lastName[0]}`.toUpperCase();
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="64" fill="#1A73E8"/><text x="64" y="76" font-family="Inter, Arial, sans-serif" font-size="46" font-weight="600" fill="#ffffff" text-anchor="middle">${initials}</text></svg>`;

      const student = {
        id: newId,
        ...payload,
        fullName,
        teacherId: payload.teacherId || group.teacherId,
        avatarUrl: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
        ielts: payload.ielts || { hasCertificate: false, score: null, certId: null },
        topik: payload.topik || { hasCertificate: false, level: null, certId: null },
        attendanceRecords: [],
        enrolledAt: new Date().toISOString().slice(0, 10),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      db.students.push(student);

      // Initialize current month payment record
      const now = new Date();
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      db.payments.push({
        id: getNextId(db.payments),
        studentId: student.id,
        groupId: student.groupId,
        month: currentMonth,
        amount: student.monthlyFee,
        status: student.paymentStatus,
        method: student.paymentStatus === 'paid' ? 'Cash' : 'Pending',
        receiptUrl: null,
        notes: 'Initial enrollment tuition record.',
        paidAt: student.paymentStatus === 'paid' ? new Date().toISOString() : null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      return enrichStudent(student, db);
    });

    return res.status(201).json({
      success: true,
      message: 'Student created successfully.',
      data: created,
    });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/students/:id (Admin full update, Teacher limited to studyStage)
router.put('/:id', verifyToken, authorizeRoles('admin', 'teacher'), validate(updateStudentSchema), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const updated = await updateStore((db) => {
      const idx = db.students.findIndex((s) => s.id === id);
      if (idx === -1) {
        const err = new Error('Student not found.');
        err.statusCode = 404;
        throw err;
      }

      const existing = db.students[idx];

      if (req.user.role === 'teacher') {
        if (Number(existing.teacherId) !== Number(req.user.teacherId)) {
          const err = new Error('You can only update students in your own groups.');
          err.statusCode = 403;
          throw err;
        }
        // Teachers can only update studyStage
        db.students[idx] = {
          ...existing,
          studyStage: req.body.studyStage || existing.studyStage,
          updatedAt: new Date().toISOString(),
        };
        return enrichStudent(db.students[idx], db);
      }

      // Admin update
      let nextTeacherId = req.body.teacherId ?? existing.teacherId;
      if (req.body.groupId && Number(req.body.groupId) !== Number(existing.groupId)) {
        const nextGroup = db.groups.find((g) => g.id === Number(req.body.groupId));
        if (!nextGroup) {
          const err = new Error('Target group does not exist.');
          err.statusCode = 400;
          throw err;
        }
        const countInTarget = db.students.filter((s) => Number(s.groupId) === nextGroup.id).length;
        if (countInTarget >= nextGroup.maxCapacity) {
          const err = new Error(`Target group ${nextGroup.name} is full (${nextGroup.maxCapacity} max).`);
          err.statusCode = 400;
          throw err;
        }
        nextTeacherId = nextGroup.teacherId;
      }

      const merged = {
        ...existing,
        ...req.body,
        teacherId: nextTeacherId,
        updatedAt: new Date().toISOString(),
      };
      merged.fullName = `${merged.lastName} ${merged.firstName}${merged.patronymic ? ` ${merged.patronymic}` : ''}`;
      db.students[idx] = merged;

      return enrichStudent(merged, db);
    });

    return res.json({
      success: true,
      message: 'Student updated successfully.',
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/students/:id/avatar (Admin only)
router.post(
  '/:id/avatar',
  verifyToken,
  authorizeRoles('admin'),
  avatarUpload.single('avatar'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No avatar image uploaded.' });
      }
      const id = Number(req.params.id);
      const avatarUrl = `/uploads/avatars/${req.file.filename}`;

      const updated = await updateStore((db) => {
        const student = db.students.find((s) => s.id === id);
        if (!student) {
          const err = new Error('Student not found.');
          err.statusCode = 404;
          throw err;
        }
        student.avatarUrl = avatarUrl;
        student.updatedAt = new Date().toISOString();
        return student;
      });

      return res.json({
        success: true,
        message: 'Student avatar updated.',
        data: { avatarUrl: updated.avatarUrl },
      });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/students/:id (Admin only)
router.delete('/:id', verifyToken, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await updateStore((db) => {
      const idx = db.students.findIndex((s) => s.id === id);
      if (idx === -1) {
        const err = new Error('Student not found.');
        err.statusCode = 404;
        throw err;
      }
      db.students.splice(idx, 1);
      db.attendance = db.attendance.filter((a) => a.studentId !== id);
      db.payments = db.payments.filter((p) => p.studentId !== id);
    });

    return res.json({
      success: true,
      message: 'Student deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

