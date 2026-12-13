const Assignment = require('../models/Assignment');

const norm = (v) => String(v ?? '').trim().toLocaleLowerCase('tr');

class AssignmentService {
  constructor(assignmentRepository, userRepository, classroomRepository) {
    this.assignmentRepository = assignmentRepository;
    this.userRepository = userRepository;
    this.classroomRepository = classroomRepository;
  }

  generateId(list) {
    if (!list.length) return 1;
    return Math.max(...list.map((item) => Number(item.id) || 0)) + 1;
  }

  _findUser(userId) {
    const users = this.userRepository ? this.userRepository.readAll() : [];
    return users.find((u) => String(u.id) === String(userId)) || null;
  }

  _assertTeacher(teacherId) {
    const teacher = this._findUser(teacherId);
    if (!teacher || teacher.role !== 'teacher') {
      const err = new Error('Ödevlendirme yalnızca öğretmen tarafından yapılabilir.');
      err.statusCode = 403;
      throw err;
    }
    return teacher;
  }

  _assertStudent(studentId) {
    const student = this._findUser(studentId);
    if (!student || student.role !== 'student') {
      const err = new Error(`Geçerli bir öğrenci bulunamadı (ID: ${studentId}).`);
      err.statusCode = 404;
      throw err;
    }
    return student;
  }

  _assertClassroomMembership(classId, teacherId, studentId) {
    if (!this.classroomRepository) return null;

    const classrooms = this.classroomRepository.readAll();
    const classroom = classrooms.find((c) => Number(c.id) === Number(classId));
    if (!classroom) {
      const err = new Error(`Sınıf bulunamadı (ID: ${classId}).`);
      err.statusCode = 404;
      throw err;
    }

    if (String(classroom.teacherId) !== String(teacherId)) {
      const err = new Error('Bu sınıfa ödev verebilmek için sınıfın öğretmeni olmalısınız.');
      err.statusCode = 403;
      throw err;
    }

    const members = Array.isArray(classroom.studentIds) ? classroom.studentIds.map(String) : [];
    if (!members.includes(String(studentId))) {
      const err = new Error(
        `Öğrenci (ID: ${studentId}), "${classroom.name}" (ID: ${classroom.id}) sınıfında kayıtlı değil.`
      );
      err.statusCode = 400;
      throw err;
    }

    return classroom;
  }

  _enrichAssignment(row, now = new Date()) {
    const model = new Assignment(row);
    const json = model.toJSON();
    const meta = model.getStatusMeta(now);
    return {
      ...json,
      ...meta
    };
  }

  createAssignment({
    title,
    content,
    startDate,
    dueDate,
    teacherId,
    studentId,
    classId = null,
    feedback = ''
  }) {
    this._assertTeacher(teacherId);
    this._assertStudent(studentId);

    let normalizedClassId = null;
    if (classId !== null && classId !== undefined && classId !== '') {
      const classroom = this._assertClassroomMembership(classId, teacherId, studentId);
      normalizedClassId = classroom ? Number(classroom.id) : Number(classId);
    }

    const list = this.assignmentRepository.readAll();
    const assignment = new Assignment({
      id: this.generateId(list),
      title,
      content,
      startDate,
      dueDate,
      teacherId,
      studentId,
      classId: normalizedClassId,
      feedback
    });

    const json = assignment.toJSON();
    list.push(json);
    this.assignmentRepository.writeAll(list);
    return this._enrichAssignment(json);
  }

  assignToClassroom({ classId, teacherId, title, content, startDate, dueDate, feedback = '' }) {
    this._assertTeacher(teacherId);

    const classrooms = this.classroomRepository.readAll();
    const classroom = classrooms.find((c) => Number(c.id) === Number(classId));
    if (!classroom) {
      const err = new Error('Sınıf bulunamadı.');
      err.statusCode = 404;
      throw err;
    }
    if (String(classroom.teacherId) !== String(teacherId)) {
      const err = new Error('Yalnızca sınıfın kendi öğretmeni bu sınıfa toplu ödev verebilir.');
      err.statusCode = 403;
      throw err;
    }
    if (!Array.isArray(classroom.studentIds) || classroom.studentIds.length === 0) {
      const err = new Error('Sınıfta kayıtlı öğrenci bulunmadığı için toplu ödev atanamadı.');
      err.statusCode = 400;
      throw err;
    }

    const list = [...this.assignmentRepository.readAll()];
    let nextId = this.generateId(list);
    const createdAssignments = [];

    for (const studentId of classroom.studentIds) {
      const assignment = new Assignment({
        id: nextId++,
        title,
        content,
        startDate,
        dueDate,
        teacherId,
        studentId,
        classId: classroom.id,
        feedback
      });
      const json = this._enrichAssignment(assignment.toJSON());
      list.push(json);
      createdAssignments.push(json);
    }

    this.assignmentRepository.writeAll(list);

    return {
      classId: classroom.id,
      className: classroom.name,
      assignedCount: createdAssignments.length,
      assignments: createdAssignments
    };
  }

  getAllAssignments(filters = {}) {
    const now = new Date();
    let list = [...this.assignmentRepository.readAll()].map((a) => this._enrichAssignment(a, now));

    if (filters.teacherId) {
      list = list.filter((a) => String(a.teacherId) === String(filters.teacherId));
    }
    if (filters.studentId) {
      list = list.filter((a) => String(a.studentId) === String(filters.studentId));
    }
    if (filters.classId) {
      list = list.filter((a) => String(a.classId) === String(filters.classId));
    }

    // Öğrenci/genel durum filtresi: completed | in-progress | ongoing | overdue | assigned
    const bucket = String(filters.filter || filters.bucket || filters.status || '')
      .trim()
      .toLowerCase();

    if (bucket === 'completed') {
      list = list.filter((a) => a.status === 'completed');
    } else if (bucket === 'overdue') {
      list = list.filter((a) => a.isOverdue);
    } else if (bucket === 'in-progress' || bucket === 'ongoing' || bucket === 'active') {
      list = list.filter((a) => a.status !== 'completed' && !a.isOverdue);
    } else if (bucket === 'assigned') {
      list = list.filter((a) => a.status === 'assigned' && !a.isOverdue);
    }

    // Teslim durumu filtresi (öğretmen kontrolü: teslim edenler / etmeyenler)
    if (filters.submitted !== undefined && filters.submitted !== '') {
      const wantSubmitted = String(filters.submitted).toLowerCase() === 'true';
      list = list.filter((a) => Boolean(a.submitted) === wantSubmitted);
    }

    // Arama filtresi (başlık, içerik, öğrenci cevabı, geri bildirim)
    const searchQuery = norm(filters.search || filters.q || '');
    if (searchQuery) {
      list = list.filter((a) =>
        [a.title, a.content, a.submission, a.submissionNote, a.feedback]
          .map(norm)
          .some((field) => field.includes(searchQuery))
      );
    }

    if (filters.sort) {
      const dir = filters.order === 'desc' ? -1 : 1;
      list.sort(
        (a, b) =>
          String(a[filters.sort] || '').localeCompare(String(b[filters.sort] || ''), 'tr') * dir
      );
    }

    return list;
  }

  getSubmissionTracking(filters = {}) {
    const rows = this.getAllAssignments({
      teacherId: filters.teacherId,
      classId: filters.classId,
      search: filters.search || filters.q
    });

    const submitted = rows.filter((a) => Boolean(a.submitted));
    const notSubmitted = rows.filter((a) => !a.submitted);

    return {
      total: rows.length,
      submittedCount: submitted.length,
      notSubmittedCount: notSubmitted.length,
      submitted,
      notSubmitted
    };
  }

  getAssignmentById(id) {
    const list = this.assignmentRepository.readAll();
    const found = list.find((a) => Number(a.id) === Number(id));
    if (!found) {
      const err = new Error('Ödev bulunamadı.');
      err.statusCode = 404;
      throw err;
    }
    return this._enrichAssignment(found);
  }

  submitAssignment(id, payload = {}) {
    const submissionText =
      payload.submission !== undefined
        ? payload.submission
        : payload.answer !== undefined
          ? payload.answer
          : '';
    const submissionNote =
      payload.submissionNote !== undefined ? payload.submissionNote : payload.note || '';

    if (!String(submissionText || '').trim() && !String(submissionNote || '').trim()) {
      const err = new Error('Ödev cevabı (submission veya answer) boş olamaz.');
      err.statusCode = 400;
      throw err;
    }

    const list = this.assignmentRepository.readAll();
    const idx = list.findIndex((a) => Number(a.id) === Number(id));
    if (idx === -1) {
      const err = new Error('Ödev bulunamadı.');
      err.statusCode = 404;
      throw err;
    }

    const existing = list[idx];
    const nowIso = new Date().toISOString();
    const nextStatus = existing.status === 'completed' ? 'completed' : 'in-progress';

    const updated = new Assignment({
      ...existing,
      submission:
        String(submissionText || '').trim() || existing.submission || '',
      submissionNote:
        String(submissionNote || '').trim() || existing.submissionNote || '',
      submitted: true,
      submittedAt: existing.submittedAt || nowIso,
      status: nextStatus,
      createdAt: existing.createdAt,
      updatedAt: nowIso
    });

    const json = this._enrichAssignment(updated.toJSON());
    list[idx] = json;
    this.assignmentRepository.writeAll(list);
    return json;
  }

  reviewAssignment(id, payload = {}) {
    if (payload.teacherId) {
      this._assertTeacher(payload.teacherId);
    }

    const list = this.assignmentRepository.readAll();
    const idx = list.findIndex((a) => Number(a.id) === Number(id));
    if (idx === -1) {
      const err = new Error('Ödev bulunamadı.');
      err.statusCode = 404;
      throw err;
    }

    const existing = list[idx];
    const nextFeedback =
      payload.feedback !== undefined
        ? String(payload.feedback).trim()
        : existing.feedback || '';
    const wantsCompleted =
      payload.status === 'completed' || Boolean(payload.completed) || Boolean(payload.markCompleted);

    if (wantsCompleted && !existing.submitted && !payload.allowWithoutSubmission) {
      const err = new Error(
        'Öğrenci ödeve cevap göndermeden ödev tamamlandı işaretlenemez.'
      );
      err.statusCode = 400;
      throw err;
    }

    if (wantsCompleted && !nextFeedback && !payload.allowWithoutFeedback) {
      const err = new Error(
        'Ödevi tamamlandı işaretlemek için öğretmen geri bildirimi (feedback) zorunludur.'
      );
      err.statusCode = 400;
      throw err;
    }

    const nextStatus = wantsCompleted
      ? 'completed'
      : payload.status || (existing.submitted ? 'in-progress' : existing.status);

    const nowIso = new Date().toISOString();
    const updated = new Assignment({
      ...existing,
      feedback: nextFeedback,
      status: nextStatus,
      submittedAt:
        wantsCompleted || existing.submitted ? existing.submittedAt || nowIso : null,
      createdAt: existing.createdAt,
      updatedAt: nowIso
    });

    const json = this._enrichAssignment(updated.toJSON());
    list[idx] = json;
    this.assignmentRepository.writeAll(list);
    return json;
  }

  updateAssignment(id, updates = {}) {
    const list = this.assignmentRepository.readAll();
    const idx = list.findIndex((a) => Number(a.id) === Number(id));
    if (idx === -1) {
      const err = new Error('Ödev bulunamadı.');
      err.statusCode = 404;
      throw err;
    }

    const existing = list[idx];
    const nextSubmission =
      updates.submission !== undefined
        ? String(updates.submission).trim()
        : updates.answer !== undefined
          ? String(updates.answer).trim()
          : existing.submission || '';
    const nextSubmissionNote =
      updates.submissionNote !== undefined
        ? String(updates.submissionNote).trim()
        : existing.submissionNote || '';
    const hasSubmission =
      Boolean(nextSubmission) || Boolean(nextSubmissionNote) || Boolean(updates.submitted);

    const nextFeedback =
      updates.feedback !== undefined ? String(updates.feedback).trim() : existing.feedback || '';

    let nextStatus = updates.status !== undefined ? updates.status : existing.status;
    if (nextStatus === 'completed' && !hasSubmission && !existing.submitted && !updates.allowWithoutSubmission) {
      const err = new Error(
        'Öğrenci ödevi cevaplamadan ödev tamamlandı işaretlenemez.'
      );
      err.statusCode = 400;
      throw err;
    }
    if (nextStatus === 'completed' && !nextFeedback && !updates.allowWithoutFeedback) {
      const err = new Error(
        'Öğretmen geri bildirimi (feedback) girilmeden ödev tamamlandı işaretlenemez.'
      );
      err.statusCode = 400;
      throw err;
    }
    if (hasSubmission && nextStatus === 'assigned') {
      nextStatus = 'in-progress';
    }

    const nowIso = new Date().toISOString();
    let nextSubmittedAt =
      updates.submittedAt !== undefined ? updates.submittedAt : existing.submittedAt || null;

    if ((nextStatus === 'completed' || hasSubmission) && !nextSubmittedAt) {
      nextSubmittedAt = nowIso;
    } else if (nextStatus === 'assigned' && !hasSubmission && updates.submittedAt === undefined) {
      nextSubmittedAt = null;
    }

    const updated = new Assignment({
      ...existing,
      ...updates,
      id: existing.id,
      teacherId: existing.teacherId,
      studentId: existing.studentId,
      classId: existing.classId,
      submission: nextSubmission,
      submissionNote: nextSubmissionNote,
      submitted: hasSubmission || Boolean(existing.submitted && nextStatus !== 'assigned'),
      feedback: nextFeedback,
      status: nextStatus,
      submittedAt: nextSubmittedAt,
      createdAt: existing.createdAt,
      updatedAt: nowIso
    });

    const json = this._enrichAssignment(updated.toJSON());
    list[idx] = json;
    this.assignmentRepository.writeAll(list);
    return json;
  }

  deleteAssignment(id, teacherId) {
    if (!teacherId) {
      const err = new Error('Ödevi silebilmek için teacherId zorunludur.');
      err.statusCode = 400;
      throw err;
    }

    this._assertTeacher(teacherId);

    const list = this.assignmentRepository.readAll();
    const found = list.find((a) => Number(a.id) === Number(id));
    if (!found) {
      const err = new Error('Ödev bulunamadı.');
      err.statusCode = 404;
      throw err;
    }

    if (String(found.teacherId) !== String(teacherId)) {
      const err = new Error('Yalnızca ödevi oluşturan öğretmen silebilir.');
      err.statusCode = 403;
      throw err;
    }

    const next = list.filter((a) => Number(a.id) !== Number(id));
    this.assignmentRepository.writeAll(next);
    return { deletedId: Number(id) };
  }
}

module.exports = AssignmentService;