class Task {
  constructor({
    id,
    title,
    description = '',
    priority = 'medium',
    status = 'pending',
    assignee = '',
    subject = 'Genel',
    pointsReward = 10,
    createdAt = new Date().toISOString()
  }) {
    this.id = id;
    this.title = title;
    this.description = description;
    this.priority = priority; // 'low' | 'medium' | 'high'
    this.status = status;     // 'pending' | 'in-progress' | 'completed'
    this.assignee = assignee;
    this.subject = subject;
    this.pointsReward = Number(pointsReward) || 10;
    this.createdAt = createdAt;
  }

  markCompleted() {
    this.status = 'completed';
    return this;
  }

  toJSON() {
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      priority: this.priority,
      status: this.status,
      assignee: this.assignee,
      subject: this.subject,
      pointsReward: this.pointsReward,
      createdAt: this.createdAt
    };
  }
}

module.exports = Task;