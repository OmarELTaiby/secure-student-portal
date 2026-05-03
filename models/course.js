const { getDB } = require('../config/database');

function getAllCourses() {
  return getDB().prepare('SELECT * FROM courses').all();
}

function getCourseById(id) {
  return getDB().prepare('SELECT * FROM courses WHERE id = ?').get(id);
}

function createCourse(title, description, instructor) {
  return getDB()
    .prepare('INSERT INTO courses (title, description, instructor) VALUES (?, ?, ?)')
    .run(title, description, instructor);
}

function deleteCourse(id) {
  return getDB().prepare('DELETE FROM courses WHERE id = ?').run(id);
}

function getEnrolledCourses(userId) {
  return getDB().prepare(`
    SELECT c.* FROM courses c
    JOIN enrollments e ON c.id = e.course_id
    WHERE e.user_id = ?
  `).all(userId);
}

function enrollStudent(userId, courseId) {
  return getDB()
    .prepare('INSERT OR IGNORE INTO enrollments (user_id, course_id) VALUES (?, ?)')
    .run(userId, courseId);
}

function unenrollStudent(userId, courseId) {
  return getDB()
    .prepare('DELETE FROM enrollments WHERE user_id = ? AND course_id = ?')
    .run(userId, courseId);
}
// Add this function with your other database methods
function updateCourse(id, title, description, instructor) {
  const db = getDB(); // Use whatever variable holds your better-sqlite3 connection
  const stmt = db.prepare('UPDATE courses SET title = ?, description = ?, instructor = ? WHERE id = ?');
  return stmt.run(title, description, instructor, id);
}

function logAudit(userId, action, ip) {
  return getDB()
    .prepare('INSERT INTO audit_logs (user_id, action, ip) VALUES (?, ?, ?)')
    .run(userId, action, ip);
}

function getAuditLogs() {
  return getDB().prepare(`
    SELECT a.*, u.username FROM audit_logs a
    LEFT JOIN users u ON a.user_id = u.id
    ORDER BY a.timestamp DESC LIMIT 100
  `).all();
}

module.exports = {
  getAllCourses, getCourseById, createCourse, deleteCourse,
  getEnrolledCourses, enrollStudent, unenrollStudent,
  logAudit, getAuditLogs,updateCourse
};