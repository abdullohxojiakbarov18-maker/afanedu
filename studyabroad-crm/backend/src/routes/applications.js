const express = require('express');
const { z } = require('zod');
const { readStore, updateStore, getNextId } = require('../data/store');
const { paginateAndSort, matchesSearch } = require('../data/query');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');
const { applicationDocUpload } = require('../middlewares/upload');
const { notifyAdminNewApplication, notifyStudentApplicationDecision } = require('../bot/telegramBot');

const router = express.Router();

const applicationSchema = z.object({
  fullName: z.string().min(3, 'Full name is required.'),
  phone: z.string().min(7, 'Phone number is required.'),
  region: z.string().min(2, 'Region is required.'),
  program: z.enum(['GKS', 'IELTS', 'TOPIK', 'German', 'Turkish', 'Chinese', 'Local']),
  notes: z.string().optional().default(''),
  source: z.enum(['website', 'telegram', 'phone']).optional().default('website'),
});

const statusUpdateSchema = z.object({
  status: z.enum(['pending', 'waitlisted', 'approved', 'rejected', 'contacted']),
  notes: z.string().optional(),
});

// GET /api/applications (Admin only)
router.get('/', verifyToken, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const db = await readStore();
    let list = [...db.applications];

    const { search, status, program, region, source } = req.query;
    if (search) list = list.filter((a) => matchesSearch(a, search, ['fullName', 'phone', 'region', 'program', 'notes', 'source']));
    if (status) list = list.filter((a) => a.status === status);
    if (program) list = list.filter((a) => a.program.toLowerCase() === String(program).toLowerCase());
    if (region) list = list.filter((a) => a.region.toLowerCase() === String(region).toLowerCase());
    if (source) list = list.filter((a) => a.source === source);

    const result = paginateAndSort(list, req.query, 'id');
    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
});

// POST /api/applications (Public submission with optional Multer file upload)
router.post(
  '/',
  applicationDocUpload.single('document'),
  async (req, res, next) => {
    try {
      const parsed = applicationSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: 'Please complete all required application fields.',
          errors: parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
        });
      }

      const documentUrl = req.file ? `/uploads/applications/${req.file.filename}` : null;
      const created = await updateStore((db) => {
        const app = {
          id: getNextId(db.applications),
          ...parsed.data,
          documentUrl,
          status: 'pending',
          createdAt: new Date().toISOString(),
        };
        db.applications.unshift(app);
        return app;
      });

      // Notify Telegram admin if bot is active
      notifyAdminNewApplication(created).catch(() => {});

      return res.status(201).json({
        success: true,
        message: 'Application submitted successfully! Our advisor will contact you shortly.',
        data: created,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/applications/:id/status (Admin only)
router.patch(
  '/:id/status',
  verifyToken,
  authorizeRoles('admin'),
  validate(statusUpdateSchema),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const updated = await updateStore((db) => {
        const app = db.applications.find((a) => a.id === id);
        if (!app) {
          const err = new Error('Application not found.');
          err.statusCode = 404;
          throw err;
        }
        app.status = req.body.status;
        if (req.body.notes !== undefined) app.notes = req.body.notes;
        app.updatedAt = new Date().toISOString();
        return app;
      });

      const tgResult = await notifyStudentApplicationDecision(updated, updated.status, {
        notes: req.body.notes,
        groupName: updated.enrolledGroupName,
      });

      return res.json({
        success: true,
        message: tgResult.sent
          ? `Ariza holati yangilandi (${updated.status}) va Telegram orqali xabar yuborildi ✅`
          : `Ariza holati yangilandi (${updated.status}).`,
        telegramNotified: tgResult.sent,
        data: updated,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/applications/:id/enroll — Admit applicant as a real student in a group (Admin only)
router.post('/:id/enroll', verifyToken, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const requestedGroupId = req.body?.groupId ? Number(req.body.groupId) : null;

    const result = await updateStore((db) => {
      const app = db.applications.find((a) => a.id === id);
      if (!app) {
        const err = new Error('Application not found.');
        err.statusCode = 404;
        throw err;
      }

      if (app.enrolledStudentId) {
        const err = new Error('This applicant is already enrolled as a student.');
        err.statusCode = 400;
        throw err;
      }

      // Pick requested group or first available group matching the program
      let group = requestedGroupId ? db.groups.find((g) => g.id === requestedGroupId) : null;
      if (!group) {
        group = db.groups.find((g) => g.program === app.program);
      }
      if (!group) {
        group = db.groups[0];
      }

      const nameParts = String(app.fullName || 'New Student').trim().split(/\s+/);
      const lastName = nameParts[0] || 'Student';
      const firstName = nameParts[1] || lastName;
      const patronymic = nameParts.slice(2).join(' ');

      const newStudentId = getNextId(db.students);
      const passportId = `ZZ${String(1000000 + newStudentId)}`;
      const initials = `${firstName[0] || 'S'}${lastName[0] || 'A'}`.toUpperCase();
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="64" fill="#4F9CF9"/><text x="64" y="76" font-family="Inter, Arial, sans-serif" font-size="46" font-weight="600" fill="#061224" text-anchor="middle">${initials}</text></svg>`;

      const matchedProgram = db.programs.find((p) => p.code === app.program);
      const monthlyFee = matchedProgram ? matchedProgram.monthlyFee : 1000000;
      const language = matchedProgram?.language || group.language || 'English';

      const student = {
        id: newStudentId,
        firstName,
        lastName,
        patronymic,
        fullName: app.fullName,
        gender: 'male',
        age: 19,
        passportId,
        phone: app.phone,
        region: app.region,
        district: 'Center',
        streetAddress: '',
        avatarUrl: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
        groupId: group.id,
        teacherId: group.teacherId,
        program: app.program,
        language,
        studyStage: 'started',
        ielts: { hasCertificate: false, score: null, certId: null },
        topik: { hasCertificate: false, level: null, certId: null },
        monthlyFee,
        paymentStatus: 'unpaid',
        attendanceRecords: [],
        enrolledAt: new Date().toISOString().slice(0, 10),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      db.students.push(student);

      const now = new Date();
      const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      db.payments.unshift({
        id: getNextId(db.payments),
        studentId: student.id,
        groupId: group.id,
        month,
        amount: monthlyFee,
        status: 'unpaid',
        method: 'Pending',
        receiptUrl: null,
        notes: `Enrolled from application #${app.id}`,
        paidAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      app.status = 'approved';
      app.enrolledStudentId = student.id;
      app.enrolledGroupName = group.name;
      app.updatedAt = new Date().toISOString();

      return { application: app, student };
    });

    const tgResult = await notifyStudentApplicationDecision(result.application, 'approved', {
      groupName: result.application.enrolledGroupName,
      passportId: result.student.passportId,
    });

    return res.status(201).json({
      success: true,
      message: tgResult.sent
        ? `${result.student.fullName} o‘qishga qabul qilindi (${result.application.enrolledGroupName}) va Telegramga xabar yuborildi ✅`
        : `${result.student.fullName} o‘qishga qabul qilindi (${result.application.enrolledGroupName})!`,
      telegramNotified: tgResult.sent,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/applications/:id (Admin only)
router.delete('/:id', verifyToken, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await updateStore((db) => {
      const idx = db.applications.findIndex((a) => a.id === id);
      if (idx === -1) {
        const err = new Error('Application not found.');
        err.statusCode = 404;
        throw err;
      }
      db.applications.splice(idx, 1);
    });
    return res.json({ success: true, message: 'Application deleted.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

