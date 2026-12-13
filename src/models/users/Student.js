const BaseUser = require('./BaseUser');

class Student extends BaseUser {
  constructor(data = {}) {
    super({ ...data, role: 'student' });
    this.activeExam = data.activeExam || data.examType || null;
    this.exams = Array.isArray(data.exams)
      ? data.exams
      : this.activeExam
      ? [this.activeExam]
      : [];
    this.groupId = data.groupId || null;
    this.avatarUrl = data.avatarUrl || '';
    this.shareWithTeacher = Boolean(data.shareWithTeacher);
    this.points = Number(data.points) || 0;
  }

  selectExam(examCode) {
    const code = String(examCode || '').trim().toUpperCase();
    if (!code) return;
    if (!this.exams.includes(code)) {
      this.exams.push(code);
    }
    this.activeExam = code;
  }

  addPoints(amount) {
    this.points += Number(amount) || 0;
    return this.points;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      activeExam: this.activeExam,
      exams: this.exams,
      groupId: this.groupId,
      avatarUrl: this.avatarUrl,
      shareWithTeacher: this.shareWithTeacher,
      points: this.points
    };
  }
}

module.exports = Student;