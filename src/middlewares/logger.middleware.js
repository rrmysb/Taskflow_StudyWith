const fs = require('fs');
const path = require('path');

const logDir = path.join(__dirname, '../../logs');
const logFilePath = path.join(logDir, 'requests.log');

function ensureLogDirectory() {
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }
}

function formatIstanbulTime(date) {
  return date.toLocaleString('tr-TR', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
}

function loggerMiddleware(req, res, next) {
  const now = new Date();
  const trTime = formatIstanbulTime(now);
  const utcIso = now.toISOString();
  const method = req.method;
  const endpoint = req.originalUrl;
  const logLine = `[${trTime} TR | ${utcIso}] ${method} ${endpoint}\n`;

  console.log(logLine.trim());

  try {
    ensureLogDirectory();
    fs.appendFile(logFilePath, logLine, (err) => {
      if (err) {
        console.error('Log dosyasina yazilirken hata olustu:', err.message);
      }
    });
  } catch (err) {
    console.error('Log dizini olusturulurken hata olustu:', err.message);
  }

  next();
}

module.exports = loggerMiddleware;