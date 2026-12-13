const Question = require('../models/questions/Question');

const norm = (val) => String(val ?? '').trim().toLocaleLowerCase('tr');

class QuestionService {
  constructor(questionRepository) {
    this.questionRepository = questionRepository;
  }

  generateId(questions) {
    if (!questions.length) return 1;
    return Math.max(...questions.map((q) => Number(q.id) || 0)) + 1;
  }

  matchesFilter(item, query = {}) {
    if (query.courseId) {
      if (String(item.courseId ?? '') !== String(query.courseId)) return false;
    }
    if (query.courseName || query.course) {
      const targetCourse = norm(query.courseName || query.course);
      const itemCourse = norm(item.courseName || item.course || item.courseId);
      if (!itemCourse.includes(targetCourse)) return false;
    }

    if (query.topicId) {
      if (String(item.topicId ?? '') !== String(query.topicId)) return false;
    }
    if (query.topicTitle || query.topicName || query.topic) {
      const targetTopic = norm(query.topicTitle || query.topicName || query.topic);
      const itemTopic = norm(item.topicTitle || item.topicName || item.topic || item.topicId);
      if (!itemTopic.includes(targetTopic)) return false;
    }

    if (query.examName || query.trialName) {
      const targetExam = norm(query.examName || query.trialName);
      const itemExam = norm(item.examName || item.trialName || '');
      if (!itemExam.includes(targetExam)) return false;
    }

    if (query.sharedOnly === true || String(query.sharedOnly).toLowerCase() === 'true') {
      if (!Boolean(item.sharedWithTeacher)) return false;
    }

    return true;
  }

  sortItems(items, query = {}) {
    const sortBy = query.sort || 'createdAt';
    const order = String(query.order || 'desc').toLowerCase() === 'asc' ? 1 : -1;

    return [...items].sort((a, b) => {
      if (sortBy === 'id') {
        return ((Number(a.id) || 0) - (Number(b.id) || 0)) * order;
      }

      const valA =
        sortBy === 'examName'
          ? a.examName || a.trialName || ''
          : sortBy === 'topicTitle' || sortBy === 'topicName'
            ? a.topicTitle || a.topicName || a.topic || a.topicId || ''
            : sortBy === 'courseName'
              ? a.courseName || a.course || a.courseId || ''
              : a[sortBy] ?? '';

      const valB =
        sortBy === 'examName'
          ? b.examName || b.trialName || ''
          : sortBy === 'topicTitle' || sortBy === 'topicName'
            ? b.topicTitle || b.topicName || b.topic || b.topicId || ''
            : sortBy === 'courseName'
              ? b.courseName || b.course || b.courseId || ''
              : b[sortBy] ?? '';

      return String(valA).localeCompare(String(valB), 'tr') * order;
    });
  }

  listByUser(username, filters = {}) {
    const u = String(username || '').toLowerCase();
    const filtered = this.questionRepository
      .readAll()
      .filter((q) => String(q.username || '').toLowerCase() === u)
      .filter((q) => this.matchesFilter(q, filters));

    return this.sortItems(filtered, filters);
  }

  getByCourse(username, courseId, sharedOnly = false, filters = {}) {
    return this.listByUser(username, { ...filters, courseId, sharedOnly });
  }

  getByTopic(username, topicId, sharedOnly = false, filters = {}) {
    return this.listByUser(username, { ...filters, topicId, sharedOnly });
  }

  create(username, data = {}) {
    const questions = this.questionRepository.readAll();
    const q = new Question({
      id: this.generateId(questions),
      username,
      courseId: data.courseId,
      topicId: data.topicId,
      title: data.title,
      description: data.description,
      imageUrl: data.imageUrl,
      sharedWithTeacher: data.sharedWithTeacher
    });

    const record = {
      ...q.toJSON(),
      ...(data.courseName ? { courseName: String(data.courseName).trim() } : {}),
      ...(data.topicTitle || data.topicName
        ? { topicTitle: String(data.topicTitle || data.topicName).trim() }
        : {}),
      ...(data.examName ? { examName: String(data.examName).trim() } : {})
    };

    questions.push(record);
    this.questionRepository.writeAll(questions);
    return record;
  }

  update(username, questionId, patch = {}) {
    const questions = this.questionRepository.readAll();
    const idx = questions.findIndex(
      (q) =>
        Number(q.id) === Number(questionId) &&
        String(q.username || '').toLowerCase() === String(username || '').toLowerCase()
    );
    if (idx === -1) return null;

    const model = new Question(questions[idx]);
    model.update(patch);
    questions[idx] = {
      ...notesOrKeep(questions[idx]),
      ...model.toJSON(),
      ...(patch.courseName !== undefined ? { courseName: patch.courseName } : {}),
      ...(patch.topicTitle !== undefined || patch.topicName !== undefined
        ? { topicTitle: patch.topicTitle ?? patch.topicName }
        : {}),
      ...(patch.examName !== undefined ? { examName: patch.examName } : {})
    };
    this.questionRepository.writeAll(questions);
    return questions[idx];
  }

  remove(username, questionId) {
    const questions = this.questionRepository.readAll();
    const filtered = questions.filter(
      (q) =>
        !(
          Number(q.id) === Number(questionId) &&
          String(q.username || '').toLowerCase() === String(username || '').toLowerCase()
        )
    );
    if (filtered.length === questions.length) return false;
    this.questionRepository.writeAll(filtered);
    return true;
  }
}

function notesOrKeep(obj) {
  return obj;
}

module.exports = QuestionService;