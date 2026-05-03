# Secure Student Portal

A secure web application built with **Node.js / Express / SQLite** as the final project for the **Secure Programming** course. The portal demonstrates defence-in-depth security — every layer from HTTP headers to database queries applies independent controls against OWASP Top 10 vulnerabilities.

---

## Table of Contents

- [Features](#features)
- [Security Controls](#security-controls)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Running the Application](#running-the-application)
- [Default Accounts](#default-accounts)
- [Environment Variables](#environment-variables)
- [Security Testing](#security-testing)
- [SAST — Static Analysis](#sast--static-analysis)
- [DAST — Dynamic Analysis](#dast--dynamic-analysis)
- [Tech Stack](#tech-stack)
- [License](#license)

---

## Features

### Student role
- Register and log in securely
- Browse available courses
- Enroll and unenroll from courses
- View personal dashboard

### Admin role
- Add, edit, and delete courses
- View and delete student accounts
- View audit logs of all user actions

---

## Security Controls

| Control | Implementation |
|---|---|
| Password hashing | bcrypt with 12 salt rounds |
| SQL injection prevention | `better-sqlite3` prepared statements — no string concatenation |
| XSS protection | `express-validator` `.escape()` + EJS auto-escaping + Helmet CSP |
| CSRF protection | `csurf` token on every state-changing form |
| Session security | `httpOnly`, `secure`, `sameSite: strict`, 1-hour expiry, session regeneration on login |
| Rate limiting | 200 req / 15 min global · 10 req / 15 min on auth routes |
| Security headers | Helmet sets CSP, X-Frame-Options, HSTS, X-Content-Type-Options, and more |
| Role-based access | `requireAuth`, `requireAdmin`, `requireStudent` middleware on all protected routes |
| Error handling | Global handler — generic messages only, stack traces never sent to client |
| Audit logging | Winston logs all auth events, admin actions, and security warnings to `logs/app.log` |

---

## Project Structure

```
secure-student-portal/
├── app.js                  # Express app entry point — middleware stack, routes, error handler
├── .env                    # Environment variables (never commit this)
├── .gitignore
├── package.json
│
├── config/
│   └── database.js         # SQLite initialisation — creates tables and seeds admin account
│
├── middleware/
│   ├── auth.js             # requireAuth, requireAdmin, requireStudent
│   ├── csrf.js             # CSRF middleware setup
│   └── logger.js           # Winston logger configuration
│
├── models/
│   └── user.js             # User model — findByUsername, findById, create, verifyPassword
│
├── routes/
│   ├── auth.js             # GET/POST /login, /register, /logout
│   ├── student.js          # GET /student/dashboard, POST /student/enroll, /unenroll
│   └── admin.js            # GET/POST /admin/dashboard, /courses/*, /users/delete
│
├── views/
│   ├── layout.ejs          # Base template with CSRF meta tag
│   ├── login.ejs
│   ├── register.ejs
│   ├── error.ejs
│   ├── student/
│   │   └── dashboard.ejs
│   └── admin/
│       └── dashboard.ejs
│
├── public/                 # Static assets (CSS, client-side JS)
│
├── logs/
│   └── app.log             # Winston output (auto-created on first run)
│
├── database.sqlite         # Main database — users, courses, enrollments, audit_logs
└── sessions.sqlite         # Session store (connect-sqlite3)
```

---

## Prerequisites

- **Node.js** v18 or higher
- **npm** v9 or higher

Check your versions:
```bash
node --version
npm --version
```

---

## Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-username/secure-student-portal.git
cd secure-student-portal

# 2. Install dependencies
npm install

# 3. Create the environment file
cp .env.example .env
```

Edit `.env` and set a strong secret:
```
SESSION_SECRET=replace_this_with_a_64_char_random_string
NODE_ENV=development
PORT=3000
```

Generate a secure secret with:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

## Running the Application

```bash
# Production mode
npm start

# Development mode (auto-restart on file changes)
npm run dev
```

Then open your browser at: **http://localhost:3000**

The database and all tables are created automatically on first run. No migration step needed.

---

## Default Accounts

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `Admin@1234` |

> **Important:** Change the admin password immediately in any non-local environment.

Register a student account through the UI at `/register`.

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `SESSION_SECRET` | Secret key for signing session cookies — must be long and random | *(required)* |
| `NODE_ENV` | Set to `production` to enable secure cookie flag | `development` |
| `PORT` | Port the server listens on | `3000` |

---

## Security Testing

Run each test against the locally running app. See the technical report for full screenshots and results.

### SQL injection
```
Username field: ' OR '1'='1
Username field: ' UNION SELECT * FROM users--
Expected: Login fails — parameterised queries block injection
```

### XSS
```
Register username: <script>alert('XSS')</script>
Course title (admin): <img src=x onerror="alert('XSS')">
Expected: Input rejected or rendered as escaped text — no script executes
```

### Authentication bypass
```
Visit /student/dashboard without logging in
Visit /admin/dashboard as a student account
Expected: Redirect to /login or 403 Forbidden
```

### CSRF
```javascript
// Run in browser console while logged in as student
fetch('/student/enroll', {
  method: 'POST',
  body: 'course_id=1',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
});
// Expected: 403 — invalid CSRF token
```

---

## SAST — Static Analysis

See [`SAST_GUIDE.md`](./SAST_GUIDE.md) for the full step-by-step walkthrough.

Quick start:
```bash
npm install -g semgrep
semgrep --config=p/nodejs scan .
```

---

## DAST — Dynamic Analysis

See [`DAST_GUIDE.md`](./DAST_GUIDE.md) for the full OWASP ZAP walkthrough.

Quick start:
```bash
# Start the app first
npm start

# Run ZAP baseline scan
docker run -t ghcr.io/zaproxy/zaproxy:stable zap-baseline.py \
  -t http://host.docker.internal:3000
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 18+ |
| Framework | Express 4.x |
| Database | SQLite via `better-sqlite3` |
| Templating | EJS |
| Session store | `connect-sqlite3` |
| Password hashing | `bcrypt` (12 rounds) |
| CSRF | `csurf` |
| Security headers | `helmet` |
| Input validation | `express-validator` |
| Rate limiting | `express-rate-limit` |
| Logging | `winston` |

---

## License

MIT — for educational use only.
