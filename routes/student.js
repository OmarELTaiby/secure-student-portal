const express = require('express');
const router = express.Router();
const { requireAuth, requireStudent } = require('../middleware/auth');
const Course = require('../models/course');
const { logAudit } = require('../models/course');
const { appLogger } = require('../middleware/logger');

router.use(requireAuth, requireStudent);

// GET /student/dashboard
router.get('/dashboard', (req, res) => {
  const enrolled = Course.getEnrolledCourses(req.session.user.id);
  const allCourses = Course.getAllCourses();
  res.render('student/dashboard', { enrolled, allCourses });
});

// POST /student/enroll
router.post('/enroll', (req, res) => {
  const courseId = parseInt(req.body.course_id);
  if (!courseId) return res.redirect('/student/dashboard');

  const course = Course.getCourseById(courseId);
  if (!course) return res.redirect('/student/dashboard');

  Course.enrollStudent(req.session.user.id, courseId);
  logAudit(req.session.user.id, `Enrolled in course: ${course.title}`, req.ip);
  appLogger.info(`Student "${req.session.user.username}" enrolled in course ID ${courseId}`);
  res.redirect('/student/dashboard');
});

// POST /student/unenroll
router.post('/unenroll', (req, res) => {
  const courseId = parseInt(req.body.course_id);
  if (!courseId) return res.redirect('/student/dashboard');

  Course.unenrollStudent(req.session.user.id, courseId);
  logAudit(req.session.user.id, `Unenrolled from course ID: ${courseId}`, req.ip);
  res.redirect('/student/dashboard');
});

module.exports = router;