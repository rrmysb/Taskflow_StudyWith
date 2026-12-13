class Note {
  constructor({
    id,
    username,
    courseId,
    topicId = null,
    title,
    content = '',
    imageUrl = '',
    createdAt = new Date().toISOString(),
    updatedAt = new Date().toISOString()
  }) {
    this.id = Number(id);
    this.username = String(username || '').trim();
    this.courseId = courseId ? String(courseId).trim() : null;
    this.topicId = topicId ? String(topicId).trim() : null;
    this.title = String(title || '').trim();
    this.content = String(content);
    this.imageUrl = String(imageUrl);
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  update({ courseId, topicId, title, content, imageUrl }) {
    if (courseId !== undefined) this.courseId = courseId ? String(courseId).trim() : null;
    if (topicId !== undefined) this.topicId = topicId ? String(topicId).trim() : null;
    if (title !== undefined) this.title = String(title).trim();
    if (content !== undefined) this.content = String(content);
    if (imageUrl !== undefined) this.imageUrl = String(imageUrl);
    this.updatedAt = new Date().toISOString();
  }

  toJSON() {
    return {
      id: this.id,
      username: this.username,
      courseId: this.courseId,
      topicId: this.topicId,
      title: this.title,
      content: this.content,
      imageUrl: this.imageUrl,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = Note;