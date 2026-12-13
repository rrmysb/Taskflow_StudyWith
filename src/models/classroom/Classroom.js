class Classroom {
  static MAX_CAPACITY = 50;

  constructor({ id, name, teacherId, studentIds = [], classCode = null, createdAt, updatedAt }) {
    if (!name || !String(name).trim()) {
      const err = new Error('Sınıf adı zorunludur.');
      err.statusCode = 400;
      throw err;
    }
    if (!teacherId) {
      const err = new Error('Her sınıfın bir öğretmeni (teacherId) olmalıdır.');
      err.statusCode = 400;
      throw err;
    }

    const uniqueStudents = [...new Set(studentIds.map(String))];
    if (uniqueStudents.length > Classroom.MAX_CAPACITY) {
      const err = new Error(`Bir sınıfta en fazla ${Classroom.MAX_CAPACITY} öğrenci bulunabilir.`);
      err.statusCode = 400;
      throw err;
    }

    this.id = Number(id);
    this.name = String(name).trim();
    this.teacherId = String(teacherId);
    this.studentIds = uniqueStudents;
    this.classCode = classCode ? String(classCode).trim().toUpperCase() : null;
    this.createdAt = createdAt || new Date().toISOString();
    this.updatedAt = updatedAt || new Date().toISOString();
  }

  addStudent(studentId) {
    const idStr = String(studentId);
    if (this.studentIds.includes(idStr)) {
      const err = new Error('Bu öğrenci zaten bu sınıfa kayıtlı.');
      err.statusCode = 409;
      throw err;
    }
    if (this.studentIds.length >= Classroom.MAX_CAPACITY) {
      const err = new Error(`Sınıf kapasitesi dolu (maksimum ${Classroom.MAX_CAPACITY} öğrenci).`);
      err.statusCode = 400;
      throw err;
    }
    this.studentIds.push(idStr);
    this.updatedAt = new Date().toISOString();
  }

  removeStudent(studentId) {
    const idStr = String(studentId);
    if (!this.studentIds.includes(idStr)) {
      const err = new Error('Öğrenci bu sınıfta bulunamadı.');
      err.statusCode = 404;
      throw err;
    }
    this.studentIds = this.studentIds.filter((id) => id !== idStr);
    this.updatedAt = new Date().toISOString();
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      teacherId: this.teacherId,
      studentIds: this.studentIds,
      classCode: this.classCode,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = Classroom;