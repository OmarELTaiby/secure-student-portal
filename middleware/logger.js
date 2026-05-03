const winston = require('winston');
const path = require('path');
const fs = require('fs');

// Ensure logs directory exists
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir);

const appLogger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ timestamp, level, message }) =>
      `[${timestamp}] ${level.toUpperCase()}: ${message}`
    )
  ),
  transports: [
    new winston.transports.File({ filename: path.join(logsDir, 'app.log') }),
    new winston.transports.Console(),
  ],
});

// HTTP request logger middleware
function httpLogger(req, res, next) {
  // Never log sensitive fields like passwords
  appLogger.info(`${req.method} ${req.url} — IP: ${req.ip} — User: ${req.session?.user?.username || 'guest'}`);
  next();
}

module.exports = { appLogger, httpLogger };