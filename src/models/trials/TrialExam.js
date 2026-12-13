const Note = require('../notes/Note');
const Question = require('../questions/Question');

class TrialExam {
  constructor({
    id,
    username,
    examName,
    examType = 'TYT',
    courseName = 'Genel',
    durationMinutes = 0,
    correctCount = 0,
    wrongCount = 0,
    notes = [],
    questions = [],
    createdAt = new Date().toISOString()
  }) {
    this.id = Number(id);
    this.username = String(username || '').trim();
    this.examName = String(examName || '').trim();
    this.examType = String(examType || 'TYT').trim().toUpperCase();
    this.courseName = String(courseName || 'Genel').trim();
    this.durationMinutes = Number(durationMinutes) || 0;
    this.correctCount = Number(correctCount) || 0;
    this.wrongCount = Number(wrongCount) || 0;
    this.notes = Array.isArray(notes) ? notes : [];
    this.questions = Array.isArray(questions) ? questions : [];
    this.createdAt = createdAt;
  }

  getNet() {
    return Number((this.correctCount - this.wrongCount * 0.25).toFixed(2));
  }

  addNote(noteData = {}) {
    const nextId = this.notes.length
      ? Math.max(...this.notes.map((n) => Number(n.id) || 0)) + 1
      : 1;
    const note = new Note({
      ...noteData,
      id: noteData.id || nextId,
      username: noteData.username || this.username
    }).toJSON();
    this.notes.push(note);
    return note;
  }

  addQuestion(questionData = {}) {
    const nextId = this.questions.length
      ? Math.max(...this.questions.map((q) => Number(q.id) || 0)) + 1
      : 1;
    const question = new Question({
      ...questionData,
      id: questionData.id || nextId,
      username: questionData.username || this.username
    }).toJSON();
    this.questions.push(question);
    return question;
  }

  update({ examName, examType, courseName, durationMinutes, correctCount, wrongCount }) {
    if (examName !== undefined) this.examName = String(examName).trim();
    if (examType !== undefined) this.examType = String(examType).trim().toUpperCase();
    if (courseName !== undefined) this.courseName = String(courseName).trim();
    if (durationMinutes !== undefined) this.durationMinutes = Number(durationMinutes) || 0;
    if (correctCount !== undefined) this.correctCount = Number(correctCount) || 0;
    if (wrongCount !== undefined) this.wrongCount = Number(wrongCount) || 0;
  }

  toJSON() {
    return {
      id: this.id,
      username: this.username,
      examName: this.examName,
      examType: this.examType,
      courseName: this.courseName,
      durationMinutes: this.durationMinutes,
      correctCount: this.correctCount,
      wrongCount: this.wrongCount,
      net: this.getNet(),
      notes: this.notes,
      questions: this.questions,
      createdAt: this.createdAt
    };
  }
}

module.exports = TrialExam;