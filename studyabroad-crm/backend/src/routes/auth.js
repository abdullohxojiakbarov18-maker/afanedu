const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const env = require('../config/env');
const { readStore } = require('../data/store');
const { verifyToken } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');

const router = express.Router();

const loginSchema = z.object({
  email: z.string().min(2, 'Please enter your login or email address.'),
  password: z.string().min(4, 'Password is required.'),
});

// POST /api/auth/login
router.post('/login', validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const db = await readStore();
    const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const payload = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      teacherId: user.teacherId,
    };

    const token = jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });

    return res.json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        user: payload,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/me
router.get('/me', verifyToken, async (req, res, next) => {
  try {
    const db = await readStore();
    const user = db.users.find((u) => u.id === req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      });
    }

    let teacherProfile = null;
    if (user.role === 'teacher' && user.teacherId) {
      teacherProfile = db.teachers.find((t) => t.id === user.teacherId) || null;
    }

    return res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        teacherId: user.teacherId,
        teacherProfile,
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

