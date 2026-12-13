const Task = require('../models/Task');

class TaskService {
  constructor(taskRepository) {
    this.taskRepository = taskRepository;
  }

  generateId(list = []) {
    if (!Array.isArray(list) || list.length === 0) return 1;
    return Math.max(...list.map((item) => Number(item.id) || 0)) + 1;
  }

  getAllTasks(filters = {}) {
    let list = [...this.taskRepository.readAll()];

    if (filters.status) {
      list = list.filter((t) => t.status === filters.status);
    }
    if (filters.priority) {
      list = list.filter((t) => t.priority === filters.priority);
    }
    if (filters.assignee) {
      list = list.filter(
        (t) => String(t.assignee || '').toLowerCase() === String(filters.assignee).toLowerCase()
      );
    }
    if (filters.subject) {
      list = list.filter(
        (t) => String(t.subject || '').toLowerCase() === String(filters.subject).toLowerCase()
      );
    }

    return list;
  }

  getTaskById(id) {
    const list = this.taskRepository.readAll();
    return list.find((t) => Number(t.id) === Number(id)) || null;
  }

  createTask(data = {}) {
    const list = this.taskRepository.readAll();
    const task = new Task({
      id: this.generateId(list),
      title: data.title,
      description: data.description || '',
      priority: data.priority || 'medium',
      status: data.status || 'pending',
      assignee: data.assignee || '',
      subject: data.subject !== undefined ? data.subject : null,
      pointsReward: data.pointsReward !== undefined ? data.pointsReward : 10,
      createdAt: new Date().toISOString()
    });

    const json = task.toJSON();
    list.push(json);
    this.taskRepository.writeAll(list);
    return json;
  }

  updateTask(id, patch = {}) {
    const list = this.taskRepository.readAll();
    const idx = list.findIndex((t) => Number(t.id) === Number(id));
    if (idx === -1) return null;

    const existing = list[idx];
    const model = new Task({
      ...existing,
      ...patch,
      id: existing.id,
      createdAt: existing.createdAt
    });

    const json = model.toJSON();
    list[idx] = json;
    this.taskRepository.writeAll(list);
    return json;
  }

  deleteTask(id) {
    const list = this.taskRepository.readAll();
    const filtered = list.filter((t) => Number(t.id) !== Number(id));
    if (filtered.length === list.length) return false;
    this.taskRepository.writeAll(filtered);
    return true;
  }
}

module.exports = TaskService;