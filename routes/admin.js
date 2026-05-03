const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const User = require('../models/user');
const Course = require('../models/course');
const { appLogger } = require('../middleware/logger');

router.use(requireAuth, requireAdmin);

// GET /admin/dashboard
router.get('/dashboard', (req, res) => {
  const students = User.getAllStudents();
  const courses = Course.getAllCourses();
  const logs = Course.getAuditLogs();
  res.render('admin/dashboard', { students, courses, logs });
});

// POST /admin/courses/add
router.post('/courses/add', [
  body('title').trim().notEmpty().withMessage('Title required').escape(),
  body('description').trim().escape(),
  body('instructor').trim().notEmpty().withMessage('Instructor required').escape(),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.redirect('/admin/dashboard');

  const { title, description, instructor } = req.body;
  Course.createCourse(title, description, instructor);
  appLogger.info(`Admin added course: "${title}"`);
  res.redirect('/admin/dashboard');
});

// ─── NEW: GET /admin/courses/edit/:id ────────────────────────────────────────
router.get('/courses/edit/:id', (req, res) => {
  const courseId = parseInt(req.params.id);
  const course = Course.getCourseById(courseId); 
  
  if (!course) {
    return res.redirect('/admin/dashboard');
  }
  
  res.render('admin/edit_course', { course });
});

// ─── NEW: POST /admin/courses/edit/:id ───────────────────────────────────────
router.post('/courses/edit/:id', [
  body('title').trim().notEmpty().escape(),
  body('description').trim().escape(),
  body('instructor').trim().notEmpty().escape(),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.redirect('/admin/dashboard');

  const id = parseInt(req.params.id);
  const { title, description, instructor } = req.body;
  
  Course.updateCourse(id, title, description, instructor);
  appLogger.info(`Admin updated course ID: ${id}`);
  res.redirect('/admin/dashboard');
});

// POST /admin/courses/delete
router.post('/courses/delete', (req, res) => {
  const id = parseInt(req.body.course_id);
  if (!id) return res.redirect('/admin/dashboard');
  Course.deleteCourse(id);
  appLogger.info(`Admin deleted course ID: ${id}`);
  res.redirect('/admin/dashboard');
});

// POST /admin/users/delete
router.post('/users/delete', (req, res) => {
  const id = parseInt(req.body.user_id);
  if (!id) return res.redirect('/admin/dashboard');
  // Prevent admin from deleting themselves
  if (id === req.session.user.id) return res.redirect('/admin/dashboard');
  User.deleteUser(id);
  appLogger.info(`Admin deleted user ID: ${id}`);
  res.redirect('/admin/dashboard');
});

module.exports = router;