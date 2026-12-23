const express = require('express');
const { z } = require('zod');
const { readStore, updateStore, getNextId } = require('../data/store');
const { paginateAndSort, matchesSearch } = require('../data/query');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');
const { companyDocUpload } = require('../middlewares/upload');

const router = express.Router();

// GET /api/company-docs (Public — displayed on About & Trust page as well as Admin panel)
router.get('/', async (req, res, next) => {
  try {
    const db = await readStore();
    let list = [...db.companyDocs];

    const { search, category } = req.query;
    if (search) list = list.filter((d) => matchesSearch(d, search, ['title', 'category', 'docNumber', 'description']));
    if (category) list = list.filter((d) => d.category.toLowerCase() === String(category).toLowerCase());

    const result = paginateAndSort(list, req.query, 'id');
    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
});

// POST /api/company-docs (Admin only, Multer JPG/PNG/PDF max 10MB)
router.post(
  '/',
  verifyToken,
  authorizeRoles('admin'),
  companyDocUpload.single('file'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Please attach a document file (JPG, PNG, or PDF, max 10MB).',
        });
      }

      const schema = z.object({
        title: z.string().min(2),
        category: z.string().min(2).default('Certificate'),
        docNumber: z.string().optional().default(''),
        description: z.string().optional().default(''),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed.',
          errors: parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
        });
      }

      const created = await updateStore((db) => {
        const doc = {
          id: getNextId(db.companyDocs),
          title: parsed.data.title,
          category: parsed.data.category,
          docNumber: parsed.data.docNumber || `DOC-2026-${String(Date.now()).slice(-4)}`,
          description: parsed.data.description,
          fileUrl: `/uploads/docs/${req.file.filename}`,
          mimeType: req.file.mimetype,
          uploadedBy: req.user.email,
          createdAt: new Date().toISOString(),
        };
        db.companyDocs.unshift(doc);
        return doc;
      });

      return res.status(201).json({
        success: true,
        message: 'Document uploaded successfully.',
        data: created,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/company-docs/:id (Admin only)
router.delete('/:id', verifyToken, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await updateStore((db) => {
      const idx = db.companyDocs.findIndex((d) => d.id === id);
      if (idx === -1) {
        const err = new Error('Company document not found.');
        err.statusCode = 404;
        throw err;
      }
      db.companyDocs.splice(idx, 1);
    });
    return res.json({ success: true, message: 'Company document deleted.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

