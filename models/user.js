const { getDB } = require('../config/database');
const bcrypt = require('bcrypt');

const SALT_ROUNDS = 12;

function findByUsername(username) {
  // Parameterized query — prevents SQL Injection
  return getDB().prepare('SELECT * FROM users WHERE username = ?').get(username);
}

function findByEmail(email) {
  return getDB().prepare('SELECT * FROM users WHERE email = ?').get(email);
}

function findById(id) {
  return getDB().prepare('SELECT id, username, email, role, created_at FROM users WHERE id = ?').get(id);
}

function getAllStudents() {
  return getDB().prepare("SELECT id, username, email, created_at FROM users WHERE role = 'student'").all();
}

async function createUser(username, email, password, role = 'student') {
  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
  return getDB()
    .prepare('INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(username, email, password_hash, role);
}

async function verifyPassword(plainText, hash) {
  return bcrypt.compare(plainText, hash);
}

function deleteUser(id) {
  return getDB().prepare('DELETE FROM users WHERE id = ?').run(id);
}

module.exports = { findByUsername, findByEmail, findById, getAllStudents, createUser, verifyPassword, deleteUser };