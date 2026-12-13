const Group = require('../models/Group');

class GroupService {
  constructor(groupRepository, authService) {
    this.groupRepository = groupRepository;
    this.authService = authService;
  }

  generateId() {
    const groups = this.groupRepository.readAll();
    if (groups.length === 0) return 1;
    const maxId = Math.max(...groups.map((g) => Number(g.id) || 0));
    return maxId + 1;
  }

  getAllGroups(examType = null) {
    const groups = this.groupRepository.readAll();
    if (!examType) return groups;
    return groups.filter(
      (g) => String(g.examType || '').toLowerCase() === String(examType).toLowerCase()
    );
  }

  getGroupById(id) {
    const groups = this.groupRepository.readAll();
    return groups.find((g) => Number(g.id) === Number(id)) || null;
  }

  createGroup(data = {}) {
    const groups = this.groupRepository.readAll();
    const leader = String(data.leaderUsername || '').trim();
    const initialMembers = Array.isArray(data.members) ? data.members : [];

    const group = new Group({
      id: this.generateId(),
      name: data.name,
      description: data.description || '',
      examType: data.examType || null,
      leaderUsername: leader,
      members: initialMembers,
      createdAt: new Date().toISOString()
    });

    if (leader) {
      group.addMember(leader);
    }

    const json = group.toJSON();
    groups.push(json);
    this.groupRepository.writeAll(groups);
    return json;
  }

  joinGroup(groupId, username) {
    const groups = this.groupRepository.readAll();
    const index = groups.findIndex((g) => Number(g.id) === Number(groupId));
    if (index === -1) return null;

    const model = new Group(groups[index]);
    model.addMember(username);
    groups[index] = model.toJSON();
    this.groupRepository.writeAll(groups);
    return groups[index];
  }

  getGroupLeaderboard(groupId) {
    const group = this.getGroupById(groupId);
    if (!group) return null;

    const users = this.authService ? this.authService.getAllUsers() : [];
    const membersWithPoints = (group.members || []).map((username) => {
      const matched = users.find(
        (u) => String(u.username || '').toLowerCase() === String(username).toLowerCase()
      );
      const fullName = matched
        ? matched.fullName ||
          `${matched.firstName || ''} ${matched.lastName || ''}`.trim() ||
          username
        : username;
      return {
        username,
        fullName,
        points: matched ? Number(matched.points) || 0 : 0
      };
    });

    membersWithPoints.sort((a, b) => b.points - a.points);
    return {
      groupId: group.id,
      groupName: group.name,
      examType: group.examType,
      leaderboard: membersWithPoints
    };
  }
}

module.exports = GroupService;