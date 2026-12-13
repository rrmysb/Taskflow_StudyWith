class Exam {
  constructor({ code, name, authority = 'OSYM', examDate }) {
    this.code = String(code).trim().toUpperCase();
    this.name = String(name).trim();
    this.authority = String(authority).trim(); // 'OSYM' | 'MEB'
    this.examDate = examDate;
  }

  getDaysRemaining() {
    const diffMs = new Date(this.examDate).getTime() - Date.now();
    return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  }

  toJSON() {
    return {
      code: this.code,
      name: this.name,
      authority: this.authority,
      examDate: this.examDate,
      daysRemaining: this.getDaysRemaining()
    };
  }
}

module.exports = Exam;