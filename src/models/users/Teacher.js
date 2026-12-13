const BaseUser = require('./BaseUser');

class Teacher extends BaseUser {
  constructor(data = {}) {
    super({ ...data, role: 'teacher' });
    this.branch = String(data.branch || '').trim();
    this.classes = Array.isArray(data.classes) ? data.classes : [];
    this.bio = String(data.bio || '').trim();
  }

  addClass(classId) {
    if (classId === undefined || classId === null || classId === '') return;
    const normalized = Number.isNaN(Number(classId)) ? String(classId) : Number(classId);
    if (!this.classes.some((c) => String(c) === String(normalized))) {
      this.classes.push(normalized);
    }
  }

  toJSON() {
    return {
      ...super.toJSON(),
      branch: this.branch,
      classes: this.classes,
      bio: this.bio
    };
  }
}

module.exports = Teacher;