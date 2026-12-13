class Question {
  constructor({
    id,
    username,
    courseId,
    topicId = null,
    title = '',
    description = '',
    imageUrl = '',
    sharedWithTeacher = false,
    createdAt = new Date().toISOString(),
    updatedAt = new Date().toISOString()
  }) {
    this.id = Number(id);
    this.username = String(username || '').trim();
    this.courseId = courseId ? String(courseId).trim() : null;
    this.topicId = topicId ? String(topicId).trim() : null;
    this.title = String(title || '').trim();
    this.description = String(description);
    this.imageUrl = String(imageUrl);
    this.sharedWithTeacher = Boolean(sharedWithTeacher);
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  update({ courseId, topicId, title, description, imageUrl, sharedWithTeacher }) {
    if (courseId !== undefined) this.courseId = courseId ? String(courseId).trim() : null;
    if (topicId !== undefined) this.topicId = topicId ? String(topicId).trim() : null;
    if (title !== undefined) this.title = String(title).trim();
    if (description !== undefined) this.description = String(description);
    if (imageUrl !== undefined) this.imageUrl = String(imageUrl);
    if (sharedWithTeacher !== undefined) this.sharedWithTeacher = Boolean(sharedWithTeacher);
    this.updatedAt = new Date().toISOString();
  }

  toJSON() {
    return {
      id: this.id,
      username: this.username,
      courseId: this.courseId,
      topicId: this.topicId,
      title: this.title,
      description: this.description,
      imageUrl: this.imageUrl,
      sharedWithTeacher: this.sharedWithTeacher,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = Question;