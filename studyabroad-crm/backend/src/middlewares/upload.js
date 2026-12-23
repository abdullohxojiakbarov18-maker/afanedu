const fs = require('fs');
const path = require('path');
const multer = require('multer');
const env = require('../config/env');

function createStorage(subfolder) {
  const dest = path.join(env.UPLOADS_DIR, subfolder);
  fs.mkdirSync(dest, { recursive: true });

  return multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, dest);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const base = path
        .basename(file.originalname || 'file', ext)
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 40);
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
      cb(null, `${base || 'upload'}-${unique}${ext}`);
    },
  });
}

function createMimeFilter(allowedMimes, label) {
  return (req, file, cb) => {
    if (allowedMimes.includes(file.mimetype)) {
      return cb(null, true);
    }
    const err = new Error(`Invalid file type for ${label}. Allowed: ${allowedMimes.join(', ')}`);
    err.code = 'INVALID_FILE_TYPE';
    return cb(err, false);
  };
}

const receiptUpload = multer({
  storage: createStorage('receipts'),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: createMimeFilter(
    ['image/jpeg', 'image/png', 'application/pdf'],
    'payment receipt (JPG, PNG, PDF, max 5MB)'
  ),
});

const companyDocUpload = multer({
  storage: createStorage('docs'),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: createMimeFilter(
    ['image/jpeg', 'image/png', 'application/pdf'],
    'company document (JPG, PNG, PDF, max 10MB)'
  ),
});

const avatarUpload = multer({
  storage: createStorage('avatars'),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: createMimeFilter(['image/jpeg', 'image/png'], 'student avatar (JPG, PNG, max 2MB)'),
});

const applicationDocUpload = multer({
  storage: createStorage('applications'),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: createMimeFilter(
    ['image/jpeg', 'image/png', 'application/pdf'],
    'application document (JPG, PNG, PDF, max 5MB)'
  ),
});

module.exports = {
  receiptUpload,
  companyDocUpload,
  avatarUpload,
  applicationDocUpload,
};

