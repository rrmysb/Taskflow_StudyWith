class Assignment {
  static VALID_STATUSES = ['assigned', 'in-progress', 'completed'];

  constructor({
    id,
    title,
    content = '',
    startDate = null,
    dueDate = null,
    teacherId,
    studentId,
    classId = null,
    status = 'assigned',
    submission = '',
    submissionNote = '',
    submitted = false,
    feedback = '',
    submittedAt = null,
    createdAt,
    updatedAt
  }) {
    if (!title || !String(title).trim()) {
      const err = new Error('Ödev başlığı (title) zorunludur.');
      err.statusCode = 400;
      throw err;
    }

    if (!teacherId) {
      const err = new Error('Öğretmen bilgisi (teacherId) zorunludur.');
      err.statusCode = 400;
      throw err;
    }

    if (!studentId) {
      const err = new Error('Öğrenci bilgisi (studentId) zorunludur.');
      err.statusCode = 400;
      throw err;
    }

    if (!Assignment.VALID_STATUSES.includes(status)) {
      const err = new Error(
        `Geçersiz ödev durumu (${status}). Geçerli durumlar: ${Assignment.VALID_STATUSES.join(', ')}`
      );
      err.statusCode = 400;
      throw err;
    }

    const nowIso = new Date().toISOString();
    const cleanSubmission =
      submission !== undefined && submission !== null ? String(submission).trim() : '';
    const cleanSubmissionNote =
      submissionNote !== undefined && submissionNote !== null
        ? String(submissionNote).trim()
        : '';
    const isSubmitted =
      Boolean(submitted) || Boolean(cleanSubmission) || Boolean(cleanSubmissionNote);

    const resolvedSubmittedAt =
      submittedAt !== undefined && submittedAt !== null
        ? submittedAt
        : isSubmitted || status === 'completed'
          ? nowIso
          : null;

    let resolvedStatus = status;
    if (isSubmitted && status === 'assigned') {
      resolvedStatus = 'in-progress';
    }

    this.id = Number(id);
    this.title = String(title).trim();
    this.content = content !== undefined && content !== null ? String(content).trim() : '';
    this.startDate = startDate || nowIso;
    this.dueDate = dueDate || null;
    this.teacherId = String(teacherId);
    this.studentId = String(studentId);
    this.classId =
      classId !== null && classId !== undefined && classId !== '' ? Number(classId) : null;
    this.status = resolvedStatus;
    this.submission = cleanSubmission;
    this.submissionNote = cleanSubmissionNote;
    this.submitted = isSubmitted;
    this.feedback = feedback !== undefined && feedback !== null ? String(feedback).trim() : '';
    this.submittedAt = resolvedSubmittedAt;
    this.createdAt = createdAt || nowIso;
    this.updatedAt = updatedAt || nowIso;
  }

  getStatusMeta(now = new Date()) {
    const isCompleted = this.status === 'completed';
    const isOverdue =
      !isCompleted && this.dueDate ? new Date(this.dueDate).getTime() < now.getTime() : false;

    let statusLabel = 'Atandı';
    let statusColor = 'default';

    if (isCompleted) {
      statusLabel = 'Tamamlandı';
      statusColor = 'green';
    } else if (isOverdue) {
      statusLabel = 'Süresi Geçti';
      statusColor = 'red';
    } else if (this.status === 'in-progress') {
      statusLabel = 'Devam Ediyor';
      statusColor = 'yellow';
    }

    return {
      isCompleted,
      isOverdue,
      statusLabel,
      statusColor
    };
  }

  toJSON() {
    const meta = this.getStatusMeta();
    return {
      id: this.id,
      title: this.title,
      content: this.content,
      startDate: this.startDate,
      dueDate: this.dueDate,
      teacherId: this.teacherId,
      studentId: this.studentId,
      classId: this.classId,
      status: this.status,
      statusLabel: meta.statusLabel,
      statusColor: meta.statusColor,
      isOverdue: meta.isOverdue,
      submission: this.submission,
      submissionNote: this.submissionNote,
      submitted: this.submitted,
      feedback: this.feedback,
      submittedAt: this.submittedAt,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = Assignment;