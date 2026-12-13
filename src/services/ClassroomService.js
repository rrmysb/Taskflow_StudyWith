const crypto = require('crypto');
const Classroom = require('../models/classroom/Classroom');

class ClassroomService {
  constructor(classroomRepository, userRepository, assignmentRepository) {
    this.classroomRepository = classroomRepository;
    this.userRepository = userRepository;
    this.assignmentRepository = assignmentRepository;
  }

  generateId(list) {
    const used = new Set(list.map((item) => Number(item.id)));
    let candidate = 1000 + Math.floor(Math.random() * 9000);
    let guard = 0;
    while (used.has(candidate) && guard < 9000) {
      candidate = 1000 + ((candidate - 999) % 9000);
      guard += 1;
    }
    return candidate;
  }

  generateClassCode(existingList = []) {
    const usedCodes = new Set(
      existingList.map((c) => String(c.classCode || '').trim().toUpperCase()).filter(Boolean)
    );
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    do {
      code = Array.from({ length: 6 }, () => chars[crypto.randomInt(0, chars.length)]).join('');
    } while (usedCodes.has(code));
    return code;
  }

  _findUser(userId) {
    const users = this.userRepository.readAll();
    return users.find((u) => String(u.id) === String(userId)) || null;
  }

  _assertTeacher(teacherId) {
    const teacher = this._findUser(teacherId);
    if (!teacher || teacher.role !== 'teacher') {
      const err = new Error('Geçerli bir öğretmen bulunamadı. Yalnızca öğretmenler sınıf yönetebilir.');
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

  createClassroom({ name, teacherId, studentIds = [], classCode }) {
    this._assertTeacher(teacherId);

    const uniqueStudents = [...new Set(studentIds.map(String))];
    uniqueStudents.forEach((sid) => this._assertStudent(sid));

    const existing = this.classroomRepository.readAll();
    const id = this.generateId(existing);
    const finalCode = classCode
      ? String(classCode).trim().toUpperCase()
      : this.generateClassCode(existing);

    const classroom = new Classroom({
      id,
      name,
      teacherId,
      studentIds: uniqueStudents,
      classCode: finalCode
    });

    const json = {
      ...classroom.toJSON(),
      classCode: classroom.classCode || finalCode
    };
    existing.push(json);
    this.classroomRepository.writeAll(existing);
    return json;
  }

  joinClassroomByCode(classCode, studentId) {
    this._assertStudent(studentId);
    const normalizedCode = String(classCode || '').trim().toUpperCase();
    if (!normalizedCode) {
      const err = new Error('Geçerli bir sınıf kodu giriniz.');
      err.statusCode = 400;
      throw err;
    }

    const list = this.classroomRepository.readAll();
    const idx = list.findIndex(
      (c) => String(c.classCode || '').trim().toUpperCase() === normalizedCode
    );
    if (idx === -1) {
      const err = new Error('Bu sınıf koduna ait sınıf bulunamadı.');
      err.statusCode = 404;
      throw err;
    }

    const model = new Classroom(list[idx]);
    model.addStudent(studentId);
    const updated = {
      ...model.toJSON(),
      classCode: list[idx].classCode || normalizedCode
    };
    list[idx] = updated;
    this.classroomRepository.writeAll(list);
    return updated;
  }

  getAllClassrooms(filters = {}) {
    let list = this.classroomRepository.readAll();
    if (filters.teacherId) {
      list = list.filter((c) => String(c.teacherId) === String(filters.teacherId));
    }
    if (filters.studentId) {
      list = list.filter(
        (c) => Array.isArray(c.studentIds) && c.studentIds.includes(String(filters.studentId))
      );
    }
    if (filters.classCode) {
      const code = String(filters.classCode).trim().toUpperCase();
      list = list.filter((c) => String(c.classCode || '').trim().toUpperCase() === code);
    }
    return list;
  }

  getClassroomById(id) {
    const list = this.classroomRepository.readAll();
    const found = list.find((c) => Number(c.id) === Number(id));
    if (!found) {
      const err = new Error('Sınıf bulunamadı.');
      err.statusCode = 404;
      throw err;
    }
    return found;
  }

  addStudentToClassroom(classId, { teacherId, studentId }) {
    const list = this.classroomRepository.readAll();
    const idx = list.findIndex((c) => Number(c.id) === Number(classId));
    if (idx === -1) {
      const err = new Error('Sınıf bulunamadı.');
      err.statusCode = 404;
      throw err;
    }

    if (String(list[idx].teacherId) !== String(teacherId)) {
      const err = new Error(
        'Her sınıfın yalnızca bir öğretmeni vardır; yalnızca sınıfın öğretmeni öğrenci ekleyebilir.'
      );
      err.statusCode = 403;
      throw err;
    }

    this._assertStudent(studentId);
    const model = new Classroom(list[idx]);
    model.addStudent(studentId);

    const updated = {
      ...model.toJSON(),
      classCode: list[idx].classCode
    };
    list[idx] = updated;
    this.classroomRepository.writeAll(list);
    return updated;
  }

  removeStudentFromClassroom(classId, studentId, teacherId) {
    const list = this.classroomRepository.readAll();
    const idx = list.findIndex((c) => Number(c.id) === Number(classId));
    if (idx === -1) {
      const err = new Error('Sınıf bulunamadı.');
      err.statusCode = 404;
      throw err;
    }

    if (String(list[idx].teacherId) !== String(teacherId)) {
      const err = new Error('Yalnızca sınıfın kendi öğretmeni öğrenci çıkarabilir.');
      err.statusCode = 403;
      throw err;
    }

    const model = new Classroom(list[idx]);
    model.removeStudent(studentId);

    const updated = {
      ...model.toJSON(),
      classCode: list[idx].classCode
    };
    list[idx] = updated;
    this.classroomRepository.writeAll(list);
    return updated;
  }

  getStudentsProgress(classId, teacherId) {
    const classroom = this.getClassroomById(classId);
    if (String(classroom.teacherId) !== String(teacherId)) {
      const err = new Error('Bu sınıfın öğrenci takibini yalnızca sınıfın öğretmeni görüntüleyebilir.');
      err.statusCode = 403;
      throw err;
    }

    const allAssignments = this.assignmentRepository ? this.assignmentRepository.readAll() : [];
    const now = new Date();

    const students = (classroom.studentIds || []).map((studentId) => {
      const user = this._findUser(studentId);
      const studentAssignments = allAssignments.filter(
        (a) => String(a.studentId) === String(studentId) && String(a.classId) === String(classId)
      );

      const completed = studentAssignments.filter((a) => a.status === 'completed').length;
      const inProgress = studentAssignments.filter((a) => a.status === 'in-progress').length;
      const assigned = studentAssignments.filter((a) => a.status === 'assigned').length;
      const overdue = studentAssignments.filter(
        (a) => a.status !== 'completed' && a.dueDate && new Date(a.dueDate) < now
      ).length;

      return {
        studentId,
        fullName: user
          ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.username
          : 'Bilinmeyen Öğrenci',
        username: user ? user.username : null,
        totalAssignments: studentAssignments.length,
        completed,
        inProgress,
        assigned,
        overdue,
        assignments: studentAssignments
      };
    });

    return {
      classId: classroom.id,
      className: classroom.name,
      classCode: classroom.classCode || null,
      teacherId: classroom.teacherId,
      studentCount: (classroom.studentIds || []).length,
      maxCapacity: Classroom.MAX_CAPACITY,
      students
    };
  }

  getTeacherSummary(teacherId) {
    const teacher = this._assertTeacher(teacherId);
    const allClassrooms = this.classroomRepository.readAll();
    const teacherClasses = allClassrooms.filter((c) => String(c.teacherId) === String(teacherId));
    const allAssignments = this.assignmentRepository ? this.assignmentRepository.readAll() : [];
    const now = new Date();

    const uniqueStudentSet = new Set();
    let totalAssignments = 0;
    let totalCompleted = 0;
    let totalInProgress = 0;
    let totalAssigned = 0;
    let totalOverdue = 0;

    const classSummaries = teacherClasses.map((cls) => {
      const studentIds = Array.isArray(cls.studentIds) ? cls.studentIds.map(String) : [];
      studentIds.forEach((sid) => uniqueStudentSet.add(sid));

      const clsAssignments = allAssignments.filter(
        (a) =>
          String(a.classId) === String(cls.id) ||
          (String(a.teacherId) === String(teacherId) && Number(a.classId) === Number(cls.id))
      );

      const completed = clsAssignments.filter((a) => a.status === 'completed').length;
      const inProgress = clsAssignments.filter((a) => a.status === 'in-progress').length;
      const assigned = clsAssignments.filter((a) => a.status === 'assigned').length;
      const overdue = clsAssignments.filter(
        (a) => a.status !== 'completed' && a.dueDate && new Date(a.dueDate) < now
      ).length;
      const total = clsAssignments.length;
      const completionRate = total > 0 ? Number(((completed / total) * 100).toFixed(1)) : 0;

      totalAssignments += total;
      totalCompleted += completed;
      totalInProgress += inProgress;
      totalAssigned += assigned;
      totalOverdue += overdue;

      return {
        classId: cls.id,
        className: cls.name,
        classCode: cls.classCode || null,
        studentCount: studentIds.length,
        maxCapacity: Classroom.MAX_CAPACITY,
        totalAssignments: total,
        completed,
        inProgress,
        assigned,
        overdue,
        completionRate
      };
    });

    const overallCompletionRate =
      totalAssignments > 0 ? Number(((totalCompleted / totalAssignments) * 100).toFixed(1)) : 0;

    return {
      teacherId: String(teacherId),
      teacherName:
        `${teacher.firstName || ''} ${teacher.lastName || ''}`.trim() || teacher.username || String(teacherId),
      totalClassrooms: teacherClasses.length,
      uniqueStudentCount: uniqueStudentSet.size,
      totalAssignments,
      completed: totalCompleted,
      inProgress: totalInProgress,
      assigned: totalAssigned,
      overdue: totalOverdue,
      overallCompletionRate,
      classrooms: classSummaries
    };
  }

  deleteClassroom(classId, teacherId) {
    const list = this.classroomRepository.readAll();
    const found = list.find((c) => Number(c.id) === Number(classId));
    if (!found) {
      const err = new Error('Sınıf bulunamadı.');
      err.statusCode = 404;
      throw err;
    }
    if (String(found.teacherId) !== String(teacherId)) {
      const err = new Error('Yalnızca sınıfın kendi öğretmeni sınıfı silebilir.');
      err.statusCode = 403;
      throw err;
    }
    const next = list.filter((c) => Number(c.id) !== Number(classId));
    this.classroomRepository.writeAll(next);
    return { deletedId: Number(classId) };
  }
}

module.exports = ClassroomService;