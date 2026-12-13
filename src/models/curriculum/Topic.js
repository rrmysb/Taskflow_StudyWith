class Topic {
  constructor({
    id,
    courseId,
    title,
    status = 'not_started', // 'completed' | 'review' | 'not_started'
    questions = [],
    tips = []
  }) {
    this.id = String(id).trim();
    this.courseId = String(courseId).trim();
    this.title = String(title).trim();
    this.status = ['completed', 'review', 'not_started'].includes(status)
      ? status
      : 'not_started';
    this.questions = Array.isArray(questions) ? questions : [];
    this.tips = Array.isArray(tips) ? tips : [];
  }

  getFontColor() {
    if (this.status === 'completed') return 'green';
    if (this.status === 'review') return 'yellow';
    return 'black';
  }

  setStatus(nextStatus) {
    if (!['completed', 'review', 'not_started'].includes(nextStatus)) {
      throw new Error('Gecersiz konu durumu.');
    }
    this.status = nextStatus;
  }

  addQuestion({ imageUrl = '', note = '', sharedWithTeacher = false }) {
    const q = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      topicId: this.id,
      imageUrl,
      note,
      sharedWithTeacher: Boolean(sharedWithTeacher),
      createdAt: new Date().toISOString()
    };
    this.questions.push(q);
    return q;
  }

  addTip({ title, text }) {
    const tip = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      topicId: this.id,
      title,
      text,
      createdAt: new Date().toISOString()
    };
    this.tips.push(tip);
    return tip;
  }

  toJSON() {
    return {
      id: this.id,
      courseId: this.courseId,
      title: this.title,
      status: this.status,
      fontColor: this.getFontColor(),
      questions: this.questions,
      tips: this.tips
    };
  }
}

module.exports = Topic;