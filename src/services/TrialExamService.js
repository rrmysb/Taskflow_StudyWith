const TrialExam = require('../models/trials/TrialExam');

const norm = (val) => String(val ?? '').trim().toLocaleLowerCase('tr');

class TrialExamService {
  constructor(trialRepository) {
    this.trialRepository = trialRepository;
  }

  generateId(trials) {
    if (!trials.length) return 1;
    return Math.max(...trials.map((t) => Number(t.id) || 0)) + 1;
  }

  matchesTrialFilter(trial, query = {}) {
    if (query.examName || query.trialName) {
      const targetExam = norm(query.examName || query.trialName);
      const itemExam = norm(trial.examName || '');
      if (!itemExam.includes(targetExam)) return false;
    }

    if (query.courseName || query.courseId || query.course) {
      const targetCourse = norm(query.courseName || query.courseId || query.course);
      const itemCourse = norm(trial.courseName || trial.courseId || '');
      if (!itemCourse.includes(targetCourse)) return false;
    }

    if (query.topicTitle || query.topicName || query.topicId || query.topic) {
      const targetTopic = norm(
        query.topicTitle || query.topicName || query.topicId || query.topic
      );
      const trialTopic = norm(trial.topicTitle || trial.topicName || trial.topicId || '');
      const hasMatchingNoteOrQuestion =
        (Array.isArray(trial.notes) &&
          trial.notes.some((n) =>
            norm(n.topicTitle || n.topicName || n.topic || n.topicId).includes(targetTopic)
          )) ||
        (Array.isArray(trial.questions) &&
          trial.questions.some((q) =>
            norm(q.topicTitle || q.topicName || q.topic || q.topicId).includes(targetTopic)
          ));

      if (!trialTopic.includes(targetTopic) && !hasMatchingNoteOrQuestion) {
        return false;
      }
    }

    return true;
  }

  sortTrials(trials, query = {}) {
    const sortBy = query.sort || 'createdAt';
    const order = String(query.order || 'desc').toLowerCase() === 'asc' ? 1 : -1;

    return [...trials].sort((a, b) => {
      if (['net', 'durationMinutes', 'correctCount', 'wrongCount', 'id'].includes(sortBy)) {
        return ((Number(a[sortBy]) || 0) - (Number(b[sortBy]) || 0)) * order;
      }

      const valA =
        sortBy === 'topicTitle' || sortBy === 'topicName'
          ? a.topicTitle || a.topicName || a.topicId || ''
          : a[sortBy] ?? '';
      const valB =
        sortBy === 'topicTitle' || sortBy === 'topicName'
          ? b.topicTitle || b.topicName || b.topicId || ''
          : b[sortBy] ?? '';

      return String(valA).localeCompare(String(valB), 'tr') * order;
    });
  }

  create(username, data = {}) {
    const trials = this.trialRepository.readAll();
    const record = new TrialExam({
      id: this.generateId(trials),
      username,
      ...data
    });
    const json = {
      ...record.toJSON(),
      ...(data.topicTitle || data.topicName
        ? { topicTitle: String(data.topicTitle || data.topicName).trim() }
        : {})
    };
    trials.push(json);
    this.trialRepository.writeAll(trials);
    return json;
  }

  getStatsByUser(username, query = {}) {
    const u = String(username || '').toLowerCase();
    const allUserTrials = this.trialRepository
      .readAll()
      .filter((t) => String(t.username || '').toLowerCase() === u)
      .map((t) => ({
        ...new TrialExam(t).toJSON(),
        ...(t.topicTitle || t.topicName ? { topicTitle: t.topicTitle || t.topicName } : {})
      }));

    const filteredTrials = allUserTrials.filter((t) => this.matchesTrialFilter(t, query));
    const sortedTrials = this.sortTrials(filteredTrials, query);

    const grouped = {};
    for (const item of sortedTrials) {
      const key = item.courseName || 'Genel';
      if (!grouped[key]) grouped[key] = { count: 0, totalNet: 0 };
      grouped[key].count += 1;
      grouped[key].totalNet += item.net;
    }

    const averagesByCourse = Object.entries(grouped).map(([courseName, stat]) => ({
      courseName,
      trialCount: stat.count,
      averageNet: Number((stat.totalNet / stat.count).toFixed(2))
    }));

    return { trials: sortedTrials, averagesByCourse };
  }

  getTrialItems(trialId, query = {}) {
    const trial = this.trialRepository
      .readAll()
      .find((t) => Number(t.id) === Number(trialId));
    if (!trial) return null;

    const filterFn = (entry) => {
      if (query.courseName || query.courseId) {
        const targetCourse = norm(query.courseName || query.courseId);
        const itemCourse = norm(entry.courseName || entry.courseId || trial.courseName || '');
        if (!itemCourse.includes(targetCourse)) return false;
      }
      if (query.topicTitle || query.topicName || query.topicId) {
        const targetTopic = norm(query.topicTitle || query.topicName || query.topicId);
        const itemTopic = norm(entry.topicTitle || entry.topicName || entry.topicId || '');
        if (!itemTopic.includes(targetTopic)) return false;
      }
      if (query.examName) {
        const targetExam = norm(query.examName);
        const itemExam = norm(entry.examName || trial.examName || '');
        if (!itemExam.includes(targetExam)) return false;
      }
      return true;
    };

    const sortBy = query.sort || 'id';
    const order = String(query.order || 'asc').toLowerCase() === 'desc' ? -1 : 1;
    const sorter = (a, b) => {
      if (sortBy === 'id') return ((Number(a.id) || 0) - (Number(b.id) || 0)) * order;
      const valA =
        sortBy === 'examName'
          ? a.examName || trial.examName || ''
          : sortBy === 'topicTitle' || sortBy === 'topicName'
            ? a.topicTitle || a.topicName || a.topicId || ''
            : sortBy === 'courseName'
              ? a.courseName || a.courseId || trial.courseName || ''
              : a[sortBy] ?? '';
      const valB =
        sortBy === 'examName'
          ? b.examName || trial.examName || ''
          : sortBy === 'topicTitle' || sortBy === 'topicName'
            ? b.topicTitle || b.topicName || b.topicId || ''
            : sortBy === 'courseName'
              ? b.courseName || b.courseId || trial.courseName || ''
              : b[sortBy] ?? '';
      return String(valA).localeCompare(String(valB), 'tr') * order;
    };

    return {
      examName: trial.examName,
      notes: (trial.notes || []).filter(filterFn).sort(sorter),
      questions: (trial.questions || []).filter(filterFn).sort(sorter)
    };
  }

  addNoteToTrial(trialId, noteData = {}) {
    const trials = this.trialRepository.readAll();
    const idx = trials.findIndex((t) => Number(t.id) === Number(trialId));
    if (idx === -1) return null;

    const model = new TrialExam(trials[idx]);
    const addedNote = {
      ...model.addNote({
        ...noteData,
        courseId: noteData.courseId || trials[idx].courseId
      }),
      examName: noteData.examName || trials[idx].examName,
      ...(noteData.courseName || trials[idx].courseName
        ? { courseName: noteData.courseName || trials[idx].courseName }
        : {}),
      ...(noteData.topicTitle || noteData.topicName
        ? { topicTitle: noteData.topicTitle || noteData.topicName }
        : {})
    };
    model.notes[model.notes.length - 1] = addedNote;
    trials[idx] = model.toJSON();
    this.trialRepository.writeAll(trials);
    return { trial: trials[idx], note: addedNote };
  }

  addQuestionToTrial(trialId, questionData = {}) {
    const trials = this.trialRepository.readAll();
    const idx = trials.findIndex((t) => Number(t.id) === Number(trialId));
    if (idx === -1) return null;

    const model = new TrialExam(trials[idx]);
    const addedQuestion = {
      ...model.addQuestion({
        ...questionData,
        courseId: questionData.courseId || trials[idx].courseId
      }),
      examName: questionData.examName || trials[idx].examName,
      ...(questionData.courseName || trials[idx].courseName
        ? { courseName: questionData.courseName || trials[idx].courseName }
        : {}),
      ...(questionData.topicTitle || questionData.topicName
        ? { topicTitle: questionData.topicTitle || questionData.topicName }
        : {})
    };
    model.questions[model.questions.length - 1] = addedQuestion;
    trials[idx] = model.toJSON();
    this.trialRepository.writeAll(trials);
    return { trial: trials[idx], question: addedQuestion };
  }

  update(id, patch = {}) {
    const trials = this.trialRepository.readAll();
    const idx = trials.findIndex((t) => Number(t.id) === Number(id));
    if (idx === -1) return null;

    const model = new TrialExam(trials[idx]);
    model.update(patch);
    trials[idx] = {
      ...model.toJSON(),
      ...(patch.topicTitle !== undefined || patch.topicName !== undefined
        ? { topicTitle: patch.topicTitle ?? patch.topicName }
        : {})
    };
    this.trialRepository.writeAll(trials);
    return trials[idx];
  }

  remove(id) {
    const trials = this.trialRepository.readAll();
    const filtered = trials.filter((t) => Number(t.id) !== Number(id));
    if (filtered.length === trials.length) return false;
    this.trialRepository.writeAll(filtered);
    return true;
  }
}

module.exports = TrialExamService;