const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/user');
const { appLogger } = require('../middleware/logger');

module.exports = function (authLimiter) {
  const router = express.Router();

  // GET /login
  router.get('/login', (req, res) => {
    if (req.session.user) return res.redirect('/');
    res.render('login', { errors: [], csrfToken: req.csrfToken() });
  });

  // POST /login — with rate limiting + input validation
  router.post('/login', authLimiter, [
    body('username').trim().notEmpty().withMessage('Username is required').escape(),
    body('password').notEmpty().withMessage('Password is required'),
  ], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.render('login', { errors: errors.array(), csrfToken: req.csrfToken() });
    }

    const { username, password } = req.body;

    try {
      const user = User.findByUsername(username);

      // Generic error message — don't reveal if username exists
      if (!user || !(await User.verifyPassword(password, user.password_hash))) {
        appLogger.warn(`Failed login attempt for username: "${username}" from IP: ${req.ip}`);
        return res.render('login', {
          errors: [{ msg: 'Invalid username or password.' }],
          csrfToken: req.csrfToken(),
        });
      }

      // Regenerate session on login to prevent session fixation
      req.session.regenerate((err) => {
        if (err) throw err;
        req.session.user = {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
        };
        appLogger.info(`User "${username}" logged in from IP: ${req.ip}`);

        if (user.role === 'admin') return res.redirect('/admin/dashboard');
        return res.redirect('/student/dashboard');
      });
    } catch (err) {
      appLogger.error(`Login error: ${err.message}`);
      res.render('error', { message: 'An error occurred. Please try again.', code: 500 });
    }
  });

  // GET /register
  router.get('/register', (req, res) => {
    if (req.session.user) return res.redirect('/');
    res.render('register', { errors: [], csrfToken: req.csrfToken() });
  });

  // POST /register — server-side validation
  router.post('/register', authLimiter, [
    body('username')
      .trim().notEmpty().withMessage('Username is required')
      .isAlphanumeric().withMessage('Username must be alphanumeric')
      .isLength({ min: 3, max: 20 }).withMessage('Username must be 3–20 characters')
      .escape(),
    body('email')
      .trim().isEmail().withMessage('Valid email is required')
      .normalizeEmail(),
    body('password')
      .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
      .matches(/[A-Z]/).withMessage('Password must contain an uppercase letter')
      .matches(/[0-9]/).withMessage('Password must contain a number')
      .matches(/[!@#$%^&*]/).withMessage('Password must contain a special character'),
    body('confirmPassword').custom((value, { req }) => {
      if (value !== req.body.password) throw new Error('Passwords do not match');
      return true;
    }),
  ], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.render('register', { errors: errors.array(), csrfToken: req.csrfToken() });
    }

    const { username, email, password } = req.body;

    try {
      if (User.findByUsername(username)) {
        return res.render('register', {
          errors: [{ msg: 'Username already taken.' }],
          csrfToken: req.csrfToken(),
        });
      }
      if (User.findByEmail(email)) {
        return res.render('register', {
          errors: [{ msg: 'Email already registered.' }],
          csrfToken: req.csrfToken(),
        });
      }

      await User.createUser(username, email, password, 'student');
      appLogger.info(`New student registered: "${username}"`);
      res.redirect('/login');
    } catch (err) {
      appLogger.error(`Register error: ${err.message}`);
      res.render('error', { message: 'Registration failed. Try again.', code: 500 });
    }
  });

  // POST /logout
  router.post('/logout', (req, res) => {
    const username = req.session.user?.username;
    req.session.destroy(() => {
      appLogger.info(`User "${username}" logged out`);
      res.clearCookie('connect.sid');
      res.redirect('/login');
    });
  });

  // Redirect root
  router.get('/', (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    if (req.session.user.role === 'admin') return res.redirect('/admin/dashboard');
    res.redirect('/student/dashboard');
  });

  return router;
};