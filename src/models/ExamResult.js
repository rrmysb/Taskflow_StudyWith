class ExamResult {
  constructor({
    id,
    studentId,
    classId = null,
    examName,
    examType = 'GENEL',
    courseName = 'Genel',
    durationMinutes = 0,
    examDate,
    correctCount = 0,
    wrongCount = 0,
    blankCount = 0,
    net = null,
    score = null,
    subjects = [],
    notes = '',
    createdAt,
    updatedAt
  }) {
    if (!studentId) {
      const err = new Error('Öğrenci bilgisi (studentId) zorunludur.');
      err.statusCode = 400;
      throw err;
    }
    if (!examName || !String(examName).trim()) {
      const err = new Error('Deneme adı (examName) zorunludur.');
      err.statusCode = 400;
      throw err;
    }

    const normalizedSubjects = Array.isArray(subjects)
      ? subjects.map((s) => {
          const sc = Number(s.correctCount) || 0;
          const sw = Number(s.wrongCount) || 0;
          const sb = Number(s.blankCount) || 0;
          if (sc < 0 || sw < 0 || sb < 0) {
            const err = new Error('Ders doğru, yanlış ve boş sayıları negatif olamaz.');
            err.statusCode = 400;
            throw err;
          }
          const sNet =
            s.net !== undefined && s.net !== null && s.net !== ''
              ? Number(s.net)
              : Number((sc - sw * 0.25).toFixed(2));

          return {
            courseName: String(s.courseName || s.name || '').trim(),
            correctCount: sc,
            wrongCount: sw,
            blankCount: sb,
            net: sNet
          };
        })
      : [];

    const hasSubjects = normalizedSubjects.length > 0;
    const c = hasSubjects
      ? normalizedSubjects.reduce((acc, s) => acc + s.correctCount, 0)
      : Number(correctCount) || 0;
    const w = hasSubjects
      ? normalizedSubjects.reduce((acc, s) => acc + s.wrongCount, 0)
      : Number(wrongCount) || 0;
    const b = hasSubjects
      ? normalizedSubjects.reduce((acc, s) => acc + s.blankCount, 0)
      : Number(blankCount) || 0;

    if (c < 0 || w < 0 || b < 0) {
      const err = new Error('Doğru, yanlış ve boş sayıları negatif olamaz.');
      err.statusCode = 400;
      throw err;
    }

    const computedNet = hasSubjects
      ? Number(
          normalizedSubjects.reduce((acc, s) => acc + (Number(s.net) || 0), 0).toFixed(2)
        )
      : Number((c - w * 0.25).toFixed(2));

    const finalNet =
      net !== null && net !== undefined && net !== '' ? Number(net) : computedNet;

    const nowIso = new Date().toISOString();

    this.id = Number(id);
    this.studentId = String(studentId);
    this.classId =
      classId !== null && classId !== undefined && classId !== '' ? Number(classId) : null;
    this.examName = String(examName).trim();
    this.examType = String(examType || 'GENEL').trim().toUpperCase();
    this.courseName =
      String(
        courseName ||
          (normalizedSubjects.length === 1 && normalizedSubjects[0].courseName
            ? normalizedSubjects[0].courseName
            : 'Genel')
      ).trim() || 'Genel';
    this.durationMinutes = Number(durationMinutes) || 0;
    this.examDate = examDate || nowIso;
    this.correctCount = c;
    this.wrongCount = w;
    this.blankCount = b;
    this.net = finalNet;
    this.score = score !== null && score !== undefined && score !== '' ? Number(score) : null;
    this.subjects = normalizedSubjects;
    this.notes = notes !== undefined && notes !== null ? String(notes).trim() : '';
    this.createdAt = createdAt || nowIso;
    this.updatedAt = updatedAt || nowIso;
  }

  toJSON() {
    return {
      id: this.id,
      studentId: this.studentId,
      classId: this.classId,
      examName: this.examName,
      examType: this.examType,
      courseName: this.courseName,
      durationMinutes: this.durationMinutes,
      examDate: this.examDate,
      correctCount: this.correctCount,
      wrongCount: this.wrongCount,
      blankCount: this.blankCount,
      net: this.net,
      score: this.score,
      subjects: this.subjects,
      notes: this.notes,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = ExamResult;