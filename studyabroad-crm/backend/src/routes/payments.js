const express = require('express');
const { z } = require('zod');
const { readStore, updateStore, getNextId } = require('../data/store');
const { paginateAndSort, matchesSearch } = require('../data/query');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');
const { receiptUpload } = require('../middlewares/upload');

const router = express.Router();

const createPaymentSchema = z.object({
  studentId: z.coerce.number().int().positive(),
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be YYYY-MM'),
  amount: z.coerce.number().min(50000).max(50000000),
  status: z.enum(['paid', 'pending', 'unpaid', 'overdue']).default('paid'),
  method: z.string().optional().default('Cash'),
  notes: z.string().optional().default(''),
});

const updateStatusSchema = z.object({
  status: z.enum(['paid', 'pending', 'unpaid', 'overdue']),
  notes: z.string().optional(),
});

// GET /api/payments
router.get('/', verifyToken, authorizeRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const db = await readStore();
    let list = db.payments.map((p) => {
      const student = db.students.find((s) => s.id === p.studentId);
      const group = db.groups.find((g) => g.id === p.groupId);
      return {
        ...p,
        studentName: student ? student.fullName : `Student #${p.studentId}`,
        passportId: student ? student.passportId : '',
        phone: student ? student.phone : '',
        region: student ? student.region : '',
        program: student ? student.program : '',
        groupName: group ? group.name : '',
        teacherId: student ? student.teacherId : null,
      };
    });

    if (req.user.role === 'teacher') {
      list = list.filter((p) => Number(p.teacherId) === Number(req.user.teacherId));
    }

    const { search, month, status, groupId, program, region, studentId } = req.query;
    if (search) list = list.filter((p) => matchesSearch(p, search, ['studentName', 'passportId', 'phone', 'groupName', 'method', 'month']));
    if (month) list = list.filter((p) => p.month === month);
    if (status) list = list.filter((p) => p.status === status);
    if (groupId) list = list.filter((p) => Number(p.groupId) === Number(groupId));
    if (program) list = list.filter((p) => p.program.toLowerCase() === String(program).toLowerCase());
    if (region) list = list.filter((p) => p.region.toLowerCase() === String(region).toLowerCase());
    if (studentId) list = list.filter((p) => Number(p.studentId) === Number(studentId));

    const summary = list.reduce(
      (acc, item) => {
        acc[item.status] = (acc[item.status] || 0) + 1;
        acc.totalAmount += Number(item.amount) || 0;
        if (item.status === 'paid') acc.collectedAmount += Number(item.amount) || 0;
        return acc;
      },
      { paid: 0, pending: 0, unpaid: 0, overdue: 0, totalAmount: 0, collectedAmount: 0 }
    );

    const result = paginateAndSort(list, { ...req.query, limit: req.query.limit || 25 }, 'id');
    return res.json({ success: true, summary, ...result });
  } catch (err) {
    return next(err);
  }
});

// POST /api/payments (Admin manual payment + optional receipt upload)
router.post(
  '/',
  verifyToken,
  authorizeRoles('admin'),
  receiptUpload.single('receipt'),
  validate(createPaymentSchema),
  async (req, res, next) => {
    try {
      const receiptUrl = req.file ? `/uploads/receipts/${req.file.filename}` : null;
      const created = await updateStore((db) => {
        const student = db.students.find((s) => s.id === Number(req.body.studentId));
        if (!student) {
          const err = new Error('Student not found.');
          err.statusCode = 404;
          throw err;
        }

        const record = {
          id: getNextId(db.payments),
          studentId: student.id,
          groupId: student.groupId,
          month: req.body.month,
          amount: Number(req.body.amount),
          status: req.body.status,
          method: req.body.method || 'Cash',
          receiptUrl,
          notes: req.body.notes || '',
          paidAt: req.body.status === 'paid' ? new Date().toISOString() : null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        db.payments.push(record);

        // Keep student latest paymentStatus in sync
        student.paymentStatus = req.body.status;
        student.updatedAt = new Date().toISOString();

        return record;
      });

      return res.status(201).json({
        success: true,
        message: 'Payment recorded successfully.',
        data: created,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/payments/:id/receipt (Upload receipt image/PDF for existing payment)
router.post(
  '/:id/receipt',
  verifyToken,
  authorizeRoles('admin'),
  receiptUpload.single('receipt'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No receipt file uploaded.' });
      }
      const id = Number(req.params.id);
      const receiptUrl = `/uploads/receipts/${req.file.filename}`;

      const updated = await updateStore((db) => {
        const payment = db.payments.find((p) => p.id === id);
        if (!payment) {
          const err = new Error('Payment record not found.');
          err.statusCode = 404;
          throw err;
        }
        payment.receiptUrl = receiptUrl;
        payment.updatedAt = new Date().toISOString();
        return payment;
      });

      return res.json({
        success: true,
        message: 'Receipt uploaded successfully.',
        data: updated,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/payments/:id/status (Approve / Reject / Mark paid/unpaid/overdue)
router.patch(
  '/:id/status',
  verifyToken,
  authorizeRoles('admin'),
  validate(updateStatusSchema),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const updated = await updateStore((db) => {
        const payment = db.payments.find((p) => p.id === id);
        if (!payment) {
          const err = new Error('Payment record not found.');
          err.statusCode = 404;
          throw err;
        }
        payment.status = req.body.status;
        if (req.body.notes !== undefined) payment.notes = req.body.notes;
        payment.paidAt = req.body.status === 'paid' ? new Date().toISOString() : null;
        payment.updatedAt = new Date().toISOString();

        const student = db.students.find((s) => s.id === payment.studentId);
        if (student) {
          student.paymentStatus = req.body.status;
          student.updatedAt = new Date().toISOString();
        }
        return payment;
      });

      return res.json({
        success: true,
        message: `Payment marked as ${updated.status}.`,
        data: updated,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/payments/:id (Admin only)
router.delete('/:id', verifyToken, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await updateStore((db) => {
      const idx = db.payments.findIndex((p) => p.id === id);
      if (idx === -1) {
        const err = new Error('Payment record not found.');
        err.statusCode = 404;
        throw err;
      }
      db.payments.splice(idx, 1);
    });
    return res.json({ success: true, message: 'Payment record deleted.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

