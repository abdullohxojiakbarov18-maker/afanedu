const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const fs = require('fs');
const path = require('path');
const env = require('./config/env');
const { readStore, hasDatabaseFile, ensureUploadsDirs } = require('./data/store');
const { generateSeedData } = require('./seed/seedData');
const { requestTimestampLogger } = require('./middlewares/logger');
const { verifyToken, authorizeRoles } = require('./middlewares/auth');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');
const { initTelegramBot } = require('./bot/telegramBot');

// Routes
const authRoutes = require('./routes/auth');
const studentsRoutes = require('./routes/students');
const teachersRoutes = require('./routes/teachers');
const groupsRoutes = require('./routes/groups');
const attendanceRoutes = require('./routes/attendance');
const paymentsRoutes = require('./routes/payments');
const programsRoutes = require('./routes/programs');
const companyDocsRoutes = require('./routes/companyDocs');
const applicationsRoutes = require('./routes/applications');

const app = express();

// Trust Render/Cloudflare reverse proxy so rate-limiting uses the real client IP
app.set('trust proxy', 1);

// 1. Security headers (allow cross-origin images/PDFs and inline SVG data URLs for SPA served on port 5000)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);

// 2. CORS configured for local dev + Render production origin (24/7) with credentials
const allowedOrigins = new Set(
  [
    env.FRONTEND_URL,
    process.env.RENDER_EXTERNAL_URL,
    process.env.PUBLIC_URL,
    'https://afan-aboard.onrender.com',
    'http://localhost:5000',
    'http://127.0.0.1:5000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]
    .filter(Boolean)
    .map((u) => u.replace(/\/$/, ''))
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/$/, '');
      if (allowedOrigins.has(cleanOrigin) || cleanOrigin.endsWith('.onrender.com')) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// 3. Body parsing
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// 4. Logging (morgan + custom request-timestamp logger)
app.use(morgan('dev'));
app.use(requestTimestampLogger);

// 5. Rate limiting on /api/auth and public application submission
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
});

const publicSubmitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many submissions from this IP. Please try again shortly.' },
});

app.use('/api/auth', authLimiter);
app.post('/api/applications', publicSubmitLimiter);

// 6. Serve uploaded files statically
app.use('/uploads', express.static(env.UPLOADS_DIR));

// Health check
app.get('/api/health', async (req, res) => {
  const db = await readStore();
  res.json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
    counts: {
      students: db.students.length,
      teachers: db.teachers.length,
      groups: db.groups.length,
      programs: db.programs.length,
      companyDocs: db.companyDocs.length,
      applications: db.applications.length,
    },
    telegramBotEnabled: Boolean(env.TELEGRAM_BOT_TOKEN && !env.TELEGRAM_BOT_TOKEN.toLowerCase().includes('placeholder')),
  });
});

// Dashboard analytics endpoint (Admin & Teacher)
app.get('/api/dashboard/stats', verifyToken, authorizeRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const db = await readStore();
    const isTeacher = req.user.role === 'teacher';
    const relevantGroups = isTeacher ? db.groups.filter((g) => g.teacherId === req.user.teacherId) : db.groups;
    const relevantGroupIds = new Set(relevantGroups.map((g) => g.id));
    const relevantStudents = isTeacher ? db.students.filter((s) => relevantGroupIds.has(Number(s.groupId))) : db.students;

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const monthPayments = db.payments.filter(
      (p) => p.month === currentMonth && relevantGroupIds.has(Number(p.groupId))
    );

    const paymentBreakdownMap = { paid: 0, pending: 0, unpaid: 0, overdue: 0 };
    let collectedThisMonth = 0;
    let expectedThisMonth = 0;

    monthPayments.forEach((p) => {
      paymentBreakdownMap[p.status] = (paymentBreakdownMap[p.status] || 0) + 1;
      expectedThisMonth += Number(p.amount) || 0;
      if (p.status === 'paid') collectedThisMonth += Number(p.amount) || 0;
    });

    const todayAttendance = db.attendance.filter(
      (a) => a.date === todayStr && relevantGroupIds.has(Number(a.groupId))
    );
    const presentCount = todayAttendance.filter((a) => a.status === 'present').length;
    const lateCount = todayAttendance.filter((a) => a.status === 'late').length;
    const absentCount = todayAttendance.filter((a) => a.status === 'absent').length;
    const attendanceRate =
      todayAttendance.length > 0 ? Math.round(((presentCount + lateCount) / todayAttendance.length) * 100) : 0;

    // Students by region
    const regionMap = {};
    relevantStudents.forEach((s) => {
      regionMap[s.region] = (regionMap[s.region] || 0) + 1;
    });
    const studentsByRegion = Object.entries(regionMap)
      .map(([region, count]) => ({ region, count }))
      .sort((a, b) => b.count - a.count);

    // Program distribution
    const programMap = {};
    relevantStudents.forEach((s) => {
      programMap[s.program] = (programMap[s.program] || 0) + 1;
    });
    const programDistribution = Object.entries(programMap).map(([program, count]) => ({ program, count }));

    // Study language distribution (English, Korean, German, Turkish, Chinese)
    const languageMap = {};
    relevantStudents.forEach((s) => {
      const lang = s.language || 'English';
      languageMap[lang] = (languageMap[lang] || 0) + 1;
    });
    const languageDistribution = Object.entries(languageMap).map(([language, count]) => ({ language, count }));

    // Study stage breakdown
    const stageMap = { started: 0, in_progress: 0, graduated: 0 };
    relevantStudents.forEach((s) => {
      stageMap[s.studyStage] = (stageMap[s.studyStage] || 0) + 1;
    });

    res.json({
      success: true,
      data: {
        currentMonth,
        todayDate: todayStr,
        kpis: {
          totalStudents: relevantStudents.length,
          activeGroups: relevantGroups.length,
          totalTeachers: isTeacher ? 1 : db.teachers.length,
          pendingApplications: db.applications.filter((a) => a.status === 'pending').length,
          paidCount: paymentBreakdownMap.paid,
          unpaidOrOverdueCount: paymentBreakdownMap.unpaid + paymentBreakdownMap.overdue,
          pendingPaymentsCount: paymentBreakdownMap.pending,
          collectedThisMonth,
          expectedThisMonth,
          todayAttendanceRate: attendanceRate,
          todayPresent: presentCount,
          todayLate: lateCount,
          todayAbsent: absentCount,
        },
        charts: {
          studentsByRegion,
          paymentBreakdown: [
            { name: 'Paid', key: 'paid', value: paymentBreakdownMap.paid, color: '#188038' },
            { name: 'Pending', key: 'pending', value: paymentBreakdownMap.pending, color: '#E37400' },
            { name: 'Unpaid', key: 'unpaid', value: paymentBreakdownMap.unpaid, color: '#5F6368' },
            { name: 'Overdue', key: 'overdue', value: paymentBreakdownMap.overdue, color: '#D93025' },
          ],
          programDistribution,
          languageDistribution,
          studyStages: [
            { name: 'Started', value: stageMap.started },
            { name: 'In Progress', value: stageMap.in_progress },
            { name: 'Graduated', value: stageMap.graduated },
          ],
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/students', studentsRoutes);
app.use('/api/teachers', teachersRoutes);
app.use('/api/groups', groupsRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/programs', programsRoutes);
app.use('/api/company-docs', companyDocsRoutes);
app.use('/api/applications', applicationsRoutes);

// Mount Telegram Bot webhook before SPA fallback & 404 handler (polling fallback runs locally)
initTelegramBot(app);

// Serve built React frontend directly on port 5000
const frontendDistDir = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDistDir)) {
  app.use(express.static(frontendDistDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    return res.sendFile(path.join(frontendDistDir, 'index.html'));
  });
}

// 7. 404 & Global Error Handler
app.use(notFoundHandler);
app.use(errorHandler);

async function bootstrap() {
  await ensureUploadsDirs();

  // Auto-seed database on first boot so the app runs immediately out of the box
  if (!hasDatabaseFile()) {
    console.log('[Seed] No database file found. Generating deterministic seed data...');
    const seeded = await generateSeedData();
    console.log(
      `[Seed] Ready: ${seeded.students.length} students, ${seeded.teachers.length} teachers, ${seeded.groups.length} groups.`
    );
  } else {
    const db = await readStore();
    if (!db.students || db.students.length === 0) {
      await generateSeedData();
    }
  }

  app.listen(env.PORT, () => {
    console.log(`[Server] AFAN&Aboard CRM API running at http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});

