const Note = require('../models/notes/Note');

const norm = (val) => String(val ?? '').trim().toLocaleLowerCase('tr');

class NoteService {
  constructor(noteRepository) {
    this.noteRepository = noteRepository;
  }

  generateId(notes) {
    if (!notes.length) return 1;
    return Math.max(...notes.map((n) => Number(n.id) || 0)) + 1;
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
    const filtered = this.noteRepository
      .readAll()
      .filter((n) => String(n.username || '').toLowerCase() === u)
      .filter((n) => this.matchesFilter(n, filters));

    return this.sortItems(filtered, filters);
  }

  getByCourse(username, courseId, filters = {}) {
    return this.listByUser(username, { ...filters, courseId });
  }

  getByTopic(username, topicId, filters = {}) {
    return this.listByUser(username, { ...filters, topicId });
  }

  create(username, data = {}) {
    const notes = this.noteRepository.readAll();
    const note = new Note({
      id: this.generateId(notes),
      username,
      courseId: data.courseId,
      topicId: data.topicId,
      title: data.title,
      content: data.content,
      imageUrl: data.imageUrl
    });

    const record = {
      ...note.toJSON(),
      ...(data.courseName ? { courseName: String(data.courseName).trim() } : {}),
      ...(data.topicTitle || data.topicName
        ? { topicTitle: String(data.topicTitle || data.topicName).trim() }
        : {}),
      ...(data.examName ? { examName: String(data.examName).trim() } : {})
    };

    notes.push(record);
    this.noteRepository.writeAll(notes);
    return record;
  }

  update(username, noteId, patch = {}) {
    const notes = this.noteRepository.readAll();
    const idx = notes.findIndex(
      (n) =>
        Number(n.id) === Number(noteId) &&
        String(n.username || '').toLowerCase() === String(username || '').toLowerCase()
    );
    if (idx === -1) return null;

    const model = new Note(notes[idx]);
    model.update(patch);
    notes[idx] = {
      ...notes[idx],
      ...model.toJSON(),
      ...(patch.courseName !== undefined ? { courseName: patch.courseName } : {}),
      ...(patch.topicTitle !== undefined || patch.topicName !== undefined
        ? { topicTitle: patch.topicTitle ?? patch.topicName }
        : {}),
      ...(patch.examName !== undefined ? { examName: patch.examName } : {})
    };
    this.noteRepository.writeAll(notes);
    return notes[idx];
  }

  remove(username, noteId) {
    const notes = this.noteRepository.readAll();
    const filtered = notes.filter(
      (n) =>
        !(
          Number(n.id) === Number(noteId) &&
          String(n.username || '').toLowerCase() === String(username || '').toLowerCase()
        )
    );
    if (filtered.length === notes.length) return false;
    this.noteRepository.writeAll(filtered);
    return true;
  }
}

module.exports = NoteService;