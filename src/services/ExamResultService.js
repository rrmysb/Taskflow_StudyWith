const ExamResult = require('../models/ExamResult');

const norm = (v) => String(v ?? '').trim().toLocaleLowerCase('tr');

class ExamResultService {
  constructor(examResultRepository, userRepository, classroomRepository) {
    this.examResultRepository = examResultRepository;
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

  _getTeacherClassStudentIds(teacherId, filterClassId = null) {
    const classrooms = this.classroomRepository ? this.classroomRepository.readAll() : [];
    const teacherClasses = classrooms.filter((c) => String(c.teacherId) === String(teacherId));

    if (teacherClasses.length === 0) {
      const err = new Error('Bu öğretmene ait sınıf bulunamadı.');
      err.statusCode = 403;
      throw err;
    }

    const targetClasses =
      filterClassId !== null && filterClassId !== undefined && filterClassId !== ''
        ? teacherClasses.filter((c) => Number(c.id) === Number(filterClassId))
        : teacherClasses;

    if (targetClasses.length === 0) {
      const err = new Error('Belirtilen sınıf bu öğretmene ait değil veya bulunamadı.');
      err.statusCode = 403;
      throw err;
    }

    const studentIds = new Set();
    for (const cls of targetClasses) {
      for (const sid of cls.studentIds || []) {
        studentIds.add(String(sid));
      }
    }
    return studentIds;
  }

  _resolveSubjectNet(subj = {}) {
    if (subj.net !== undefined && subj.net !== null && subj.net !== '') {
      const parsed = Number(subj.net);
      if (!Number.isNaN(parsed)) return parsed;
    }
    const c = Number(subj.correctCount) || 0;
    const w = Number(subj.wrongCount) || 0;
    return Number((c - w * 0.25).toFixed(2));
  }

  _resolveNet(row) {
    if (Array.isArray(row.subjects) && row.subjects.length > 0) {
      const subjectSum = row.subjects.reduce(
        (acc, s) => acc + this._resolveSubjectNet(s),
        0
      );
      return Number(subjectSum.toFixed(2));
    }

    if (row.net !== undefined && row.net !== null && row.net !== '') {
      const parsed = Number(row.net);
      if (!Number.isNaN(parsed)) return parsed;
    }

    const c = Number(row.correctCount) || 0;
    const w = Number(row.wrongCount) || 0;
    return Number((c - w * 0.25).toFixed(2));
  }

  _filterAndSort(rows = [], filters = {}) {
    let list = rows.map((r) => ({
      ...r,
      courseName: r.courseName || 'Genel',
      net: this._resolveNet(r)
    }));

    if (filters.teacherId) {
      const allowedStudentIds = this._getTeacherClassStudentIds(filters.teacherId, filters.classId);
      list = list.filter((r) => allowedStudentIds.has(String(r.studentId)));
    } else if (filters.classId) {
      list = list.filter((r) => String(r.classId) === String(filters.classId));
    }

    if (filters.studentId) {
      list = list.filter((r) => String(r.studentId) === String(filters.studentId));
    }

    if (filters.examType) {
      const t = String(filters.examType).trim().toUpperCase();
      list = list.filter((r) => String(r.examType || '').toUpperCase() === t);
    }

    if (filters.courseName || filters.course) {
      const c = norm(filters.courseName || filters.course);
      list = list.filter(
        (r) =>
          norm(r.courseName).includes(c) ||
          (Array.isArray(r.subjects) &&
            r.subjects.some((s) => norm(s.courseName || s.name).includes(c)))
      );
    }

    if (filters.examName || filters.q) {
      const q = norm(filters.examName || filters.q);
      list = list.filter((r) => norm(r.examName).includes(q));
    }

    const sortBy = filters.sort || 'examDate';
    const dir = String(filters.order || 'desc').toLowerCase() === 'asc' ? 1 : -1;

    list.sort((a, b) => {
      if (['id', 'net', 'score', 'correctCount', 'wrongCount', 'durationMinutes'].includes(sortBy)) {
        return ((Number(a[sortBy]) || 0) - (Number(b[sortBy]) || 0)) * dir;
      }
      return String(a[sortBy] || '').localeCompare(String(b[sortBy] || ''), 'tr') * dir;
    });

    return list;
  }

  _buildSummary(rows = []) {
    const totalExams = rows.length;
    const nets = rows.map((r) => this._resolveNet(r));
    const totalNet = nets.reduce((sum, n) => sum + n, 0);
    const overallAverageNet =
      totalExams > 0 ? Number((totalNet / totalExams).toFixed(2)) : 0;

    const courseMap = new Map();
    const addCourseStat = (rawName, netVal) => {
      const courseName = String(rawName || '').trim();
      if (!courseName) return;
      const key = norm(courseName);
      if (!courseMap.has(key)) {
        courseMap.set(key, { courseName, examCount: 0, totalNet: 0 });
      }
      const entry = courseMap.get(key);
      entry.examCount += 1;
      entry.totalNet += Number(netVal) || 0;
    };

    for (const r of rows) {
      if (Array.isArray(r.subjects) && r.subjects.length > 0) {
        for (const s of r.subjects) {
          addCourseStat(s.courseName || s.name, this._resolveSubjectNet(s));
        }
        if (r.courseName && norm(r.courseName) === 'genel') {
          addCourseStat('Genel', this._resolveNet(r));
        }
      } else {
        addCourseStat(r.courseName || 'Genel', this._resolveNet(r));
      }
    }

    const averagesByCourse = Array.from(courseMap.values()).map((entry) => ({
      courseName: entry.courseName,
      examCount: entry.examCount,
      averageNet:
        entry.examCount > 0 ? Number((entry.totalNet / entry.examCount).toFixed(2)) : 0
    }));

    return {
      totalExams,
      overallAverageNet,
      averagesByCourse
    };
  }

  create(data = {}) {
    const user = this._findUser(data.studentId);
    if (!user) {
      const err = new Error(`Öğrenci bulunamadı (ID: ${data.studentId}).`);
      err.statusCode = 404;
      throw err;
    }

    const list = this.examResultRepository.readAll();
    const record = new ExamResult({
      id: this.generateId(list),
      ...data
    });

    const json = record.toJSON();
    list.push(json);
    this.examResultRepository.writeAll(list);
    return json;
  }

  list(filters = {}) {
    const rows = this._filterAndSort(this.examResultRepository.readAll(), filters);
    if (filters.withSummary === 'true') {
      return {
        results: rows,
        summary: this._buildSummary(rows)
      };
    }
    return rows;
  }

  getSummary(filters = {}) {
    const rows = this._filterAndSort(this.examResultRepository.readAll(), filters);
    return {
      ...this._buildSummary(rows),
      results: rows
    };
  }

  getById(id) {
    const rows = this.examResultRepository.readAll();
    const found = rows.find((r) => Number(r.id) === Number(id));
    if (!found) {
      const err = new Error('Deneme sonucu bulunamadı.');
      err.statusCode = 404;
      throw err;
    }
    return found;
  }

  update(id, patch = {}) {
    const rows = this.examResultRepository.readAll();
    const idx = rows.findIndex((r) => Number(r.id) === Number(id));
    if (idx === -1) {
      const err = new Error('Deneme sonucu bulunamadı.');
      err.statusCode = 404;
      throw err;
    }

    const existing = rows[idx];
    const nextCorrect = patch.correctCount !== undefined ? patch.correctCount : existing.correctCount;
    const nextWrong = patch.wrongCount !== undefined ? patch.wrongCount : existing.wrongCount;
    const nextBlank = patch.blankCount !== undefined ? patch.blankCount : existing.blankCount;

    const shouldRecomputeNet =
      patch.net === undefined &&
      (patch.correctCount !== undefined ||
        patch.wrongCount !== undefined ||
        patch.subjects !== undefined);

    const updated = new ExamResult({
      ...existing,
      ...patch,
      id: existing.id,
      studentId: existing.studentId,
      correctCount: nextCorrect,
      wrongCount: nextWrong,
      blankCount: nextBlank,
      net: shouldRecomputeNet ? null : patch.net !== undefined ? patch.net : existing.net,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString()
    });

    const json = updated.toJSON();
    rows[idx] = json;
    this.examResultRepository.writeAll(rows);
    return json;
  }

  remove(id) {
    const rows = this.examResultRepository.readAll();
    const next = rows.filter((r) => Number(r.id) !== Number(id));
    if (next.length === rows.length) {
      const err = new Error('Deneme sonucu bulunamadı.');
      err.statusCode = 404;
      throw err;
    }
    this.examResultRepository.writeAll(next);
    return { deletedId: Number(id) };
  }
}

module.exports = ExamResultService;