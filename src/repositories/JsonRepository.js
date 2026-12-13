const fs = require('fs');
const path = require('path');

class JsonRepository {
  constructor(filePath) {
    this.filePath = filePath;
    this.ensureFileExists();
  }

  ensureFileExists() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(this.filePath)) {
      fs.writeFileSync(this.filePath, JSON.stringify([], null, 2), 'utf8');
    }
  }

  readAll() {
    this.ensureFileExists();
    const raw = fs.readFileSync(this.filePath, 'utf8').trim();
    if (!raw) {
      return [];
    }
    return JSON.parse(raw);
  }

  writeAll(items) {
    this.ensureFileExists();
    fs.writeFileSync(this.filePath, JSON.stringify(items, null, 2), 'utf8');
    return items;
  }
}

module.exports = JsonRepository;