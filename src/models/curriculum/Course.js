class Course {
  constructor({ id, examCode, name, coverImage = '' }) {
    this.id = String(id).trim();
    this.examCode = String(examCode).trim().toUpperCase();
    this.name = String(name).trim();
    this.coverImage = coverImage;
  }

  toJSON() {
    return {
      id: this.id,
      examCode: this.examCode,
      name: this.name,
      coverImage: this.coverImage
    };
  }
}

module.exports = Course;