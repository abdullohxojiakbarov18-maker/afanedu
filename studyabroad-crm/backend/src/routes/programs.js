const express = require('express');
const { z } = require('zod');
const { readStore, updateStore, getNextId } = require('../data/store');
const { paginateAndSort, matchesSearch } = require('../data/query');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');

const router = express.Router();

const programSchema = z.object({
  code: z.string().min(2).max(20),
  title: z.string().min(3),
  country: z.string().min(2),
  duration: z.string().min(2),
  monthlyFee: z.coerce.number().min(100000),
  currency: z.string().optional().default('UZS'),
  description: z.string().min(5),
  highlights: z.array(z.string()).optional().default([]),
  intake: z.string().optional().default('Monthly Rolling'),
  status: z.enum(['active', 'inactive']).optional().default('active'),
});

// GET /api/programs (Public)
router.get('/', async (req, res, next) => {
  try {
    const db = await readStore();
    let list = db.programs.map((p) => ({
      ...p,
      enrolledStudents: db.students.filter((s) => s.program === p.code).length,
    }));

    const { search, status } = req.query;
    if (search) list = list.filter((p) => matchesSearch(p, search, ['code', 'title', 'country', 'description']));
    if (status) list = list.filter((p) => p.status === status);

    const result = paginateAndSort(list, req.query, 'id');
    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
});

// GET /api/programs/:id (Public)
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = await readStore();
    const program = db.programs.find((p) => p.id === id);
    if (!program) {
      return res.status(404).json({ success: false, message: 'Program not found.' });
    }
    return res.json({ success: true, data: program });
  } catch (err) {
    return next(err);
  }
});

// POST /api/programs (Admin only)
router.post('/', verifyToken, authorizeRoles('admin'), validate(programSchema), async (req, res, next) => {
  try {
    const created = await updateStore((db) => {
      const program = { id: getNextId(db.programs), ...req.body };
      db.programs.push(program);
      return program;
    });
    return res.status(201).json({ success: true, message: 'Program created.', data: created });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/programs/:id (Admin only)
router.put('/:id', verifyToken, authorizeRoles('admin'), validate(programSchema.partial()), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const updated = await updateStore((db) => {
      const idx = db.programs.findIndex((p) => p.id === id);
      if (idx === -1) {
        const err = new Error('Program not found.');
        err.statusCode = 404;
        throw err;
      }
      db.programs[idx] = { ...db.programs[idx], ...req.body };
      return db.programs[idx];
    });
    return res.json({ success: true, message: 'Program updated.', data: updated });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/programs/:id (Admin only)
router.delete('/:id', verifyToken, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await updateStore((db) => {
      const idx = db.programs.findIndex((p) => p.id === id);
      if (idx === -1) {
        const err = new Error('Program not found.');
        err.statusCode = 404;
        throw err;
      }
      db.programs.splice(idx, 1);
    });
    return res.json({ success: true, message: 'Program deleted.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

