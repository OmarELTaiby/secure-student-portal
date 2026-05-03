require('dotenv').config();
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const csrf = require('csurf');

const { initDB } = require('./config/database');
const logger = require('./middleware/logger');
const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/student');
const adminRoutes = require('./routes/admin');

const app = express();

// ─── Security Headers (Helmet) ────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:"],
    },
  },
}));

// ─── Rate Limiting ────────────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: 'Too many requests, please try again later.',
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10, // max 10 login attempts per 15 min
  message: 'Too many login attempts, please try again later.',
});

app.use(globalLimiter);

// ─── Body Parsing ─────────────────────────────────────────────────────────────
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// ─── Static Files ─────────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ─── View Engine ──────────────────────────────────────────────────────────────
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ─── Session ──────────────────────────────────────────────────────────────────
app.use(session({
  store: new SQLiteStore({ db: 'sessions.sqlite', dir: './' }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,               // Prevents JS access to cookie
    secure: process.env.NODE_ENV === 'production', // HTTPS only in prod
    sameSite: 'strict',           // CSRF protection
    maxAge: 1000 * 60 * 60,       // 1 hour
  },
}));

// ─── CSRF Protection ─────────────────────────────────────────────────────────
const csrfProtection = csrf();
app.use(csrfProtection);

// Make CSRF token available in all views
app.use((req, res, next) => {
  res.locals.csrfToken = req.csrfToken();
  res.locals.user = req.session.user || null;
  next();
});

// ─── Logging ─────────────────────────────────────────────────────────────────
app.use(logger.httpLogger);

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/', authRoutes(authLimiter));
app.use('/student', studentRoutes);
app.use('/admin', adminRoutes);

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).render('error', { message: 'Page not found', code: 404 });
});

// ─── Global Error Handler (Secure — no stack traces exposed) ─────────────────
app.use((err, req, res, next) => {
  if (err.code === 'EBADCSRFTOKEN') {
    logger.appLogger.warn(`CSRF attack detected from IP: ${req.ip}`);
    return res.status(403).render('error', {
      message: 'Form session expired. Please go back and try again.',
      code: 403,
    });
  }
  logger.appLogger.error(`Unhandled error: ${err.message}`);
  // Never expose error details to the client
  res.status(500).render('error', {
    message: 'An internal server error occurred.',
    code: 500,
  });
});

// ─── Init DB & Start ─────────────────────────────────────────────────────────
initDB();
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logger.appLogger.info(`Server started on port ${PORT}`);
  console.log(`✅ Server running at http://localhost:${PORT}`);
});