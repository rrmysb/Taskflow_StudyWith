const Topic = require('./Topic');

class SubTopic extends Topic {
  constructor({ id, courseId, parentTopicId, title, status = 'not_started', questions = [], tips = [] }) {
    super({ id, courseId, title, status, questions, tips });
    this.parentTopicId = String(parentTopicId).trim();
  }

  toJSON() {
    return {
      ...super.toJSON(),
      parentTopicId: this.parentTopicId
    };
  }
}

module.exports = SubTopic;