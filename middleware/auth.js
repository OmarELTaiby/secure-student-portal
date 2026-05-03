// Middleware to protect routes — must be logged in
function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.redirect('/login');
  }
  next();
}

// Middleware to restrict to admin role only
function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.status(403).render('error', {
      message: 'Access denied. Admins only.',
      code: 403,
    });
  }
  next();
}

// Middleware to restrict to student role only
function requireStudent(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'student') {
    return res.status(403).render('error', {
      message: 'Access denied. Students only.',
      code: 403,
    });
  }
  next();
}

module.exports = { requireAuth, requireAdmin, requireStudent };