class StudyCatalogService {
  constructor(catalogRepository, trialRepository) {
    this.catalogRepository = catalogRepository;
    this.trialRepository = trialRepository;
    this.ensureInitialState();
  }

  ensureInitialState() {
    const data = this.catalogRepository.readAll();
    if (!data || Array.isArray(data) || typeof data !== 'object') {
      this.catalogRepository.writeAll({
        exams: [],
        studentData: {}
      });
      return;
    }

    if (!Array.isArray(data.exams)) {
      data.exams = [];
    }
    if (!data.studentData || typeof data.studentData !== 'object') {
      data.studentData = {};
    }
    this.catalogRepository.writeAll(data);
  }

  getState() {
    this.ensureInitialState();
    return this.catalogRepository.readAll();
  }

  saveState(state) {
    this.catalogRepository.writeAll(state);
  }

  _mergeExamIntoState(state, examPayload = {}) {
    const code = String(examPayload.code || '').trim().toUpperCase();
    const name = String(examPayload.name || '').trim();
    const examDate = examPayload.examDate !== undefined ? examPayload.examDate : null;
    const incomingCourses = Array.isArray(examPayload.courses) ? examPayload.courses : [];

    if (!code) return null;

    if (!Array.isArray(state.exams)) {
      state.exams = [];
    }

    const existingIndex = state.exams.findIndex(
      (e) => String(e.code || '').toUpperCase() === code
    );

    if (existingIndex === -1) {
      const normalizedCourses = incomingCourses.map((c) => {
        const courseId =
          c.id ||
          String(c.name || '')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-');
        return {
          id: courseId,
          name: String(c.name || '').trim(),
          topics: Array.isArray(c.topics)
            ? c.topics.map((t, idx) => ({
                id: t.id || `${courseId}-topic-${idx + 1}`,
                title: String(t.title || '').trim(),
                subtopics: Array.isArray(t.subtopics) ? t.subtopics : []
              }))
            : []
        };
      });

      const newExam = {
        code,
        name,
        examDate,
        courses: normalizedCourses
      };
      state.exams.push(newExam);
      return newExam;
    }

    const current = state.exams[existingIndex];
    const mergedCourses = Array.isArray(current.courses) ? [...current.courses] : [];

    for (const c of incomingCourses) {
      const courseId =
        c.id ||
        String(c.name || '')
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-');

      const courseIdx = mergedCourses.findIndex((item) => item.id === courseId);
      const normalizedTopics = Array.isArray(c.topics)
        ? c.topics.map((t, idx) => ({
            id: t.id || `${courseId}-topic-${idx + 1}`,
            title: String(t.title || '').trim(),
            subtopics: Array.isArray(t.subtopics) ? t.subtopics : []
          }))
        : null;

      if (courseIdx === -1) {
        mergedCourses.push({
          id: courseId,
          name: String(c.name || '').trim(),
          topics: normalizedTopics || []
        });
      } else {
        const existingCourse = mergedCourses[courseIdx];
        mergedCourses[courseIdx] = {
          ...existingCourse,
          id: courseId,
          name: c.name ? String(c.name).trim() : existingCourse.name,
          topics: normalizedTopics !== null ? normalizedTopics : existingCourse.topics || []
        };
      }
    }

    state.exams[existingIndex] = {
      ...current,
      code,
      name: name || current.name,
      examDate: examDate !== null ? examDate : current.examDate,
      courses: incomingCourses.length > 0 ? mergedCourses : current.courses || []
    };

    return state.exams[existingIndex];
  }

  importCatalog(payload = {}, options = { replace: false }) {
    const state = this.getState();
    const incomingExams = Array.isArray(payload.exams)
      ? payload.exams
      : Array.isArray(payload)
      ? payload
      : [];

    if (options.replace) {
      state.exams = [];
      for (const exam of incomingExams) {
        this._mergeExamIntoState(state, exam);
      }
    } else {
      for (const exam of incomingExams) {
        this._mergeExamIntoState(state, exam);
      }
    }

    if (payload.studentData && typeof payload.studentData === 'object') {
      state.studentData = options.replace
        ? payload.studentData
        : { ...state.studentData, ...payload.studentData };
    }

    this.saveState(state);
    return this.getState();
  }

  addExam(payload = {}) {
    const state = this.getState();
    const saved = this._mergeExamIntoState(state, payload);
    if (!saved) return null;
    this.saveState(state);
    return saved;
  }

  addCourse(examCode, payload = {}) {
    const state = this.getState();
    const code = String(examCode || '').trim().toUpperCase();
    const exam = state.exams.find((e) => String(e.code || '').toUpperCase() === code);
    if (!exam) return null;

    if (!Array.isArray(exam.courses)) exam.courses = [];
    const courseId =
      payload.id ||
      String(payload.name || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');

    const newCourse = {
      id: courseId,
      name: String(payload.name || '').trim(),
      topics: Array.isArray(payload.topics) ? payload.topics : []
    };

    const idx = exam.courses.findIndex((c) => c.id === courseId);
    if (idx !== -1) {
      exam.courses[idx] = {
        ...exam.courses[idx],
        ...newCourse,
        topics: Array.isArray(payload.topics) ? payload.topics : exam.courses[idx].topics || []
      };
      this.saveState(state);
      return exam.courses[idx];
    }

    exam.courses.push(newCourse);
    this.saveState(state);
    return newCourse;
  }

  addTopic(examCode, courseId, payload = {}) {
    const state = this.getState();
    const code = String(examCode || '').trim().toUpperCase();
    const exam = state.exams.find((e) => String(e.code || '').toUpperCase() === code);
    if (!exam) return null;

    const course = (exam.courses || []).find((c) => c.id === courseId);
    if (!course) return null;

    if (!Array.isArray(course.topics)) course.topics = [];
    const topicId = payload.id || `${courseId}-topic-${Date.now()}`;
    const newTopic = {
      id: topicId,
      title: String(payload.title || '').trim(),
      subtopics: Array.isArray(payload.subtopics) ? payload.subtopics : []
    };

    const idx = course.topics.findIndex((t) => t.id === topicId);
    if (idx !== -1) {
      course.topics[idx] = {
        ...course.topics[idx],
        ...newTopic
      };
      this.saveState(state);
      return course.topics[idx];
    }

    course.topics.push(newTopic);
    this.saveState(state);
    return newTopic;
  }

  getExams() {
    return this.getState().exams;
  }

  getExamCountdown(examCode) {
    const exams = this.getExams();
    const code = String(examCode || '').toUpperCase();
    const exam = exams.find((e) => e.code.toUpperCase() === code) || exams[0];
    if (!exam || !exam.examDate) {
      return {
        examCode: exam ? exam.code : code,
        examName: exam ? exam.name : '',
        examDate: null,
        daysRemaining: null,
        label: 'Sinav tarihi tanimli degil'
      };
    }
    const diffMs = new Date(exam.examDate).getTime() - Date.now();
    const daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    return {
      examCode: exam.code,
      examName: exam.name,
      examDate: exam.examDate,
      daysRemaining,
      label: `${exam.code} ${daysRemaining} gun sonra`
    };
  }

  getCoursesByExam(examCode) {
    const exams = this.getExams();
    const code = String(examCode || '').toUpperCase();
    const exam = exams.find((e) => e.code.toUpperCase() === code);
    return exam ? exam.courses || [] : [];
  }

  getTopicsByCourse(examCode, courseId) {
    const courses = this.getCoursesByExam(examCode);
    const course = courses.find((c) => c.id === courseId);
    return course ? course.topics || [] : [];
  }

  ensureStudentBucket(state, username) {
    const key = String(username || '').toLowerCase();
    if (!state.studentData[key]) {
      state.studentData[key] = {
        topicStatus: {},
        questions: [],
        tips: [],
        notes: []
      };
    }
    return state.studentData[key];
  }

  setTopicStatus(username, topicId, status) {
    const valid = ['completed', 'review', 'not_started'];
    if (!valid.includes(status)) {
      return { error: 'status degeri completed, review veya not_started olmalidir.', status: 400 };
    }
    const colorMap = {
      completed: 'green',
      review: 'yellow',
      not_started: 'black'
    };
    const state = this.getState();
    const bucket = this.ensureStudentBucket(state, username);
    bucket.topicStatus[topicId] = status;
    this.saveState(state);
    return {
      topicId,
      status,
      fontColor: colorMap[status],
      data: bucket.topicStatus
    };
  }

  addQuestion(username, payload) {
    const state = this.getState();
    const bucket = this.ensureStudentBucket(state, username);
    const item = {
      id: Date.now(),
      topicId: payload.topicId || 'general',
      imageUrl: payload.imageUrl || '',
      note: payload.note || '',
      sharedWithTeacher: Boolean(payload.sharedWithTeacher),
      createdAt: new Date().toISOString()
    };
    bucket.questions.push(item);
    this.saveState(state);
    return item;
  }

  getQuestions(username, topicId = null, onlyShared = false) {
    const state = this.getState();
    const bucket = this.ensureStudentBucket(state, username);
    let list = bucket.questions;
    if (topicId) list = list.filter((q) => q.topicId === topicId);
    if (onlyShared) list = list.filter((q) => q.sharedWithTeacher);
    return list;
  }

  addTip(username, payload) {
    const state = this.getState();
    const bucket = this.ensureStudentBucket(state, username);
    const tip = {
      id: Date.now(),
      topicId: payload.topicId || 'general',
      title: payload.title,
      text: payload.text,
      createdAt: new Date().toISOString()
    };
    bucket.tips.push(tip);
    this.saveState(state);
    return tip;
  }

  getTips(username, topicId = null) {
    const state = this.getState();
    const bucket = this.ensureStudentBucket(state, username);
    return topicId ? bucket.tips.filter((t) => t.topicId === topicId) : bucket.tips;
  }

  createNote(username, payload) {
    const state = this.getState();
    const bucket = this.ensureStudentBucket(state, username);
    const note = {
      id: Date.now(),
      topicId: payload.topicId || 'general',
      title: payload.title,
      content: payload.content || '',
      imageUrl: payload.imageUrl || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    bucket.notes.push(note);
    this.saveState(state);
    return note;
  }

  getNotes(username) {
    const state = this.getState();
    const bucket = this.ensureStudentBucket(state, username);
    return bucket.notes;
  }

  updateNote(username, noteId, patch) {
    const state = this.getState();
    const bucket = this.ensureStudentBucket(state, username);
    const idx = bucket.notes.findIndex((n) => Number(n.id) === Number(noteId));
    if (idx === -1) return null;
    bucket.notes[idx] = {
      ...bucket.notes[idx],
      ...patch,
      updatedAt: new Date().toISOString()
    };
    this.saveState(state);
    return bucket.notes[idx];
  }

  deleteNote(username, noteId) {
    const state = this.getState();
    const bucket = this.ensureStudentBucket(state, username);
    const before = bucket.notes.length;
    bucket.notes = bucket.notes.filter((n) => Number(n.id) !== Number(noteId));
    if (bucket.notes.length === before) return false;
    this.saveState(state);
    return true;
  }

  addTrialExam(username, payload) {
    const trials = this.trialRepository.readAll();
    const correct = Number(payload.correctCount || 0);
    const wrong = Number(payload.wrongCount || 0);
    const net = Number((correct - wrong * 0.25).toFixed(2));

    const record = {
      id: trials.length ? Math.max(...trials.map((t) => Number(t.id) || 0)) + 1 : 1,
      username: String(username).trim(),
      examName: payload.examName,
      examType: payload.examType || null,
      courseName: payload.courseName || 'Genel',
      durationMinutes: Number(payload.durationMinutes || 0),
      correctCount: correct,
      wrongCount: wrong,
      net,
      createdAt: new Date().toISOString()
    };

    trials.push(record);
    this.trialRepository.writeAll(trials);
    return record;
  }

  getTrialStats(username) {
    const trials = this.trialRepository
      .readAll()
      .filter((t) => String(t.username).toLowerCase() === String(username).toLowerCase());

    const byCourse = {};
    for (const t of trials) {
      const key = t.courseName || 'Genel';
      if (!byCourse[key]) byCourse[key] = { count: 0, totalNet: 0 };
      byCourse[key].count += 1;
      byCourse[key].totalNet += Number(t.net) || 0;
    }

    const averagesByCourse = Object.entries(byCourse).map(([courseName, info]) => ({
      courseName,
      trialCount: info.count,
      averageNet: Number((info.totalNet / info.count).toFixed(2))
    }));

    return { trials, averagesByCourse };
  }

  updateTrialExam(id, patch) {
    const trials = this.trialRepository.readAll();
    const idx = trials.findIndex((t) => Number(t.id) === Number(id));
    if (idx === -1) return null;
    const merged = { ...trials[idx], ...patch };
    const c = Number(merged.correctCount ?? 0);
    const w = Number(merged.wrongCount ?? 0);
    merged.net = Number((c - w * 0.25).toFixed(2));
    trials[idx] = merged;
    this.trialRepository.writeAll(trials);
    return trials[idx];
  }

  deleteTrialExam(id) {
    const trials = this.trialRepository.readAll();
    const filtered = trials.filter((t) => Number(t.id) !== Number(id));
    if (filtered.length === trials.length) return false;
    this.trialRepository.writeAll(filtered);
    return true;
  }
}

module.exports = StudyCatalogService;