class Group {
  constructor({
    id,
    name,
    description = '',
    examType = null,
    leaderUsername = '',
    members = [],
    createdAt = new Date().toISOString()
  }) {
    this.id = id;
    this.name = String(name || '').trim();
    this.description = description;
    this.examType = examType ? String(examType).trim().toUpperCase() : null;
    this.leaderUsername = String(leaderUsername || '').trim();
    this.members = Array.isArray(members) ? [...members] : [];
    this.createdAt = createdAt;
  }

  addMember(username) {
    if (!username) return this;
    const clean = String(username).trim();
    if (!clean) return this;
    const exists = this.members.some(
      (m) => String(m).toLowerCase() === clean.toLowerCase()
    );
    if (!exists) {
      this.members.push(clean);
    }
    return this;
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      examType: this.examType,
      leaderUsername: this.leaderUsername,
      members: this.members,
      memberCount: this.members.length,
      createdAt: this.createdAt
    };
  }
}

module.exports = Group;